// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { reactive } from 'vue'
import httpRequest from '@/request'
import { usePlatformStore } from '@/store/platform'

/**
 * 当前平台权限码（§3 / §5 v-permission）。
 */
const state = reactive({
  codes: [] as string[],
  ready: false,
})

export function usePermissionStore() {
  return state
}

export function hasPermission(code: string): boolean {
  // 超管全放行
  if (usePlatformStore().superAdmin) return true
  return state.codes.includes(code)
}

/** 平台切换后重拉权限码（§3 交互流程第 4 步） */
export async function loadPermissionCodes(): Promise<void> {
  const res: any = await httpRequest({ url: '/iam/api/v1/permission/codes', method: 'get' })
  const list = Array.isArray(res) ? res : (res?.data ?? [])
  state.codes = list.map((c: any) => String(c))
  state.ready = true
}
