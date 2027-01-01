// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * iam-ui 心跳检测装配（仅 sso 模式生效）
 *
 * - client_id 来源：am 后端 application.yml 的 sso.client.client-id（可用 VITE_SSO_CLIENT_ID 覆盖）
 * - mePath：AM BFF 的登录态校验接口（BFF 会话失效时返回未登录）
 * - customizationPath：SSO 定制化接口，默认经 iam-ui 的 /sso 代理访问 SSO
 * - 心跳开关与间隔由 SSO 侧「定制化 -> 功能定制 -> 心跳检测间隔」驱动（0 = 关闭）
 *
 * 说明：本模块不 import ssoAuth，避免与装配点（auth/sso-auth.ts）形成循环依赖；
 * 心跳在登录态校验通过处调用 ensureSsoHeartbeat() 启动，幂等。
 */
import { createSsoHeartbeat, type SsoHeartbeat, type SsoHeartbeatCustomization, type SsoAccountChangeInfo } from '@/sso-web'
import { authConfig } from '@/auth/auth-config'
// 主题运行时：定制化配置 -> 归一化 -> controller（不参与心跳逻辑）
import { applyCustomization } from '@/themes'

/**
 * iam-ui 在 SSO 注册的 client_id（可用 VITE_SSO_CLIENT_ID 覆盖）。
 * client_id 是 OAuth2 的公开标识（会出现在 authorize URL 与前端请求里），不是密钥；
 * 真正的凭据是后端保存的 client_secret。自建部署时请改为自己在 SSO 注册得到的值。
 */
export const AM_SSO_CLIENT_ID = 'sso_f1796009fa3419d2'

const DEFAULT_ME_PATH = '/iam/sso/me'
const DEFAULT_CUSTOMIZATION_PATH = '/sso/oauth/customization'

const clientId = (import.meta.env.VITE_SSO_CLIENT_ID as string | undefined) || AM_SSO_CLIENT_ID
const mePath = (import.meta.env.VITE_SSO_ME_PATH as string | undefined) || DEFAULT_ME_PATH
const customizationPath =
  (import.meta.env.VITE_SSO_CUSTOMIZATION_PATH as string | undefined) || DEFAULT_CUSTOMIZATION_PATH

export interface SsoHeartbeatHooks {
  /** 登录态失效（连续失败）回调 */
  onExpired?: () => void
  /** 定制化配置加载完成回调（可读取 features.allowRegister 等） */
  onConfigLoaded?: (config: SsoHeartbeatCustomization | null) => void
  /** 账号切换回调：SSO 侧切换账号后需重新加载本端用户信息 */
  onAccountChanged?: (info: SsoAccountChangeInfo) => void
}

let heartbeat: SsoHeartbeat | null = null
let currentHooks: SsoHeartbeatHooks = {}

function getHeartbeat(): SsoHeartbeat {
  if (!heartbeat) {
    heartbeat = createSsoHeartbeat({
      clientId,
      mePath,
      customizationPath,
      onExpired: function () { currentHooks.onExpired?.() },
      onAccountChanged: function (info) { currentHooks.onAccountChanged?.(info) },
      onConfigLoaded: function (config) {
        // 主题定制化：原始配置先过唯一闸门（v1→v2 迁移、枚举/时区/URL 校验）再喂控制器。
        // 只读消费，不改心跳行为，也不额外发请求。
        applyCustomization(config, clientId)
        if (currentHooks.onConfigLoaded) currentHooks.onConfigLoaded(config)
        else console.debug('[sso-heartbeat] 已加载 SSO 定制化配置', config ? config.features : null)
      }
    })
  }
  return heartbeat
}

/** 幂等启动心跳（登录态确立后调用）；可同时更新回调 */
export function ensureSsoHeartbeat(hooks?: SsoHeartbeatHooks): void {
  if (authConfig().authMode !== 'sso') return
  // 合并而非覆盖：避免后续调用（只带 onExpired）把账号切换回调丢掉
  if (hooks) currentHooks = { ...currentHooks, ...hooks }
  getHeartbeat().start()
}

/** 兼容旧调用：启动心跳 */
export function startSsoHeartbeat(hooks: SsoHeartbeatHooks = {}): void {
  ensureSsoHeartbeat(hooks)
}

/**
 * 登录/刷新 token 时拉取一次定制化配置，把心跳间隔写入 localStorage + cookie（含 0=关闭）。
 * 心跳 beat 会低频自动校正；此函数保证首次启动即用最新间隔。
 */
export async function fetchAndStoreHeartbeatInterval(): Promise<void> {
  try {
    const resp = await fetch(customizationPath + '?client_id=' + encodeURIComponent(clientId), {
      method: 'GET',
      credentials: 'include'
    })
    if (!resp.ok) return
    const body = (await resp.json()) as { success?: boolean; data?: { features?: { heartbeatIntervalSeconds?: number } } }
    if (!body || body.success !== true || !body.data) return
    const interval = body.data.features?.heartbeatIntervalSeconds
    if (typeof interval === 'number' && interval >= 0) {
      localStorage.setItem('ssoHeartbeatInterval', String(interval))
      document.cookie = 'ssoHeartbeatInterval=' + interval + '; path=/; max-age=86400; SameSite=Lax'
    }
  } catch {
    // 拉取失败静默，心跳用 localStorage 旧值或默认值
  }
}

/** 停止心跳（登出 / 会话清理时调用，幂等） */
export function stopSsoHeartbeat(): void {
  heartbeat?.stop()
}

/** 心跳是否运行中 */
export function isSsoHeartbeatRunning(): boolean {
  return heartbeat?.isRunning() ?? false
}
