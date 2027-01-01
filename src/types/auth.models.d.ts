// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * AM 后台认证相关类型（对应后端 UserProfileDTO 及内部 VO）
 */

export interface AmUserVO {
    id: number | string
    accountId?: number | string
    name: string
    gender?: number
    phone?: string
    email?: string
    status?: number
    platformIds?: number[]
}

export interface AmAccountVO {
    id: number | string
    account: string
    status?: number
}

export interface AmRoleVO {
    id: number | string
    code: string
    name?: string
    status?: number
}

export interface AmPermissionVO {
    id: number | string
    code: string
    name?: string
    type?: number
    status?: number
}

/**
 * 用户资料（后端 UserProfileDTO）
 * validate-credentials / register 接口返回，扁平结构：
 *   { userId, account, realName, roles: string[], token }
 * 权限码不在登录响应里，由 GET /api/v1/permission/codes 单独获取。
 */
export interface AmUserProfile {
    userId?: number | string
    account?: string
    realName?: string
    roles?: string[]
    token?: string
}

/** 登录/注册结果 */
export interface LoginResult {
    success: boolean
    message?: string
}
