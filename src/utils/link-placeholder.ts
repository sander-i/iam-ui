// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * 链接占位符替换（纯函数，无 Vue 依赖），便于单测。
 * 供 `LinkPlaceholderHelper.vue` 使用。
 */

/**
 * 只替换与目标完全相等的整行 / 整元素，避免把 `http://a.cn/cb2` 当成 `http://a.cn/cb` 的前缀误改。
 * 保持原有形态：JSON 数组仍写回 JSON，行文本仍按行。
 *
 * @param cur         原始字段值（JSON 数组串或按行文本）
 * @param url         要替换的完整链接
 * @param placeholder 替换后的占位符（如 `{HOST}`）
 * @returns 替换后的值；没有任何命中时原样返回 `cur`
 */
export const replaceExact = (cur: string, url: string, placeholder: string): string => {
  const t = cur.trim()
  if (t.startsWith('[')) {
    try {
      const arr = JSON.parse(t)
      if (Array.isArray(arr)) {
        const next = arr.map((x: unknown) => (String(x) === url ? placeholder : x))
        return next.some((v, i) => v !== arr[i]) ? JSON.stringify(next) : cur
      }
    } catch { /* 按行处理 */ }
  }
  const lines = cur.split('\n')
  const next = lines.map((line) => (line.trim() === url ? placeholder : line))
  return next.some((v, i) => v !== lines[i]) ? next.join('\n') : cur
}
