// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { authConfig } from '@/auth/auth-config'

const {
    currentServiceName
} = authConfig();

// 模拟登录用户：任意账号密码均可登录，写入固定 mock token
export const MOCK_TOKEN = 'mock-login-token'

// mock 模式下的默认权限（必须与 router meta.permissions / v-permission 使用的权限码一致，
// 否则 mock 登录后所有受保护路由都会 403 跳 /unauthorized）
export const MOCK_PERMISSIONS = [
    // 用户 / 角色 / 菜单 / 资源 / 账号 / 平台（列表 + 按钮）
    'idm:user:list', 'idm:user:create', 'idm:user:update', 'idm:user:delete', 'idm:user:assign',
    'auth:role:list', 'auth:role:create', 'auth:role:update', 'auth:role:delete', 'auth:role:assign',
    'res:menu:list', 'res:menu:create', 'res:menu:update', 'res:menu:delete',
    'res:resource:list', 'res:resource:create', 'res:resource:update', 'res:resource:delete',
    'res:button:list', 'res:button:create', 'res:button:update', 'res:button:delete',
    'res:api:list', 'res:api:create', 'res:api:update', 'res:api:delete',
    'res:data:list', 'res:data:create', 'res:data:update', 'res:data:delete',
    'idm:account:list', 'idm:account:create', 'idm:account:update', 'idm:account:delete',
    'idm:org:list', 'idm:org:create', 'idm:org:update', 'idm:org:delete',
    'plat:platform:list', 'plat:platform:create', 'plat:platform:update', 'plat:platform:delete',
    'plat:resource:sync', 'plat:resource:sync:trigger', 'plat:resource:sync:export',
    'auth:assign:view', 'auth:assign:grant',
    // 仪表盘
    'dashboard:overview', 'dashboard:online', 'dashboard:login-trend',
    'dashboard:user-growth', 'dashboard:session-duration',
    // 审计
    'audit:login:list', 'audit:login:detail', 'audit:login:export',
    'audit:oper:list', 'audit:oper:detail', 'audit:oper:export',
    'audit:change:list', 'audit:change:detail', 'audit:change:export',
    // 平台接入页（/platform/access）及其定制化操作
    'plat:client:list',
    'plat:client:create',
    'plat:client:update',
    'plat:client:delete',
    'plat:client:customize',
    'plat:client:guide',
    'plat:client:download',
    'plat:client:secret',
]

/**
 * 本地模拟登录：写入 mock token + 权限
 * @param account 账号（mock 模式下任意账号均可）
 * @param password 密码
 */
export const mockLogin = (account, password) => {
    localStorage.setItem(currentServiceName + 'Token', MOCK_TOKEN)
    localStorage.setItem(currentServiceName + 'Permissions', MOCK_PERMISSIONS.join(','))
    console.log('[mock 登录成功]', account, 'authMode=mock，当前为本地模拟登录')
}

/**
 * 本地模拟登出：清空 mock 认证信息
 */
export const mockLogout = () => {
    localStorage.removeItem(currentServiceName + 'Token')
    localStorage.removeItem(currentServiceName + 'Permissions')
}


/**
 * mock 模式本地验证：存在 mock token 即视为已登录
 */
export const mockVerify = () => {
    return !!localStorage.getItem(currentServiceName + 'Token')
}
