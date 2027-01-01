// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { PermissionVO } from './permission.types';
import type { UserVO } from './user.types';

/**
 * 角色 VO
 */
export interface RoleVO {
    id?: number;
    code?: string;
    name?: string;
    status?: number;
}

/**
 * 角色详情 VO
 */
export interface RoleDetailVO extends RoleVO {
    permissions?: PermissionVO[];
    users?: UserVO[];
}

/**
 * 角色 DTO
 */
export interface RoleDTO {
    id?: number;
    code: string;
    name: string;
    dataScope?: number;
    memo?: string;
    status?: number;
}

/**
 * 角色查询 DTO
 */
export interface RoleQueryDTO {
    pageIndex?: number;
    pageSize?: number;
    name?: string;
    code?: string;
}
