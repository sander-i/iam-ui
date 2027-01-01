// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * 权限 VO
 */
export interface PermissionVO {
    id?: number;
    name?: string;
    code?: string;
    type?: number;
    applyScope?: number;
    menuId?: number;
    status?: number;
}

/**
 * 权限 DTO
 */
export interface PermissionDTO {
    id?: number;
    type: number;
    applyScope?: number;
    name: string;
    code: string;
    menuId?: number;
    apiMethod?: string;
    apiPath?: string;
    status?: number;
}

/**
 * 权限查询 DTO
 */
export interface PermissionQueryDTO {
    pageIndex?: number;
    pageSize?: number;
    name?: string;
    code?: string;
}
