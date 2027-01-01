// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * 初始平台推导（纯函数，便于单测）。
 * 背景：「全部平台（ALL）」视图已下线，后端对 X-Platform-Id: ALL 一律 403，
 * 因此这里绝不能产出 'ALL'。
 */

export interface PlatformLike {
  id: string
  console: boolean
}

/** 历史遗留的「全部平台」标识，出现在 localStorage 里时视为未保存 */
const LEGACY_ALL = 'ALL'

/**
 * 计算初始平台 id。
 * 顺序：保存过且仍存在 → IAM 控制台（console === true）→ 列表首个 → null。
 * 返回 null 表示平台列表为空，调用方不得发出任何业务请求。
 */
export function resolveInitialPlatformId(saved: string | null, platforms: PlatformLike[]): string | null {
  const ids = platforms.map(p => String(p.id))
  if (saved && saved !== LEGACY_ALL && ids.includes(saved)) return saved
  const consolePlatform = platforms.find(p => p.console)
  if (consolePlatform) return String(consolePlatform.id)
  if (ids.length) return ids[0]
  return null
}
