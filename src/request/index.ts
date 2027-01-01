// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import axios from 'axios'
import JSONbigFactory from 'json-bigint'
import type { AxiosInstance, AxiosRequestConfig } from 'axios'
import { authRouter } from '@/auth/auth-router'
import { notifyNetworkError, notifyAuthError } from '@/utils/http-error'
import { authConfig } from '@/auth/auth-config'
import { ssoAuth } from '@/auth/sso-auth'
import { adoptResponseTraceId, nextTraceId } from '@/utils/trace'
import { mockAdapter } from '@/utils/mock-api'

const { handleAuthFailure } = authRouter()

/**
 * 静默重登优先（仅 sso 模式）：SSO 会话仍在时经 fetch 链重建本端会话（无 document 导航）
 * 成功返回 true 由调用方重放原请求；mock/am 模式或已重放过返回 false 走原处理
 */
async function trySilentLogin(config: any): Promise<boolean> {
  if (config?.__ssoRetried) return false
  try {
    if (authConfig().authMode !== 'sso') return false
    const restored = await ssoAuth.silentLogin()
    if (restored) {
      console.log('[sso] 静默重登成功，重放原请求')
    }
    return restored
  } catch (e) {
    console.warn('[sso] 静默重登异常，回退原处理', e)
    return false
  }
}

export type StrictAxiosConfig = {
  url: string
  method: 'get' | 'post' | 'put' | 'delete' | 'patch'
} & Omit<AxiosRequestConfig, 'url' | 'method'> // 保留其他配置属性

//创建一个axios实例
const JSONbig = JSONbigFactory({
  storeAsString: true
})

const service: AxiosInstance = axios.create({
  // 所有的请求地址前缀部分
  baseURL: '/',
  silent: true,
  // 请求超时时间毫秒
  timeout: 60000,
  // 异步请求携带cookie
  withCredentials: true,
  headers: {
    //  设置后端需要的传参类型
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
  // 保持 snowflake long 精度：超 2^53 的 ID 解析为字符串，避免全部舍入成同一数值
  transformResponse: [function (data: any) {
    try {
      return data ? JSONbig.parse(data) : null;
    } catch (e) {
      console.error("Error JSON.parse {}", new Date().toLocaleTimeString(), e);
      return e;
    }
  }]
});

/**
 * 添加请求拦截器
 */
// 白名单端点：登录/验证码/刷新/注册/事件上报/SSO BFF/平台初始化 不注入 X-Platform-Id。
// 关键：这些请求不得触发 ensurePlatformReady，否则会形成「拦截器 await 初始化 → 初始化发请求 → 再次进入拦截器 await 同一初始化」的死锁，
// 导致首次访问登录验证(/iam/sso/me)被卡死、无法跳转 SSO 登录页。
const PLATFORM_WHITELIST = [
  '/api/v1/auth/login',
  '/api/v1/auth/captcha',
  '/api/v1/auth/refresh',
  '/api/v1/auth/register',
  '/api/v1/auth/validate-credentials',
  '/api/v1/dashboard/events',
  '/api/v1/platform/accessible', // 平台初始化请求本身，不能再触发初始化
  '/api/v1/auth/admin', // 管理端准入自检：平台上下文建立前调用
  '/api/v1/auth/userName',
  // 注意：/api/v1/permission/codes 不在白名单内——后端 PermissionCodeController 要求 X-Platform-Id
  // （设计 §3「当前平台当前用户的权限编码集合」）。此前误列入白名单导致不注入平台头 → 恒 403 → 按钮权限全空。
  '/sso/', // SSO BFF 端点：/iam/sso/me | /iam/sso/login | /iam/sso/logout
  '/kisso/', // 旧 kisso token 端点（兼容）
]

service.interceptors.request.use(
  async function (config: any) {
    // 每个请求带一个新的链路 ID，放在最前面：下面的白名单分支会提前 return。
    // 后端拿不到 agent traceId 时会沿用它，整页共用一个 ID 会让该页所有请求塌缩成一条链路。
    config.headers = config.headers || {}
    ;(config.headers as any)['X-Trace-Id'] = nextTraceId()
    // mock 模式：由本地数据源接管全部请求（菜单/平台/列表都有默认数据），不发真实网络。
    // 早于白名单与平台头注入直接返回，避免无后端时的 500/平台未就绪阻断渲染。
    if (authConfig().authMode === 'mock') {
      config.adapter = mockAdapter
      return config
    }
    const url = config?.url || ''
    if (PLATFORM_WHITELIST.some(p => url.includes(p))) {
      return config
    }
    const { ensurePlatformReady, usePlatformStore } = await import('@/store/platform')
    const store = usePlatformStore()
    if (!store.ready) await ensurePlatformReady()
    config.headers = config.headers || {}
    // 请求级覆盖优先：平台资源同步等跨平台查看场景可显式传 X-Platform-Id（仅超管可访问其它平台）。
    // axios 可能把 header 名归一化为小写，故大小写与 AxiosHeaders.get 都探测一遍。
    const providedPlatformId =
      config.headers['X-Platform-Id'] ??
      config.headers['x-platform-id'] ??
      (typeof config.headers.get === 'function' ? config.headers.get('X-Platform-Id') : undefined)
    if (!providedPlatformId) {
      const pid = store.currentPlatformId
      // 「全部平台」视图已下线：没有具体平台时显式失败，不发 ALL（后端对 ALL 一律 403）
      if (!pid || pid === 'ALL') {
        throw new Error('平台未就绪或未选择平台')
      }
      config.headers['X-Platform-Id'] = pid
    }
    return config
  },
  function (error: any) {
    // 对请求错误做些什么
    console.log(error);
    return Promise.reject(error);
  }
)

/**
 * 添加响应拦截器
 */
service.interceptors.response.use(
  async function (response: any) {
    // 放第一行：后面的分支会提前 return，放后面会漏掉回收
    adoptResponseTraceId(response.headers as unknown as Record<string, unknown>)
    // 2xx 范围内的状态码都会触发该函数。
    // 对响应数据做点什么
    // dataAxios是axios 返回数据中的 data
    const dataAxios = response.data;
    // 登录/注册等标记了 skipAuthFailure 的请求，跳过全局认证失效处理
    if (response.config?.skipAuthFailure) {
      return dataAxios;
    }
    // 这个状态码是和后端约定的业务码（统一响应体 { code, message, data }）
    const code = dataAxios?.code;
    // 后端业务码 401/403 视为未登录/无权限 → 静默重登优先，失败走认证失效处理
    if (code != null && (Number(code) === 401 || Number(code) === 403)) {
      if (await trySilentLogin(response.config)) {
        return service({ ...response.config, __ssoRetried: true });
      }
      if (!handleAuthFailure()) {
        notifyAuthError();
      }
      return Promise.reject(dataAxios);
    }
    return dataAxios;
  },
  async function (error: any) {
    // 超出2xx范围的状态码都会触发该函数。
    // 对响应错误做点什么
    // 登录/注册等请求失败由调用方处理，不触发全局认证失效逻辑
    if (error?.config?.skipAuthFailure) {
      return Promise.reject(error);
    }
    const status = error?.response?.status;
    // 平台访问拒绝（后端 403 + code=PLATFORM_ACCESS_DENIED）：提示切换平台，不跳登录/无权限页
    if (error?.response?.data?.code === 'PLATFORM_ACCESS_DENIED') {
      console.warn('[platform] 无权访问该平台，请切换平台')
      return Promise.reject(error)
    }
    // 非管理账号：后端带 X-Am-Denied 标记，跳无权限页（不清会话、不跳登录页）
    if (error?.response?.headers?.['x-am-denied'] === 'non-admin') {
      if (window.location.pathname !== '/unauthorized') {
        window.location.href = '/unauthorized'
      }
      return Promise.reject(error)
    }
    if (status === 401 || status === 403) {
      // 会话失效 → 静默重登优先（sso 模式，无 document 导航），失败走认证失效处理
      if (await trySilentLogin(error.config)) {
        return service({ ...error.config, __ssoRetried: true });
      }
      if (!handleAuthFailure()) {
        notifyAuthError();
      }
    } else if (!error?.response) {
      // 网络层错误（如 ECONNREFUSED / 超时），提示但不跳转登录页
      notifyNetworkError();
    } else {
      console.log("response error: {}", error);
    }
    return Promise.reject(error);
  }
)

// export default service;
export default function httpRequest<T = any>(
  config: StrictAxiosConfig
): Promise<T> {
  // 响应拦截器已把 axios 响应解包成业务数据，运行时返回的就是 T；
  // axios 的类型仍标注为 AxiosResponse，因此这里显式收窄
  return service(config) as unknown as Promise<T>
}
