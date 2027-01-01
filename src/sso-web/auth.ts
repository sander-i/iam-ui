// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

// sso-client-web 核心：createSsoAuth
// 接入方只需：复制本目录 -> createSsoAuth 配置 -> 路由守卫挂钩 -> axios 挂载
import { ref, type Ref } from 'vue'
import type { SsoUser } from './sso'
import type { RBody, SsoAuth, SsoAuthConfig, SsoRequestLike } from './types'

// 静默重登超时（毫秒）：整条授权链超时视为失败，回退跳转
const SILENT_TIMEOUT_MS = 8000

// 默认请求实现：fetch + credentials: 'include'（同源经代理访问后端 SDK 端点）
const defaultRequest: SsoRequestLike = {
  async get(url: string) {
    const resp = await fetch(url, { credentials: 'include' })
    return resp.json()
  },
  async post(url: string) {
    const resp = await fetch(url, { method: 'POST', credentials: 'include' })
    return resp.json()
  }
}

// 兼容两种响应形态：① 原生 R 体 {success,data}；② axios 包装 {data: R 体}
function normalizeR<T>(res: any): RBody<T> {
  if (res && typeof res === 'object') {
    if ('success' in res) return res as RBody<T>
    const inner = res.data
    if (inner && typeof inner === 'object' && 'success' in inner) return inner as RBody<T>
  }
  return { success: false }
}

// 权限提取：兼容 ['code'] 与 [{code:'x'}]
function extractPermissions(raw: any): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((item) => {
      if (typeof item === 'string') return item
      if (item && typeof item === 'object' && typeof item.code === 'string') return item.code
      return ''
    })
    .filter((code) => code !== '')
}

export function createSsoAuth<TProfile = SsoUser>(config: SsoAuthConfig<TProfile>): SsoAuth<TProfile> {
  const loginPath = config.loginPath ?? '/sso/login'
  const logoutPath = config.logoutPath ?? '/sso/logout'
  // 未显式配置时按 logoutPath 派生（适配带前缀的挂载，如 /iam/sso/logout -> /iam/sso/logout/global）
  const logoutGlobalPath = config.logoutGlobalPath ?? (logoutPath + '/global')
  const mePath = config.mePath ?? '/sso/me'
  const prefix = config.storagePrefix ?? 'sso'
  const request = config.request ?? defaultRequest
  const onProfile = config.onProfile
  const fallbackPath = config.fallbackPath ?? '/'

  const kToken = prefix + 'Token'
  const kPermissions = prefix + 'Permissions'
  const kUserProfile = prefix + 'UserProfile'
  const kSessionVerified = prefix + 'SessionVerified'

  // 401 跳转防抖：并发请求同时 401 只跳一次
  let redirecting = false

  // 静默重登单次飞行：并发 401 共享同一条授权链
  let silentInFlight: Promise<boolean> | null = null

  function readUserProfile(): TProfile | null {
    const raw = localStorage.getItem(kUserProfile)
    if (!raw) return null
    try {
      return JSON.parse(raw) as TProfile
    } catch {
      return null
    }
  }

  const userProfileRef = ref<TProfile | null>(readUserProfile()) as unknown as Ref<TProfile | null>

  function getToken(): string | null {
    return localStorage.getItem(kToken)
  }

  function setToken(value: string | null): void {
    if (value) {
      localStorage.setItem(kToken, value)
    } else {
      localStorage.removeItem(kToken)
    }
  }

  function getPermissions(): string[] {
    return localStorage.getItem(kPermissions)?.split(',') || []
  }

  function setPermissions(value: any): void {
    if (value == null) {
      localStorage.removeItem(kPermissions)
      return
    }
    localStorage.setItem(kPermissions, extractPermissions(value).join(','))
  }

  function getUserProfile(): TProfile | null {
    return userProfileRef.value
  }

  function setUserProfile(value: TProfile | null): void {
    userProfileRef.value = value
    if (value) {
      localStorage.setItem(kUserProfile, JSON.stringify(value))
    } else {
      localStorage.removeItem(kUserProfile)
    }
  }

  function getSessionVerified(): boolean {
    return sessionStorage.getItem(kSessionVerified) === 'true'
  }

  function setSessionVerified(verified: boolean): void {
    sessionStorage.setItem(kSessionVerified, String(verified))
  }

  function clearSession(): void {
    localStorage.removeItem(kToken)
    localStorage.removeItem(kPermissions)
    localStorage.removeItem(kUserProfile)
    sessionStorage.removeItem(kSessionVerified)
    userProfileRef.value = null
  }

  function redirectToSso(redirectPath: string = '/'): void {
    window.location.href = `${window.location.origin}${loginPath}?redirect=${encodeURIComponent(redirectPath)}`
  }

  // 静默重登：借 SSO 会话在 JS 层跟随完整授权链（login -> authorize -> callback -> me），
  // 全程无 document 导航；成功则本端会话已重建，返回 true。
  // 失败（SSO 会话失效 / 跨站不可读响应）返回 false，由调用方回退原跳转链。
  async function doSilentLogin(): Promise<boolean> {
    const url = `${window.location.origin}${loginPath}?redirect=${encodeURIComponent(mePath)}`
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timer = controller ? window.setTimeout(() => controller.abort(), SILENT_TIMEOUT_MS) : undefined
    try {
      // 阶段一：no-cors 跟随整条授权链。响应不可读（opaque）无妨——链上各跳的 Set-Cookie 照常生效，
      // 服务端会借 SSO 会话重建本端本地会话。不能用 cors 模式：链中跨源跳（SSO 8443）之后，
      // 回调与 /me 的同源响应也会被按跨源校验，缺少 ACAO 会被直接拦截（Chrome 实测）。
      await fetch(url, {
        credentials: 'include',
        mode: 'no-cors',
        redirect: 'follow',
        signal: controller ? controller.signal : undefined
      })
      // 阶段二：同源探测 /me 判定结果（SDK 未登录返回 HTTP 200 + 业务码，必须读 body 而非 status）
      const resp = await fetch(mePath, {
        credentials: 'include',
        signal: controller ? controller.signal : undefined
      })
      if (!resp.ok) return false
      if (!(resp.headers.get('content-type') || '').toLowerCase().includes('json')) return false
      const body = normalizeR<SsoUser>(await resp.json())
      if (!body.success || !body.data) return false
      applyMe(body.data)
      return true
    } catch (e) {
      console.warn('[sso] 静默重登失败（SSO 会话失效、不可达或跨站受限），回退跳转链', e)
      return false
    } finally {
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }

  /** 静默重登（单次飞行）：并发调用共享同一条进行中的链 */
  function silentLogin(): Promise<boolean> {
    if (!silentInFlight) {
      silentInFlight = doSilentLogin().finally(() => {
        silentInFlight = null
      })
    }
    return silentInFlight
  }

  async function fetchMe(): Promise<RBody<SsoUser> | null> {
    try {
      return normalizeR<SsoUser>(await request.get(mePath))
    } catch (e) {
      console.warn('[sso] 获取当前用户失败', e)
      return null
    }
  }

  // 用 /me 返回的原始数据写入本地会话（资料映射由 onProfile 决定）
  function applyMe(rawData: SsoUser): void {
    const profile = onProfile ? onProfile(rawData) : (rawData as unknown as TProfile)
    setToken(rawData.userId != null ? String(rawData.userId) : '')
    setPermissions((profile as any)?.permissions)
    setUserProfile(profile)
    setSessionVerified(true)
  }

  async function verifyLogin(): Promise<boolean> {
    const res = await fetchMe()
    if (!res || !res.success || !res.data) {
      console.log('[sso] 验证失败，清除认证信息')
      clearSession()
      return false
    }
    applyMe(res.data)
    return true
  }

  async function refreshMe(): Promise<TProfile | null> {
    const res = await fetchMe()
    if (!res || !res.success || !res.data) return null
    applyMe(res.data)
    return userProfileRef.value
  }

  async function logout(options?: { mode?: 'local' | 'global'; fallback?: () => void }): Promise<void> {
    const mode = options?.mode ?? 'global'
    let ssoLogoutUrl = ''
    try {
      const path = mode === 'global' ? logoutGlobalPath : logoutPath
      const res = normalizeR<{ ssoLogoutUrl?: string }>(await request.post(path, undefined, { skipAuthFailure: true }))
      if (res.success && res.data) {
        ssoLogoutUrl = res.data.ssoLogoutUrl || ''
      }
    } catch (e) {
      console.error('[sso] 退出登录时发生错误', e)
    }
    // 兼容旧版 sso-client：无 /logout/global 端点时退回本地登出，旧端点同样返回 ssoLogoutUrl
    if (mode === 'global' && !ssoLogoutUrl) {
      try {
        const res = normalizeR<{ ssoLogoutUrl?: string }>(await request.post(logoutPath, undefined, { skipAuthFailure: true }))
        if (res.success && res.data) {
          ssoLogoutUrl = res.data.ssoLogoutUrl || ''
        }
      } catch (e) {
        console.error('[sso] 本地登出兜底失败', e)
      }
    }
    clearSession()
    if (mode === 'global' && ssoLogoutUrl) {
      window.location.href = ssoLogoutUrl
      return
    }
    if (options?.fallback) {
      options.fallback()
      return
    }
    if (mode === 'local') {
      return
    }
    window.location.href = fallbackPath
  }

  /**
   * 401 触发的登录跳转要带回当前页面，否则会覆盖路由守卫已经传好的目标路径。
   *
   * 实测链路：守卫先跳 /iam/sso/login?redirect=/system/user（正确），页面加载后
   * 首个 /me 或 /permission/codes 返回 401，这里再跳一次并写死 '/'，7ms 内把
   * 原目标覆盖掉，登录后落到 /dashboard/overview 而不是 /system/user。
   *
   * 登录链自身的路径不能作为回跳目标，否则 401 → 跳登录 → 401 会形成循环。
   */
  function currentReturnPath(): string {
    const p = window.location.pathname + window.location.search + window.location.hash
    if (!p || p === '/') return '/'
    // 登录链自身的所有端点（login / callback / logout / me）都不能作为回跳目标
    const authPrefix = loginPath.replace(/\/login$/, '')
    if (authPrefix && p.startsWith(authPrefix)) return '/'
    if (p.startsWith(mePath)) return '/'
    return p
  }

  // 认证失效统一处理（axios 401 / 路由守卫共用）
  // 返回是否由本次调用触发跳转（防抖期内返回 false）
  function handleAuthFailure(): boolean {
    clearSession()
    if (redirecting) return false
    redirecting = true
    redirectToSso(currentReturnPath())
    return true
  }

  return {
    userProfileRef,
    getToken,
    setToken,
    getPermissions,
    setPermissions,
    getUserProfile,
    setUserProfile,
    getSessionVerified,
    setSessionVerified,
    clearSession,
    redirectToSso,
    fetchMe,
    verifyLogin,
    refreshMe,
    logout,
    handleAuthFailure,
    silentLogin
  }
}
