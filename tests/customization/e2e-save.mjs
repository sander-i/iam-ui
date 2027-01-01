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
let validateMode = 'ok'          // ok | structural | warnings
let warnings = []

handlers.add(async m => {
  if (m.method !== 'Fetch.requestPaused') return
  const { requestId, request } = m.params
  const url = request.url
  const reply = async (status, body) => send('Fetch.fulfillRequest', {
    requestId, responseCode: status,
    responseHeaders: [{ name: 'content-type', value: 'application/json' }, { name: 'access-control-allow-origin', value: '*' }],
    body: Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)).toString('base64'),
  })

  // GET customization：AM 返回归一化后的 v2 字符串（openCustomization 会先拉这个）
  if (url.match(/\/customization$/) && request.method === 'GET') {
    await reply(200, { success: true, code: '0', data: JSON.stringify(exampleV2) })
    return
  }
  if (url.includes('/customization/validate')) {
    calls.validate.push(request.postData ?? '')
    if (validateMode === 'structural') {
      await reply(200, { success: false, code: '1', msg: '定制化配置必须是 JSON 对象' })
    } else {
      await reply(200, { success: true, code: '0', data: { valid: true, warnings: warnings, customization: null } })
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
  if (url.includes('/platform/accessible')) {
    await reply(200, { success: true, code: '0', data: [{ id: 1, name: '控制台', console: true }] })
    return
  }
  if (url.includes('/auth/admin')) {
    await reply(200, { success: true, code: '0', data: true })
    return
  }
  await send('Fetch.continueRequest', { requestId })
})
await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] })
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })

await goto(AM + '/login', { settle: 1000 })
await evalJs(`(() => { localStorage.setItem('iamToken','mock-login-token'); localStorage.setItem('amPermissions','plat:client:list,plat:client:update,plat:client:customize,platform:query'); sessionStorage.setItem('amSessionVerified','true') })()`)
await goto(AM + '/platform/access', { settle: 2500 })

// 打开定制化对话框
const opened = await evalJs(`(async () => {
  const editBtn = [...document.querySelectorAll('.el-table__row button')].find(b => b.textContent.trim() === '编辑')
  editBtn.click()
  await new Promise(r => setTimeout(r, 800))
  const custBtn = [...document.querySelectorAll('.el-dialog button')].find(b => b.textContent.includes('定制化配置'))
  custBtn.click()
  await new Promise(r => setTimeout(r, 1200))
  return !![...document.querySelectorAll('.el-dialog')].find(d => d.textContent.includes('登录页定制化'))
})()`)
check('对话框打开', opened, true)

const dlgButtons = await evalJs(`(() => {
  const dlg = [...document.querySelectorAll('.el-dialog')].find(d => d.textContent.includes('登录页定制化'))
  return [...dlg.querySelectorAll('.el-dialog__footer button')].map(b => b.textContent.trim())
})()`)
console.log('footer buttons', JSON.stringify(dlgButtons))

async function clickFooter(text) {
  return evalJs(`(async () => {
    const dlg = [...document.querySelectorAll('.el-dialog')].find(d => d.textContent.includes('登录页定制化'))
    const btn = [...dlg.querySelectorAll('.el-dialog__footer button')].find(b => b.textContent.trim() === ${JSON.stringify(text)})
    if (!btn) return { error: 'no button' }
    btn.click()
    await new Promise(r => setTimeout(r, 1200))
    const msg = [...document.querySelectorAll('.el-message')].map(m => m.textContent.trim())
    const box = document.querySelector('.el-message-box')
    return { msg, box: box ? box.innerText.split(String.fromCharCode(10)).filter(Boolean) : [] }
  })()`)
}

// --- 1. 仅校验：合法配置 ---
validateMode = 'ok'
warnings = []
let r = await clickFooter('仅校验')
check('合法配置校验请求发出', calls.validate.length >= 1, true)
check('合法配置校验无警告提示', r.msg.some(t => t.includes('校验通过')), true)

// --- 2. 校验带警告 ---
validateMode = 'warnings'
warnings = ['布局 layout 不支持：diagonal，已丢弃', '自定义节日 bad 无合法日期，已丢弃']
r = await clickFooter('仅校验')
check('警告弹窗出现', r.box.length > 0, true)
check('警告内容透传', r.box.join(' ').includes('layout'), true)
await evalJs(`(() => { const b = [...document.querySelectorAll('.el-message-box__btns button')].pop(); if (b) b.click() })()`)
await new Promise(r => setTimeout(r, 400))

// --- 3. 脏配置（结构非法）被拦 ---
validateMode = 'structural'
r = await clickFooter('保存')
check('结构非法时未落库', calls.save.length, 0)
check('结构非法显示错误', r.msg.some(t => t.includes('未通过校验') || t.includes('JSON 对象')), true)

// --- 4. 合法保存 ---
validateMode = 'ok'
r = await clickFooter('保存')
check('保存前调用了校验', calls.validate.length >= 3, true)
check('保存发出', calls.save.length, 1)

const savedJson = calls.save.length ? JSON.parse(calls.save[0]) : null
check('保存体是 v2 契约', savedJson?.version, 2)
check('保存体含 holidays', Array.isArray(savedJson?.holidays), true)
check('保存体 holidays 保留 2 条', savedJson?.holidays?.length, 2)
check('保存体 theme.policy', savedJson?.theme?.policy, 'selectable')
check('保存体 autoSwitch.dayStart', savedJson?.theme?.autoSwitch?.dayStart, '06:00')

console.log('\n' + pass + ' passed, ' + fail + ' failed')
console.log('calls', JSON.stringify({ validate: calls.validate.length, save: calls.save.length }))
process.exit(fail ? 1 : 0)
