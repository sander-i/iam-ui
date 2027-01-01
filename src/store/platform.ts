// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { reactive } from 'vue'
import httpRequest from '@/request'
import { resolveInitialPlatformId } from './platform-resolve'

/**
 * 平台切换器全局状态（§3）。
 * 说明：方案用 Pinia defineStore；本模块因 iam-ui 当前未引入 Pinia，改用 Vue reactive
 * 单例实现等价 API（usePlatformStore 返回 state），待引入 Pinia 后可平滑替换。
 */

export interface PlatformItem {
  id: string
  code: string
  name: string
  console: boolean // 是否控制台自身平台(type=1)
}

const state = reactive({
  /** 当前平台 id；null 表示尚未选定（此时不得发业务请求） */
  currentPlatformId: null as string | null,
  platforms: [] as PlatformItem[],
  superAdmin: false,
  ready: false,
  /** 平台切换版本号：仅用于重挂载业务页面（刷新数据），不触发菜单/路由重建 */
  version: 0,
})

let initPromise: Promise<void> | null = null

export function usePlatformStore() {
  return state
}

export function setCurrentPlatform(id: string) {
  const changed = state.currentPlatformId !== id
  state.currentPlatformId = id
  if (changed) {
    // 仅版本号递增：页面据 key 重挂载以按新平台拉数据；菜单树固定来自 IAM_CONSOLE，不重建
    state.version++
  }
  try { localStorage.setItem('iam.platformId', id) } catch { /* ignore */ }
}

/** 共享 initPromise，避免重复初始化；ready 置 false 前不发业务请求。
 *  失败时清空缓存，让后续请求可重试（否则整个会话的所有业务请求都会以同一原因失败）。 */
export function ensurePlatformReady(): Promise<void> {
  if (!initPromise) {
    initPromise = initPlatform().catch((err) => {
      initPromise = null
      throw err
    })
  }
  return initPromise
}

async function initPlatform() {
  if (state.ready) return
  const res: any = await httpRequest({ url: '/iam/api/v1/platform/accessible', method: 'get' })
  const list = Array.isArray(res) ? res : (res?.data ?? [])
  state.platforms = list.map((p: any) => ({
    id: String(p.id),
    code: p.code,
    name: p.name,
    console: !!p.console,
  }))
  // 超管标记：调 /api/v1/auth/admin 自检（已列入平台可选路径白名单，无需 X-Platform-Id）
  try {
    const adminRes: any = await httpRequest({ url: '/iam/api/v1/auth/admin', method: 'get', skipAuthFailure: true } as any)
    state.superAdmin = adminRes?.data === true
  } catch (e) {
    state.superAdmin = false
  }
  const saved = localStorage.getItem('iam.platformId')
  const nextId = resolveInitialPlatformId(saved, state.platforms)
  if (nextId) {
    setCurrentPlatform(nextId)
  } else {
    // 平台列表为空：保持未选定状态，业务请求会被 request 拦截器显式拒绝
    state.currentPlatformId = null
    try { localStorage.removeItem('iam.platformId') } catch { /* ignore */ }
  }
  state.ready = true
}
