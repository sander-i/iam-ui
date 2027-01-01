// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { normalizeLoadedCustomization, hasCustomization } from '../../src/utils/customization-response'

type CheckFn = (name: string, actual: unknown, expected: unknown) => void

/** 由 model.test.ts 统一执行与汇总 */
export function runCustomizationResponseTests(check: CheckFn) {
  // GET 正常返回 JSON 文本
  check('resp: valid json passes through',
    normalizeLoadedCustomization('{"version":2}'),
    { json: '{"version":2}', abnormal: false })
  // 无配置：后端返回 Java/JSON null
  check('resp: null data is empty',
    normalizeLoadedCustomization(null),
    { json: '', abnormal: false })
  check('resp: undefined data is empty',
    normalizeLoadedCustomization(undefined),
    { json: '', abnormal: false })
  // 存量脏数据：字符串 "null"
  check('resp: string "null" is empty and abnormal',
    normalizeLoadedCustomization('null'),
    { json: '', abnormal: true })
  check('resp: padded "null" is empty and abnormal',
    normalizeLoadedCustomization('  null \n'),
    { json: '', abnormal: true })
  // 空串
  check('resp: blank string is empty',
    normalizeLoadedCustomization('   '),
    { json: '', abnormal: false })
  // 契约违规：data 是对象而不是字符串
  check('resp: object data is abnormal',
    normalizeLoadedCustomization({ version: 2 }),
    { json: '', abnormal: true })

  // 列表展示
  check('has: normal json', hasCustomization('{"version":2}'), true)
  check('has: empty object json', hasCustomization('{}'), true)
  check('has: string "null"', hasCustomization('null'), false)
  check('has: blank', hasCustomization('  '), false)
  check('has: null', hasCustomization(null), false)
  check('has: undefined', hasCustomization(undefined), false)
}
