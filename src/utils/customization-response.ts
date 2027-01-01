// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * 定制化接口响应归一（纯函数，便于单测）。
 *
 * 后端契约（am PlatformClientController）：
 *   GET  .../customization          data = JSON 字符串 | null
 *   POST .../customization/validate data = { valid, warnings, customization: object|null }
 *   PUT  .../customization          data = { saved: true }
 *
 * 已知脏数据：历史版本曾把 Jackson NullNode 序列化成 4 字符字符串 `null` 写进库，
 * GET 会把它当作有效配置返回。这里统一按「无有效配置」处理，让用户直接编辑保存即可自愈。
 */

export interface LoadedCustomization {
  /** 可直接交给表单的 JSON 文本；空串表示无有效配置 */
  json: string
  /** 原配置异常（字符串 "null" 或非字符串形态），界面应给轻提示但不禁用编辑 */
  abnormal: boolean
}

/** 库中历史脏值：字符串形式的 JSON null */
const LEGACY_NULL_TEXT = 'null'

export function normalizeLoadedCustomization(data: unknown): LoadedCustomization {
  if (typeof data !== 'string') {
    // 契约是 String；拿到对象说明后端改动或代理二次解析，按异常处理但不静默丢弃提示
    return { json: '', abnormal: data != null }
  }
  const text = data.trim()
  if (!text) return { json: '', abnormal: false }
  if (text === LEGACY_NULL_TEXT) return { json: '', abnormal: true }
  return { json: data, abnormal: false }
}

/**
 * 是否已配置定制化。
 * 列表接口返回的是库中原始列值，未归一，可能仍是字符串 "null"。
 */
export function hasCustomization(json: unknown): boolean {
  if (typeof json !== 'string') return false
  const text = json.trim()
  return !!text && text !== LEGACY_NULL_TEXT
}
