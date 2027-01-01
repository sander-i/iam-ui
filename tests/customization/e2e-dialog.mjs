// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { connect } from './cdp.mjs'
import fs from 'node:fs'
import path from 'node:path'

// 需先启动 iam-ui dev（mock 登录模式）：VITE_AUTH_MODE=mock pnpm dev
const AM = process.env.AM || 'http://127.0.0.1:8651'
const { send, evalJs, goto, handlers } = await connect()
let pass = 0, fail = 0
const check = (n, a, e) => {
  const A = JSON.stringify(a), E = JSON.stringify(e)
  if (A === E) { pass++; console.log('PASS', n) } else { fail++; console.log('FAIL', n, '| got', A, '| want', E) }
}

// sso-ui 示例 JSON 为跨项目依赖：默认同级 ../sso-ui，可用 SSO_UI_DIR 覆盖
const SSO_UI_DIR = path.resolve(process.cwd(), process.env.SSO_UI_DIR || '../sso-ui')
const EXAMPLE_V2 = path.join(SSO_UI_DIR, 'docs/examples/client-customization.v2.json')
if (!fs.existsSync(EXAMPLE_V2)) {
  console.error(`[e2e] 找不到 sso-ui 示例: ${EXAMPLE_V2}`)
  console.error('请把 sso-ui 仓库放在同级目录，或设置环境变量 SSO_UI_DIR 指向其根目录')
  process.exit(2)
}
const exampleV2 = JSON.parse(fs.readFileSync(EXAMPLE_V2, 'utf8'))
const calls = { validate: [], save: [] }
let validateStatus = 'ok'
let validateWarnings = []

handlers.add(async m => {
  if (m.method !== 'Fetch.requestPaused') return
  const { requestId, request } = m.params
  const url = request.url
  const reply = async (status, body) => send('Fetch.fulfillRequest', {
    requestId, responseCode: status,
    responseHeaders: [
      { name: 'content-type', value: 'application/json' },
      { name: 'access-control-allow-origin', value: '*' },
      { name: 'access-control-allow-headers', value: '*' },
      { name: 'access-control-allow-methods', value: '*' },
    ],
    body: Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)).toString('base64'),
  })

  // GET customization：AM 返回归一化后的 v2 字符串（openCustomization 会先拉这个）
  if (url.match(/\/customization$/) && request.method === 'GET') {
    await reply(200, { success: true, code: '0', data: JSON.stringify(exampleV2) })
    return
  }
  if (url.includes('/customization/validate')) {
    calls.validate.push(request.postData ?? '')
    if (validateStatus === 'fail') {
      await reply(200, { success: false, code: '1', msg: '定制化配置必须是 JSON 对象' })
    } else {
      await reply(200, { success: true, code: '0', data: { valid: true, warnings: validateWarnings, customization: null } })
    }
    return
  }
  if (url.includes('/customization') && request.method === 'PUT') {
    calls.save.push(request.postData ?? '')
    await reply(200, { success: true, code: '0', data: { saved: true } })
    return
  }
  if (url.includes('/platform/clients?') && request.method === 'GET') {
    await reply(200, { success: true, code: '0', data: { list: [{
      clientId: 'demo-retail', name: '零售端', clientType: 'web-bff', platformId: 1, status: 1,
      loginCustomization: JSON.stringify(exampleV2),
    }], total: 1 } })
    return
  }
  if (url.includes('/permission/codes')) {
    await reply(200, { success: true, code: '0', data: ['plat:client:list','plat:client:update','plat:client:create','plat:client:customize','plat:client:guide','plat:client:download','plat:client:secret','plat:client:delete'] })
    return
  }
  if (url.includes('/platform/accessible')) {
    await reply(200, { success: true, code: '0', data: [{ id: 1, name: '控制台', console: true }] })
    return
  }
  if (url.includes('/api/v1/auth/admin')) {
    await reply(200, { success: true, code: '0', data: true })
    return
  }
  if (url.includes('/api/v1/platforms')) {
    await reply(200, { success: true, code: '0', data: [{ id: 1, name: '控制台' }] })
    return
  }
  await send('Fetch.continueRequest', { requestId })
})
await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] })
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })

// 先到 login 页写入 mock 会话（token + 权限 + 会话已验证标记）
await goto(AM + '/login', { settle: 1200 })
const mockLogin = await evalJs(`(async () => {
  const inputs = [...document.querySelectorAll('input')]
  const btn = [...document.querySelectorAll('button')].find(b => /登录|Login|Sign/i.test(b.textContent.trim())) || document.querySelector('.el-button--primary')
  if (inputs.length < 2 || !btn) return { error: 'no login form', inputs: inputs.length }
  const setter = (el, v) => {
    const proto = Object.getPrototypeOf(el)
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }
  setter(inputs[0], 'admin')
  setter(inputs[1], 'admin')
  btn.click()
  await new Promise(r => setTimeout(r, 1800))
  sessionStorage.setItem('amSessionVerified', 'true')
  return { url: location.href, token: !!localStorage.getItem('iamToken'), perms: localStorage.getItem('amPermissions') }
})()`)
console.log('login', JSON.stringify(mockLogin))

await goto(AM + '/platform/access', { settle: 2500 })
const pageState = await evalJs(`(() => ({
  url: location.href,
  hasTable: !!document.querySelector('.el-table'),
  rows: document.querySelectorAll('.el-table__row').length,
}))()`)
console.log('page', JSON.stringify(pageState))
if (!pageState.hasTable) { console.log('SKIP: 未进入接入页'); process.exit(2) }

const opened = await evalJs(`(async () => {
  const editBtn = [...document.querySelectorAll('.el-table__row button')].find(b => b.textContent.trim() === '编辑')
  if (!editBtn) return { error: 'no edit button' }
  editBtn.click()
  await new Promise(r => setTimeout(r, 800))
  const custBtn = [...document.querySelectorAll('.el-dialog button')].find(b => b.textContent.includes('定制化配置'))
  if (!custBtn) return { error: 'no customization button' }
  custBtn.click()
  await new Promise(r => setTimeout(r, 1200))
  const dlg = [...document.querySelectorAll('.el-dialog')].find(d => d.textContent.includes('登录页定制化'))
  return {
    opened: !!dlg,
    tabs: dlg ? [...dlg.querySelectorAll('.el-tabs__item')].map(t => t.textContent.trim()) : [],
    hasPreviewFrame: !!(dlg && dlg.querySelector('iframe')),
    previewSrc: dlg?.querySelector('iframe')?.getAttribute('src') ?? '',
    brandTitle: dlg ? [...dlg.querySelectorAll('input')].map(i => i.value).find(v => v === 'Acme 零售工作台') ?? '' : '',
    holidaysText: dlg ? dlg.textContent.includes('自定义节日（2）') : false,
  }
})()`)
console.log('open', JSON.stringify(opened))
check('定制化对话框打开', opened.opened, true)
check('含 6 个页签', opened.tabs?.length, 6)
check('预览 iframe 存在', opened.hasPreviewFrame, true)
check('预览 URL 带 client_id', (opened.previewSrc || '').includes('client_id=demo-retail'), true)
check('品牌标题回填', opened.brandTitle, 'Acme 零售工作台')

console.log('\n' + pass + ' passed, ' + fail + ' failed')
process.exit(fail ? 1 : 0)
