// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import axios from 'axios'
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'
import JSONbigFactory from 'json-bigint'
import { authRouter } from '@/auth/auth-router'
import { notifyNetworkError, notifyAuthError } from '@/utils/http-error'

const { handleAuthFailure } = authRouter()
const JSONbig = JSONbigFactory({
  storeAsString: true
})

export type StrictAxiosConfig = {
  url: string
  method: 'get' | 'post' | 'put' | 'delete' | 'patch'
} & Omit<AxiosRequestConfig, 'url' | 'method'> // 保留其他配置属性

//创建一个axios实例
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
    // 'token': 'your token',
    'X-Requested-With': 'XMLHttpRequest',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Origin, X-Requested-With, Content-Type, Accept',
  },
  // transformResponse: [function (data: any) {
  //   try {
  //     return data ? JSON.parse(data) : null;
  //   } catch (e) {
  //     console.error("Error JSON.parse {}", new Date().toLocaleTimeString());
  //     return e;
  //   }
  // }]
  transformResponse: [
    data => {
      try {
        // 使用 json-bigint 解析，保持 long 型精度
        return data ? JSONbig.parse(data) : null
      } catch (e) {
        console.error("Error JSON.parse {}", new Date().toLocaleTimeString(), e)
        return e
      }
    }
  ]
});

/**
 * 添加请求拦截器
 */
service.interceptors.request.use(
  function (config: any) {
    // 在发送请求之前做些什么
    return config;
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
  function (response: any) {
    // 2xx 范围内的状态码都会触发该函数。
    // 对响应数据做点什么
    // dataAxios是axios 返回数据中的 data
    const dataAxios = response.data;
    // 登录/注册等标记了 skipAuthFailure 的请求，跳过全局认证失效处理
    if (response.config?.skipAuthFailure) {
      return dataAxios;
    }
    // 这个状态码是和后端约定的业务码
    const code = dataAxios?.reset;
    // 后端业务码 401/403 视为未登录/无权限 → 认证失效处理
    if (code != null && (Number(code) === 401 || Number(code) === 403)) {
      if (!handleAuthFailure()) {
        notifyAuthError();
      }
      return Promise.reject(dataAxios);
    }
    return dataAxios;
  },
  function (error: any) {
    // 超出2xx范围的状态码都会触发该函数。
    // 对响应错误做点什么
    // 登录/注册等请求失败由调用方处理，不触发全局认证失效逻辑
    if (error?.config?.skipAuthFailure) {
      return Promise.reject(error);
    }
    const status = error?.response?.status;
    if (status === 401 || status === 403) {
      // 会话失效 → 认证失效处理（sso 模式跳转登录页；mock 模式仅提示）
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
