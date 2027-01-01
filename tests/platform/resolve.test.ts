// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { resolveInitialPlatformId } from '../../src/store/platform-resolve'

let pass = 0, fail = 0
function check(name: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected)
  if (a === e) { pass++; console.log('PASS', name) }
  else { fail++; console.log('FAIL', name, '\n  got ', a, '\n  want', e) }
}

const P = (id: string, console = false) => ({ id, console })
const LIST = [P('2'), P('1', true), P('3')]

// 保存过且仍存在 → 用它
check('saved valid', resolveInitialPlatformId('3', LIST), '3')
// 历史遗留 ALL → 视为未保存，落到 console 平台
check('saved ALL falls back to console', resolveInitialPlatformId('ALL', LIST), '1')
// 保存的平台已被删除 → 落到 console 平台
check('saved missing falls back to console', resolveInitialPlatformId('99', LIST), '1')
// 无保存值 → console 平台
check('no saved -> console', resolveInitialPlatformId(null, LIST), '1')
// 没有 console 平台 → 第一个
check('no console -> first', resolveInitialPlatformId(null, [P('7'), P('8')]), '7')
check('no console with saved ALL -> first', resolveInitialPlatformId('ALL', [P('7')]), '7')
// 平台列表为空 → null，调用方不得发业务请求
check('empty platforms -> null', resolveInitialPlatformId(null, []), null)
check('empty platforms with saved -> null', resolveInitialPlatformId('1', []), null)

console.log('\n' + pass + ' passed, ' + fail + ' failed')
if (fail) process.exit(1)
