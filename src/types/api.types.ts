// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * 通用 API 响应
 */
export interface ApiResponse<T = any> {
    code: number;
    message: string;
    data?: T;
}

/**
 * 分页响应数据
 */
export interface PageData<T> {
    total: number;
    list: T[];
    pageIndex: number;
    pageSize: number;
}

/**
 * 分页 API 响应
 */
export interface ApiPageResponse<T> extends ApiResponse<PageData<T>> {
}
