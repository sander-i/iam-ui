// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { parseModel, modelToJson, emptyModel, displayLayout } from '../../src/utils/customization-model'
// sso-ui 源码通过 esbuild alias `@sso` 解析（默认同级 ../sso-ui，可用 SSO_UI_DIR 覆盖），
// 详见 tests/customization/run-model-test.mjs
import { normalizeClientCustomization } from '@sso/customization/normalize'
import { resolveView, parseWallTime } from '@sso/themes/resolve'
import { runLinkPlaceholderTests } from './link-placeholder.test'
import { runCustomizationResponseTests } from './customization-response.test'
import fs from 'node:fs'
import path from 'node:path'

const EXAMPLES = path.resolve(process.cwd(), process.env.SSO_UI_DIR || '../sso-ui', 'docs/examples')

let pass = 0, fail = 0
function sortKeys(v: any): any {
  if (Array.isArray(v)) return v.map(sortKeys)
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map(k => [k, sortKeys(v[k])]))
  return v
}
function checkDeep(name: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(sortKeys(actual)), e = JSON.stringify(sortKeys(expected))
  if (a === e) { pass++; console.log('PASS', name) }
  else { fail++; console.log('FAIL', name, '| got ', a, '| want', e) }
}
function check(name: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected)
  if (a === e) { pass++; console.log('PASS', name) }
  else { fail++; console.log('FAIL', name, '\n  got ', a, '\n  want', e) }
}

const example = JSON.parse(fs.readFileSync(path.join(EXAMPLES, 'client-customization.v2.json'), 'utf8'))

// --- 1. examples/v2 读入表单 ---
const loaded = parseModel(JSON.stringify(example))
check('load: no error', loaded.error, '')
check('load: layout', loaded.model.layout, 'split')
// 期望值取自示例文件本身：sso-ui 改示例品牌文案时这里不应该跟着失效，
// 断言要验证的是 parseModel 是否如实映射 brand 三段
check('load: brand', [loaded.model.brand.logo, loaded.model.brand.title, loaded.model.brand.footer],
  [example.brand.logo, example.brand.title, example.brand.footer])
check('load: policy', loaded.model.theme.policy, 'selectable')
check('load: allowed', loaded.model.theme.allowed, ['light', 'dark'])
check('load: autoSwitch', [loaded.model.theme.autoSwitch.dayStart, loaded.model.theme.autoSwitch.dayEnd], ['06:00', '19:00'])
check('load: tokens', loaded.model.tokens, { accent: '#7c3aed', accent2: '#06b6d4', radius: '14px' })
check('load: holidays count', loaded.model.holidays.length, 2)
check('load: holiday1', [loaded.model.holidays[0].id, loaded.model.holidays[0].skin, loaded.model.holidays[0].priority],
  ['brand-day', 'brand', 200])
check('load: holiday1 annual', loaded.model.holidays[0].annual, ['11-11'])
check('load: holiday1 tokens', loaded.model.holidays[0].tokens, { accent: '#ff4d6d', accent2: '#ffd166' })
check('load: holiday1 assets', loaded.model.holidays[0].assets,
  { lightBackground: '/brand/brandday-light.webp', darkBackground: '/brand/brandday-dark.webp' })
check('load: holiday2 dates', loaded.model.holidays[1].dates, ['2026-06-18', '2026-06-19'])
check('load: holiday2 supportsBase', loaded.model.holidays[1].supportsBase, false)
check('load: features', [loaded.model.features.allowRegister, loaded.model.features.heartbeatIntervalSeconds], [false, 5])

// --- 2. 表单输出 → 前端解析（应等价于原示例） ---
const out = modelToJson(loaded.model)
const fromForm = normalizeClientCustomization(JSON.parse(out), 'demo-retail')!
const fromExample = normalizeClientCustomization(example, 'demo-retail')!
check('form output equals example (normalized)', JSON.stringify(fromForm), JSON.stringify(fromExample))

// --- 3. 表单输出 → 解析器行为与示例一致 ---
const auto = { mode: 'auto' as const, skin: 'default' as const, base: 'light' as const }
const at = (s: string) => parseWallTime(s, 'Asia/Shanghai')!
const a = resolveView(auto, fromForm, at('2026-11-11T22:00'))
const b = resolveView(auto, fromExample, at('2026-11-11T22:00'))
check('resolver same on brand-day', [a.base, a.skin, a.source, a.tokens['--sso-accent']],
  [b.base, b.skin, b.source, b.tokens['--sso-accent']])
check('brand-day values', [a.base, a.skin, a.source, a.tokens['--sso-accent']], ['dark', 'brand', 'client-holiday', '#ff4d6d'])

// --- 4. 空模型 ---
// P1：layout 未配置时用空值表示，不写入 JSON（渲染兜底 split）
checkDeep('empty model json', JSON.parse(modelToJson(emptyModel())), {
  version: 2, theme: { policy: 'inherit', allowHoliday: true },
  holidays: [], features: { allowRegister: true, heartbeatIntervalSeconds: 5 },
})
check('empty model has no layout key', 'layout' in JSON.parse(modelToJson(emptyModel())), false)
check('displayLayout falls back to split', displayLayout(emptyModel()), 'split')
check('empty model keeps no autoSwitch', 'autoSwitch' in JSON.parse(modelToJson(emptyModel())).theme, false)

// --- 6. extras（v1 legacy 顶层字段）原样回写 ---
// 表单不管理的顶层键必须保留，否则编辑一次老配置就永久丢失 style/web/android/clientId
const withLegacy = parseModel(JSON.stringify({
  version: 2,
  layout: 'split',
  style: { opacities: { brand: 0.5 }, align: 'left' },
  web: { title: '老配置' },
  android: { background: '#000' },
  clientId: 'legacy-client',
}))
check('extras: captured', Object.keys(withLegacy.extras).sort(), ['android', 'clientId', 'style', 'web'])
const legacyOut = JSON.parse(modelToJson(withLegacy.model, withLegacy.extras))
checkDeep('extras: style written back', legacyOut.style, { opacities: { brand: 0.5 }, align: 'left' })
checkDeep('extras: web written back', legacyOut.web, { title: '老配置' })
checkDeep('extras: android written back', legacyOut.android, { background: '#000' })
check('extras: clientId written back', legacyOut.clientId, 'legacy-client')
check('extras: form field version wins', legacyOut.version, 2)
// 不传 extras 时不应出现 legacy 键（保证默认行为不被意外改变）
check('extras: omitted when not passed', 'style' in JSON.parse(modelToJson(withLegacy.model)), false)

// --- 5. 脏 JSON 读入 ---
const dirty = parseModel('{"version":2,"layout":"diagonal","theme":{"policy":"weird"},"holidays":"oops"}')
check('dirty: no parse error', dirty.error, '')
check('dirty: layout falls back to empty', dirty.model.layout, '')
check('dirty: policy falls back', dirty.model.theme.policy, 'inherit')
check('dirty: holidays falls back', dirty.model.holidays, [])

const broken = parseModel('{not json')
check('broken: error reported', broken.error.length > 0, true)

// --- 6. 表单改值 → JSON 反映 ---
const edited = parseModel(JSON.stringify(example)).model
edited.brand.title = '新标题'
edited.theme.policy = 'fixed'
edited.theme.fixed = { base: 'dark', skin: 'default' }
edited.holidays.push({
  id: 'xmas', name: '圣诞', dates: [], annual: ['12-25'], skin: 'brand',
  supportsBase: true, defaultBase: 'dark', priority: 150,
  tokens: { accent: '#00ff00', accent2: '' }, assets: { lightBackground: '', darkBackground: '/brand/xmas.webp' },
})
const editedJson = JSON.parse(modelToJson(edited))
check('edit: title', editedJson.brand.title, '新标题')
check('edit: policy fixed has fixed block', editedJson.theme.fixed, { base: 'dark', skin: 'default' })
check('edit: fixed has no allowed', 'allowed' in editedJson.theme, false)
check('edit: holiday added', editedJson.holidays.length, 3)
check('edit: holiday compacted tokens', editedJson.holidays[2].tokens, { accent: '#00ff00' })
check('edit: holiday compacted assets', editedJson.holidays[2].assets, { darkBackground: '/brand/xmas.webp' })
check('edit: holiday priority', editedJson.holidays[2].priority, 150)

// --- 7. 表单输出能被后端 normalize 接受（结构合法） ---
const reNormalized = normalizeClientCustomization(editedJson, 'demo-retail')!
check('edited json normalizes', reNormalized.theme?.policy, 'fixed')
check('edited json holidays kept', reNormalized.holidays?.length, 3)
check('edited json xmas kept', reNormalized.holidays?.[2]?.annual, ['12-25'])


// ---- v1 legacy 段保留（P0 回归） ----
{
  const v1Raw = JSON.stringify({
    version: 1,
    style: {
      background: 'https://cdn.example.com/login-bg.jpg',
      leftImage: '/login/side.jpg',
      icon: '/login/icon.png',
      title: '旧版登录',
      inputPlaceholder: '账号/密码',
      opacity: 80,
      opacities: { background: 90, form: 80, input: 100, button: 100, leftImage: 70 },
      align: 'center',
    },
    features: { allowRegister: true },
  })
  const loadedV1 = parseModel(v1Raw)
  check('v1: no parse error', loadedV1.error, '')
  check('v1: legacy style kept in extras', (loadedV1.extras.style as any)?.opacities?.background, 90)
  check('v1: legacy align kept', (loadedV1.extras.style as any)?.align, 'center')
  // 模拟“只改标题后保存”
  loadedV1.model.brand.title = '新标题'
  const savedV1 = JSON.parse(modelToJson(loadedV1.model, loadedV1.extras))
  check('v1: style still present after save', !!savedV1.style, true)
  check('v1: opacities preserved', savedV1.style?.opacities?.background, 90)
  check('v1: align preserved', savedV1.style?.align, 'center')
  check('v1: background preserved', savedV1.style?.background, 'https://cdn.example.com/login-bg.jpg')
  check('v1: title updated', savedV1.brand?.title, '新标题')
  check('v1: version bumped to 2', savedV1.version, 2)
}

// ---- layout 未配置不写入 ----
{
  const noLayout = parseModel('{"version":2,"brand":{"title":"T"}}')
  check('no layout: model empty', noLayout.model.layout, '')
  check('no layout: display fallback', displayLayout(noLayout.model), 'split')
  const out = JSON.parse(modelToJson(noLayout.model, noLayout.extras))
  check('no layout: not written', 'layout' in out, false)
  // 显式配置后才写入
  noLayout.model.layout = 'centered'
  check('explicit layout written', JSON.parse(modelToJson(noLayout.model, noLayout.extras)).layout, 'centered')
}

// ---- backgroundMode / backgroundColor（T12） ----
{
  const solid = parseModel('{"version":2,"backgroundMode":"solid","backgroundColor":"#123456"}')
  check('bg: solid mode parsed', solid.model.backgroundMode, 'solid')
  check('bg: solid color parsed', solid.model.backgroundColor, '#123456')

  const invalid = parseModel('{"version":2,"backgroundMode":"video"}')
  check('bg: invalid mode falls back to empty', invalid.model.backgroundMode, '')

  const emptyOut = JSON.parse(modelToJson(emptyModel()))
  check('bg: empty model has no backgroundMode key', 'backgroundMode' in emptyOut, false)
  check('bg: empty model has no backgroundColor key', 'backgroundColor' in emptyOut, false)

  const solidOut = JSON.parse(modelToJson(solid.model))
  check('bg: solid writes mode', solidOut.backgroundMode, 'solid')
  check('bg: solid writes color', solidOut.backgroundColor, '#123456')

  const photoModel = parseModel('{"version":2,"backgroundMode":"photo","backgroundColor":"#123456"}').model
  const photoOut = JSON.parse(modelToJson(photoModel))
  check('bg: photo writes mode', photoOut.backgroundMode, 'photo')
  check('bg: photo omits color', 'backgroundColor' in photoOut, false)
}

// ---- 链接占位符替换（replaceExact 表驱动） ----
runLinkPlaceholderTests(check)

// ---- 定制化响应归一 ----
runCustomizationResponseTests(check)

console.log('\n' + pass + ' passed, ' + fail + ' failed')
if (fail) process.exit(1)
