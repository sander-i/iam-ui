// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import {
    validateToken,
    getUserPlatforms,
    getPlatformMenus,
    getPlatformPermissions,
    getUserRoutes,
} from '@/request/apis/auth-api';
import { getCurrentUserPermissions } from '@/request/apis/user-api';

export const AuthService = {
    /**
     * 验证 Token 并获取用户资料
     * SSO 登录后调用此接口验证 Token 有效性并获取用户信息
     */
    async validateToken() {
        return validateToken()
    },

    /**
     * 获取用户已授权平台列表
     */
    async getUserPlatforms() {
        return getUserPlatforms()
    },

    /**
     * 获取用户在指定平台的菜单
     * @param platformId 平台ID
     */
    async getPlatformMenus(platformId: number) {
        return getPlatformMenus(platformId)
    },

    /**
     * 获取用户在指定平台的权限
     * @param platformId 平台ID
     */
    async getPlatformPermissions(platformId: number) {
        return getPlatformPermissions(platformId)
    },

    /**
     * 获取用户路由
     */
    async getUserRoutes() {
        return getUserRoutes()
    },

    /**
     * 获取当前用户权限
     */
    async getCurrentUserPermissions() {
        return getCurrentUserPermissions()
    },
};