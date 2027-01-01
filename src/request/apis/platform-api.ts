// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import httpRequest from '../index';

/**
 * 创建平台
 * @param platformForm 平台信息
 */
export function createPlatform(platformForm: any) {
    return httpRequest({
        url: '/iam/api/v1/platforms',
        method: 'post',
        data: platformForm,
    } as any);
}

/**
 * 更新平台
 * @param id 平台ID
 * @param platformForm 平台信息
 */
export function updatePlatform(id: number | string, platformForm: any) {
    return httpRequest({
        url: `/iam/api/v1/platforms/${id}`,
        method: 'put',
        data: platformForm,
    } as any);
}

/**
 * 删除平台
 * @param id 平台ID
 */
export function deletePlatform(id: number | string) {
    return httpRequest({
        url: `/iam/api/v1/platforms/${id}`,
        method: 'delete',
    } as any);
}

/**
 * 分页查询平台
 * @param param 平台查询参数
 */
export function pagePlatforms(param: any) {
    return httpRequest({
        url: '/iam/api/v1/platforms',
        method: 'get',
        params: param,
    } as any);
}

/**
 * 获取平台详情
 * @param id 平台ID
 */
export function getPlatformDetail(id: number | string) {
    return httpRequest({
        url: `/iam/api/v1/platforms/${id}`,
        method: 'get',
    } as any);
}
