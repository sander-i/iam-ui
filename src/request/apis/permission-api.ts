// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import httpRequest from '../index';

/**
 * 获取权限树
 * @param treeType 树类型
 */
export function getPermissionTree(treeType?: number) {
    return httpRequest({
        url: '/iam/api/v1/resources',
        method: 'get',
        params: { treeType }
    } as any);
}

/**
 * 分页查询权限
 * @param param 权限查询参数
 */
export function pagePermissions(param: any) {
    return httpRequest({
        url: '/iam/api/v1/resources',
        method: 'get',
        params: param,
    } as any);
}

/**
 * 创建权限
 * @param permissionForm 权限信息
 */
export function createPermission(permissionForm: any) {
    return httpRequest({
        url: '/iam/api/v1/resources',
        method: 'post',
        data: permissionForm,
    } as any);
}

/**
 * 更新权限
 * @param id 权限ID
 * @param permissionForm 权限信息
 */
export function updatePermission(id: number | string, permissionForm: any) {
    return httpRequest({
        url: `/iam/api/v1/resources/${id}`,
        method: 'put',
        data: permissionForm,
    } as any);
}

/**
 * 删除权限
 * @param id 权限ID
 */
export function deletePermission(id: number | string) {
    return httpRequest({
        url: `/iam/api/v1/resources/${id}`,
        method: 'delete',
    } as any);
}

/**
 * 刷新用户权限缓存
 * @param userId 用户ID
 */
export function refreshUserPermissions(userId: number | string) {
    return httpRequest({
        url: `/iam/api/v1/permission/refresh-user-permissions/${userId}`,
        method: 'post',
    } as any);
}
