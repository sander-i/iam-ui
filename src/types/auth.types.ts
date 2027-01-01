// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { RoleVO } from './role.types';
import type { AccountVO } from './user.types';

/**
 * 用户资料 DTO
 */
export interface UserProfileDTO {
    id?: number;
    name?: string;
    email?: string;
    phone?: string;
    roles?: RoleVO[];
    account?: AccountVO;
    permissions?: string[];
}

/**
 * API 响应 - 用户资料
 */
export interface ApiResponseUserProfile {
    code: number;
    message: string;
    data?: UserProfileDTO;
}

/**
 * API 响应 - 菜单列表
 */
export interface ApiResponseMenuList {
    code: number;
    message: string;
    data?: any[];
}

/**
 * API 响应 - 权限列表
 */
export interface ApiResponsePermissionList {
    code: number;
    message: string;
    data?: string[];
}

/**
 * API 响应 - 平台列表
 */
export interface ApiResponsePlatformList {
    code: number;
    message: string;
    data?: number[];
}
