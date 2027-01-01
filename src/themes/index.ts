// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * 主题运行时装配（M3）。
 *
 * 状态机在 `@keystone/runtime-core` 的 `createThemeController()`，写 DOM 由
 * `@keystone/runtime-web` 的 `bindController()` 负责。本文件只做三件事：
 *   1. 用与 `<head>` 防闪脚本一致的存储键 `ks-theme` 创建控制器；
 *   2. 绑定 DOM，并在 `main.ts` 里 `initTheme()` 启动；
 *   3. 对外暴露最小 API（setBase / setSkin / setMode / getResolved / 定制化注入）。
 *
 * 未注入的可选能力：
 *   - `holidayResolver`：本仓不依赖 `chinese-days`，全局节假日档不生效；
 *     平台自定义节日（`custom.theme.holidays`）不受影响。
 *   - `extraTokenVars` / `assetVars`：本仓只消费共享的 `--ds-*` 令牌，无私有令牌与背景图。
 */
import {
  createThemeController,
  normalizeClientCustomization,
  type Base,
  type ClientCustomization,
  type Resolved,
  type Skin,
  type ThemeCapabilities,
  type UserPref,
} from '@keystone/runtime-core'
import { bindController } from '@keystone/runtime-web'

/** 与 `index.html` 的防闪脚本、`@keystone/runtime-web` 的默认键保持一致 */
export const THEME_STORAGE_KEY = 'ks-theme'

/**
 * 兼容 M3 之前的存储形态：旧版 `ks-theme` 是裸字符串 `light` / `dark`，
 * 控制器只解析 JSON。不迁移的话，防闪脚本按旧值上色、控制器却回落 auto，
 * 首帧会出现一次反向闪动。这里把裸字符串一次性改写成控制器认的偏好对象。
 */
function migrateLegacyStorage(): void {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY)
    if (raw !== 'light' && raw !== 'dark') return
    localStorage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ mode: 'manual', skin: 'default', base: raw, variants: {} }),
    )
  } catch {
    /* 隐私模式 / 无 localStorage：忽略，控制器自行回落内存存储 */
  }
}

migrateLegacyStorage()

const controller = createThemeController({ storageKey: THEME_STORAGE_KEY })

/**
 * 深链覆盖：`?theme=` / `?skin=` 优先级最高（与 `<head>` 防闪脚本一致），但**不落盘**——
 * 只对本次访问生效。防闪脚本已按 URL 上色，这里必须同步到控制器，否则 `init()`
 * 会用存储值把首帧颜色改回去。做法是临时快照存储、应用覆盖、再还原，控制器内存态保留覆盖值。
 */
function applyUrlOverride(): void {
  if (typeof location === 'undefined') return
  let q: URLSearchParams
  try {
    q = new URLSearchParams(location.search)
  } catch {
    return
  }
  const theme = q.get('theme')
  const skin = q.get('skin')
  const validTheme = theme === 'light' || theme === 'dark'
  const validSkin =
    skin === 'default' || skin === 'national-day' || skin === 'mid-autumn' || skin === 'spring-festival'
  if (!validTheme && !validSkin) return

  let snapshot: string | null = null
  try {
    snapshot = localStorage.getItem(THEME_STORAGE_KEY)
  } catch {
    /* 无 localStorage：照常应用，本来也不会持久化 */
  }
  if (validSkin) {
    // 只带 ?skin= 时沿用当前解析出的底色，与防闪脚本「皮肤取 URL、底色取存储」一致
    controller.setSkin(skin as Skin, validTheme ? (theme as Base) : controller.getResolved().base)
  } else if (validTheme) {
    controller.setBase(theme as Base)
  }
  try {
    if (snapshot === null) localStorage.removeItem(THEME_STORAGE_KEY)
    else localStorage.setItem(THEME_STORAGE_KEY, snapshot)
  } catch {
    /* 忽略 */
  }
}

applyUrlOverride()

/** 立即写一次，之后每次解析结果变化重写 dataset 与 CSS 变量 */
bindController(controller)

/** 启动：首次解析 + 昼夜边界定时器 + 回前台刷新；重复调用只重新解析 */
export function initTheme(): void {
  controller.init()
}

export function getResolved(): Resolved {
  return controller.getResolved()
}

export function getPref(): UserPref {
  return controller.getPref()
}

export function getCustomization(): ClientCustomization | null {
  return controller.getCustomization()
}

export function getCapabilities(): ThemeCapabilities {
  return controller.getCapabilities()
}

export function subscribeTheme(listener: () => void): () => void {
  return controller.subscribe(listener)
}

export function setMode(mode: UserPref['mode']): void {
  controller.setMode(mode)
}

export function setSkin(skin: Skin, base?: Base): void {
  controller.setSkin(skin, base)
}

export function setBase(base: Base): void {
  controller.setBase(base)
}

export function refreshTheme(now?: Date): Resolved {
  return controller.refresh(now)
}

export function resetTheme(): void {
  controller.reset()
}

export function disposeTheme(): void {
  controller.dispose()
}

/**
 * 定制化注入：`normalizeClientCustomization` 是唯一闸门（v1→v2 迁移、枚举/时区/URL 校验）。
 * 原始值可能是 JSON 字符串（am 侧契约），也可能是已解析的对象；两者都接受。
 * 归一化失败时置空，控制器回落纯用户主题。
 */
export function applyCustomization(raw: unknown, clientId = ''): ClientCustomization | null {
  let value = raw
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value)
    } catch {
      value = null
    }
  }
  const normalized = normalizeClientCustomization(value, clientId, {
    warn: import.meta.env.DEV ? console.warn : undefined,
  })
  controller.setCustomization(normalized)
  return normalized
}
