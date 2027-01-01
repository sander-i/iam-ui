// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * 平台 VO
 */
export interface PlatformVO {
    id?: number;
    code?: string;
    name?: string;
    type?: number;
    appId?: string;
    appSecret?: string;
    status?: number;
}

/**
 * 平台 DTO
 */
export interface PlatformDTO {
    id?: number;
    code: string;
    name: string;
    type: number;
    status?: number;
    memo?: string;
}

/**
 * 平台查询 DTO
 */
export interface PlatformQueryDTO {
    pageIndex?: number;
    pageSize?: number;
    name?: string;
    code?: string;
}
