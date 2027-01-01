// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * mock 模式的本地数据源。
 *
 * `VITE_AUTH_MODE=mock` 时，请求拦截器把它们挂成 axios adapter，不发真实网络请求，
 * 这样在没有后端的情况下也能看到完整菜单、平台、列表数据并操作页面。
 * 只在 mock 模式生效；am / sso 模式完全不受影响。
 *
 * 约定：返回值是「响应体」，会被 JSON.stringify 后交给既有 transformResponse 解析，
 * 因此业务 code / 分页结构必须与真实后端一致（{ code, data: { list, total } }）。
 */
import { MOCK_PERMISSIONS } from './authMock'

const now = '2026-11-12 10:00:00'

/** 平台列表：控制台平台 + 一个示例业务平台 */
const platforms = [
  {
    id: 1,
    code: 'IAM_CONSOLE',
    name: '统一身份控制台',
    type: 1,
    console: true,
    status: 1,
    syncMode: 1,
    remark: '控制台自身平台（mock 数据）',
    createTime: now,
    updateTime: now,
  },
  {
    id: 2,
    code: 'demo_shop',
    name: '示例业务平台',
    type: 2,
    console: false,
    status: 1,
    syncMode: 1,
    remark: '用于演示平台维度授权的示例平台（mock 数据）',
    createTime: now,
    updateTime: now,
  },
]

const users = [
  { id: 1001, realName: '张三', userNo: 'U1001', account: 'zhangsan', mobile: '13800000001', orgId: 1, status: 1, createTime: now },
  { id: 1002, realName: '李四', userNo: 'U1002', account: 'lisi', mobile: '13800000002', orgId: 1, status: 1, createTime: now },
  { id: 1003, realName: '王五', userNo: 'U1003', account: 'wangwu', mobile: '13800000003', orgId: 2, status: 0, createTime: now },
]

const roles = [
  { id: 2001, code: 'iam_admin', name: '平台管理员', status: 1, memo: 'mock 数据', createTime: now },
  { id: 2002, code: 'iam_auditor', name: '审计员', status: 1, memo: 'mock 数据', createTime: now },
]

const accounts = [
  { id: 3001, account: 'zhangsan', userId: 1001, status: 1, createTime: now },
  { id: 3002, account: 'lisi', userId: 1002, status: 1, createTime: now },
]

/** 资源（菜单/按钮/API/数据权限共用一张表，type 区分） */
const resources = [
  { id: 4001, name: '用户管理', code: 'idm:user:list', type: 1, path: '/system/user', status: 1, createTime: now },
  { id: 4002, name: '角色管理', code: 'auth:role:list', type: 1, path: '/system/role', status: 1, createTime: now },
  { id: 4003, name: '用户新增', code: 'idm:user:create', type: 3, apiMethod: 'POST', apiPath: '/iam/api/v1/users', status: 1, createTime: now },
  { id: 4004, name: '用户查询接口', code: 'idm:user:query', type: 4, apiMethod: 'GET', apiPath: '/iam/api/v1/users', status: 1, createTime: now },
  { id: 4005, name: '全部数据', code: 'idm:user:all', type: 5, status: 1, createTime: now },
]

const orgs = [
  {
    id: 1,
    name: '示例集团',
    sort: 1,
    children: [
      { id: 2, name: '研发中心', sort: 1, children: [] },
      { id: 3, name: '运营中心', sort: 2, children: [] },
    ],
  },
]

const menuTree = [
  {
    id: 1,
    name: '运营 Dashboard',
    path: '/dashboard',
    type: 1,
    children: [
      { id: 11, name: '运营概览', path: '/dashboard/overview', type: 2 },
      { id: 12, name: '在线用户', path: '/dashboard/online', type: 2 },
      { id: 13, name: '登录趋势', path: '/dashboard/login-trend', type: 2 },
      { id: 14, name: '用户增长', path: '/dashboard/user-growth', type: 2 },
      { id: 15, name: '会话时长', path: '/dashboard/session-duration', type: 2 },
    ],
  },
  {
    id: 2,
    name: '系统管理',
    path: '/system',
    type: 1,
    children: [
      { id: 21, name: '用户管理', path: '/system/user', type: 2 },
      { id: 22, name: '角色管理', path: '/system/role', type: 2 },
      { id: 23, name: '菜单管理', path: '/system/menu', type: 2 },
      { id: 24, name: '按钮权限', path: '/system/button', type: 2 },
      { id: 25, name: 'API 权限', path: '/system/api', type: 2 },
      { id: 26, name: '数据权限', path: '/system/data', type: 2 },
      { id: 27, name: '资源权限', path: '/system/permission', type: 2 },
      { id: 28, name: '账号管理', path: '/system/account', type: 2 },
      { id: 29, name: '平台管理', path: '/system/platform', type: 2 },
      { id: 210, name: '平台资源同步', path: '/system/platform-resource', type: 2 },
      { id: 211, name: '组织管理', path: '/system/org', type: 2 },
      { id: 212, name: '授权管理', path: '/system/authorize', type: 2 },
    ],
  },
  { id: 3, name: '平台接入', path: '/platform/access', type: 2 },
  {
    id: 4,
    name: '审计日志',
    path: '/audit',
    type: 1,
    children: [
      { id: 41, name: '登录日志', path: '/audit/login', type: 2 },
      { id: 42, name: '操作日志', path: '/audit/oper', type: 2 },
      { id: 43, name: '变更日志', path: '/audit/change', type: 2 },
    ],
  },
  { id: 5, name: '用户角色关联', path: '/userRelRole', type: 2 },
  { id: 6, name: '角色用户关联', path: '/roleRelUser', type: 2 },
]

const days = ['11-06', '11-07', '11-08', '11-09', '11-10', '11-11', '11-12']

const loginTrend = days.map((date, i) => ({ date, loginCount: 120 + i * 17, loginFailCount: 6 + i }))
const userGrowth = days.map((date, i) => ({ date, activeUsers: 320 + i * 11, newUsers: 12 + i }))
const onlineRows = users.map((u, i) => ({
  userId: u.id,
  realName: u.realName,
  account: u.account,
  ip: `203.0.113.${20 + i}`,
  device: 'Chrome / Windows',
  loginTime: now,
}))
const sessionDuration = days.map((date, i) => ({ date, avgSeconds: 900 + i * 45, maxSeconds: 3600 + i * 30 }))

const overview = {
  activeUsers: 486,
  newUsers: 23,
  loginCount: 1523,
  loginFailCount: 41,
  onlineUsers: 87,
  onlinePeak: 132,
  avgSessionSeconds: 1043,
}

const loginLogs = users.map((u, i) => ({
  id: 5001 + i,
  userId: u.id,
  loginType: 'password',
  result: 1,
  failReason: '',
  ip: `203.0.113.${20 + i}`,
  device: 'Chrome / Windows',
  loginTime: now,
}))

const operLogs = [
  { id: 6001, userId: 1001, module: '用户管理', action: '新增用户', method: 'POST', path: '/iam/api/v1/users', result: 1, costMs: 42, ip: '203.0.113.20', operTime: now },
  { id: 6002, userId: 1002, module: '平台管理', action: '同步资源', method: 'POST', path: '/iam/api/v1/platform/resource/sync', result: 1, costMs: 118, ip: '203.0.113.21', operTime: now },
]

const changeLogs = [
  { id: 7001, operatorId: 1001, targetType: 'user', targetId: 1002, changeType: 'update', beforeJson: '{"status":0}', afterJson: '{"status":1}', createTime: now },
]

const clients = [
  { id: 8001, clientId: 'demo-client', name: '示例接入应用', platformCode: 'demo_shop', status: 1, createTime: now },
]

const page = (list: any[]) => ({ code: 0, data: { list, total: list.length } })

/** 路径必须以这些结尾且返回数组的 GET 端点 */
const ARRAY_GET = [
  /\/api\/v1\/platform\/accessible$/,
  /\/api\/v1\/permission\/codes$/,
  /\/api\/v1\/dashboard\/(overview|online|login-trend|user-growth|session-duration)$/,
  /\/api\/v1\/roles\/[^/]+\/(orgs|resources|users)$/,
  /\/api\/v1\/users\/[^/]+\/(roles|platforms|permissions)$/,
]

/**
 * 命中则返回 mock 响应体；未命中返回 null（交回真实网络）。
 */
export function mockResponseData(config: any): any | null {
  const method = String(config?.method || 'get').toLowerCase()
  const url = String(config?.url || '')
  const path = url.split('?')[0]

  if (method === 'get') {
    if (/\/api\/v1\/auth\/admin$/.test(path)) return { code: 0, data: true }
    if (/\/api\/v1\/platform\/accessible$/.test(path)) return platforms
    if (/\/api\/v1\/permission\/codes$/.test(path)) return MOCK_PERMISSIONS
    // 菜单树按后端响应体返回 { data: [...] }：l-aside 读的是 res.data
    if (/\/api\/v1\/menu\/tree$/.test(path)) return { code: 0, data: menuTree }
    if (/\/api\/v1\/dashboard\/overview$/.test(path)) return overview
    if (/\/api\/v1\/dashboard\/login-trend$/.test(path)) return loginTrend
    if (/\/api\/v1\/dashboard\/user-growth$/.test(path)) return userGrowth
    if (/\/api\/v1\/dashboard\/online$/.test(path)) return onlineRows
    if (/\/api\/v1\/dashboard\/session-duration$/.test(path)) return sessionDuration

    if (/\/api\/v1\/platforms$/.test(path)) return page(platforms)
    if (/\/api\/v1\/platforms\/[^/]+$/.test(path)) return { code: 0, data: platforms[0] }
    if (/\/api\/v1\/platform\/clients$/.test(path)) return page(clients)
    if (/\/api\/v1\/users\/global$/.test(path)) return page(users)
    if (/\/api\/v1\/users$/.test(path)) return page(users)
    if (/\/api\/v1\/users\/[^/]+$/.test(path)) return { code: 0, data: users[0] }
    if (/\/api\/v1\/roles$/.test(path)) return page(roles)
    if (/\/api\/v1\/roles\/[^/]+$/.test(path)) return { code: 0, data: roles[0] }
    if (/\/api\/v1\/accounts$/.test(path)) return page(accounts)
    if (/\/api\/v1\/resources$/.test(path)) return page(resources)
    if (/\/api\/v1\/resources\/[^/]+$/.test(path)) return { code: 0, data: resources[0] }
    if (/\/api\/v1\/orgs$/.test(path)) return { code: 0, data: orgs }
    if (/\/api\/v1\/userRole\/(userRelRole|roleRelUser)$/.test(path)) return page([])
    if (/\/api\/v1\/audit\/login/.test(path)) return page(loginLogs)
    if (/\/api\/v1\/audit\/oper/.test(path)) return page(operLogs)
    if (/\/api\/v1\/audit\/change/.test(path)) return page(changeLogs)
    if (/\/api\/v1\/platform\/clients\/[^/]+\/customization$/.test(path)) return { code: 0, data: null }
    if (/\/api\/v1\/platform\/clients\/[^/]+\/guide$/.test(path)) return { code: 0, data: { guide: 'mock 接入指引' } }

    if (ARRAY_GET.some(re => re.test(path))) return []
    // 其余 GET 一律返回空分页，页面不会因为结构不符而崩
    return { code: 0, data: { list: [], total: 0 } }
  }

  if (method === 'post' && /\/api\/v1\/auth\/check-login$/.test(path)) return { code: 0, data: true }

  // 写操作：mock 模式统一返回成功（不落库，刷新后回到初始数据）
  if (method === 'post' || method === 'put' || method === 'delete') return { code: 0, data: true }

  return null
}

/**
 * axios adapter：把 mock 响应体编码成字符串，交给既有 transformResponse（JSONbig）解析。
 */
export function mockAdapter(config: any) {
  const body = mockResponseData(config)
  return Promise.resolve({
    data: JSON.stringify(body ?? { code: 0, data: null }),
    status: 200,
    statusText: 'OK',
    headers: { 'content-type': 'application/json', 'x-mock': '1' } as any,
    config,
  })
}
