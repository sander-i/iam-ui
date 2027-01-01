// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import httpRequest from '../index';

/**
 * 分页查询用户
 * @param param 用户查询参数
 */
export function pageUsers(param: any) {
    // 注意：POST 同路径 = 新增用户（UserController.create）；列表必须用 GET，否则会把查询参数当实体写库
    return httpRequest({
        url: '/iam/api/v1/users',
        method: 'get',
        params: param,
    } as any);
}

/**
 * 创建用户
 * @param userForm 用户信息
 */
export function createUser(userForm: any) {
    return httpRequest({
        url: '/iam/api/v1/users',
        method: 'post',
        data: userForm,
    } as any);
}

/**
 * 更新用户
 * @param id 用户ID
 * @param userForm 用户信息
 */
export function updateUser(id: number | string, userForm: any) {
    return httpRequest({
        url: `/iam/api/v1/users/${id}`,
        method: 'put',
        data: userForm,
    } as any);
}

/**
 * 删除用户
 * @param id 用户ID
 */
export function deleteUser(id: number | string) {
    return httpRequest({
        url: `/iam/api/v1/users/${id}`,
        method: 'delete',
    } as any);
}

/**
 * 批量删除用户
 * @param userIds 用户ID列表
 */
export function batchDeleteUsers(userIds: (number | string)[]) {
    // 后端无批量删除端点，逐条调用 DELETE /api/v1/users/{id}
    return Promise.all(userIds.map(id => deleteUser(id)));
}

/**
 * 获取用户资料
 * @param id 用户ID
 * @param include 包含信息（roles,account,community,permissions）
 * @param includeInherited 是否包含继承权限
 */
export function getUserProfile(id: number | string, include?: string, includeInherited: boolean = true) {
    return httpRequest({
        url: `/iam/api/v1/users/${id}`,
        method: 'get',
        params: { include, includeInherited }
    } as any);
}

/**
 * 更新用户状态
 * @param id 用户ID
 * @param status 状态（1启用 0禁用）
 */
export function updateUserStatus(id: number | string, status: number) {
    return httpRequest({
        url: `/iam/api/v1/accounts/${id}/status`,
        method: 'put', // 后端 AccountController: @PutMapping("/{id}/status")
        data: { status }
    } as any);
}

/**
 * 获取用户角色列表
 * @param userId 用户ID
 */
export function getUserRoles(userId: number | string) {
    return httpRequest({
        url: `/iam/api/v1/users/${userId}/roles`,
        method: 'get',
    } as any);
}

/**
 * 为用户分配角色
 * @param userId 用户ID
 * @param roleIds 角色ID列表
 */
export function assignUserRoles(userId: number | string, roleIds: (number | string)[]) {
    return httpRequest({
        url: `/iam/api/v1/users/${userId}/roles`,
        method: 'post',
        data: roleIds, // 后端 @RequestBody List<Long> （UserController.assignRoles）
    } as any);
}

/**
 * 获取用户权限列表
 * @param userId 用户ID
 * @param includeInherited 是否包含继承权限
 */
export function getUserPermissions(userId: number | string, includeInherited: boolean = true) {
    return httpRequest({
        url: `/iam/api/v1/users/${userId}/permissions`,
        method: 'get',
        params: { includeInherited }
    } as any);
}

/**
 * 获取当前用户权限
 */
export function getCurrentUserPermissions() {
    return httpRequest({
        url: '/iam/api/v1/permission/codes',
        method: 'get',
    } as any);
}
