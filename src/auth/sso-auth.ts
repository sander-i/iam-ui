// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

// SSO 认证实例装配：sso-web 通用包 + iam-ui 既有 axios 封装与存储约定
// 注意：本文件被 auth-router/auth-manager 引用；sso-web 目录为通用包同步副本，勿在此修改通用逻辑
import { createSsoAuth } from '@/sso-web'
import type { SsoAuth } from '@/sso-web'
import httpRequest from '@/request/index'
import type { AmUserProfile } from '@/types/auth.models'

// 注入 iam-ui 的 axios 封装：复用 transformResponse 解包、skipAuthFailure 与全局 401 处理语义
const request = {
    get: (url: string, config?: any) => httpRequest({ url, method: 'get', ...(config || {}) }),
    post: (url: string, data?: any, config?: any) => httpRequest({ url, method: 'post', data, ...(config || {}) })
}

/**
 * iam-ui 的 SSO 认证实例
 * - 存储键：iamToken / amPermissions / amUserProfile / amSessionVerified（与改造前逐字一致）
 * - /me 返回 { userId, account, name, profile }，profile 为 AM UserProfileDTO
 */
export const ssoAuth: SsoAuth<AmUserProfile> = createSsoAuth<AmUserProfile>({
    loginPath: '/iam/sso/login',
    logoutPath: '/iam/sso/logout',
    // 全局登出端点：清 AM 本地会话并返回 ssoLogoutUrl（跳转销毁 SSO 全局会话）

    logoutGlobalPath: '/iam/sso/logout/global',
    mePath: '/iam/sso/me',
    storagePrefix: 'am',
    request,
    fallbackPath: '/login',
    // /me 返回 { userId, account, name, profile }，profile 为 AM UserProfileDTO（扁平结构）
    onProfile: (raw: any) => ({
        userId: raw?.userId ?? raw?.profile?.userId,
        account: raw?.account ?? raw?.profile?.account,
        realName: raw?.name || raw?.profile?.realName || raw?.account || '',
        roles: raw?.profile?.roles,
        token: raw?.profile?.token,
    } as AmUserProfile)
})
