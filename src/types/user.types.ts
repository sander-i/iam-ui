// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * 用户 VO
 */
export interface UserVO {
    id?: number;
    name?: string;
    email?: string;
    phone?: string;
    status?: number;
}

/**
 * 账号 VO
 */
export interface AccountVO {
    id?: number;
    account?: string;
}

/**
 * 用户查询 DTO
 */
export interface UserQueryDTO {
    pageIndex?: number;
    pageSize?: number;
    name?: string;
    status?: number;
}

/**
 * 用户角色关系 DTO
 */
export interface UserRoleRelationDTO {
    pageIndex?: number;
    pageSize?: number;
}
