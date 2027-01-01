// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import httpRequest from '../index';
import { getCurrentUserPermissions } from './user-api';

/**
 * 认证/上下文接口。后端实际端点：
 *   POST /api/v1/auth/validate-credentials / register / sso/callback
 *   GET  /api/v1/auth/admin / userName / check-login
 *   GET  /api/v1/platform/accessible | /api/v1/menu/tree | /api/v1/permission/codes
 */
export function validateToken() {
    return httpRequest({
        url: '/iam/api/v1/auth/check-login',
        method: 'get',
    } as any);
}

export function getUserPlatforms() {
    return httpRequest({
        url: '/iam/api/v1/platform/accessible',
        method: 'get',
    } as any);
}

// 菜单按「当前平台」（X-Platform-Id 请求头）返回，无需平台 ID 入参
export function getPlatformMenus(_platformId?: number) {
    return httpRequest({
        url: '/iam/api/v1/menu/tree',
        method: 'get',
    } as any);
}

// 权限码按「当前平台」返回（X-Platform-Id 请求头），无需平台 ID 入参。
// 端点实现统一放在 user-api.ts 的 getCurrentUserPermissions，这里保留旧函数名透传，
// 避免同一端点被重复封装；platformId 仅为兼容既有调用方（AuthService）保留。
export function getPlatformPermissions(_platformId?: number) {
    return getCurrentUserPermissions()
}

export function getUserRoutes() {
    return httpRequest({
        url: '/iam/api/v1/menu/tree',
        method: 'get',
    } as any);
}

// getCurrentUserPermissions 统一由 user-api.ts 提供，避免 barrel 中 export * 重名（TS2308）。
