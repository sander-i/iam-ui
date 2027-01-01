// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import httpRequest from '../index';

/**
 * 分页查询角色
 * @param param 角色查询参数
 */
export function pageRoles(param: any) {
    // 注意：POST 同路径 = 新增角色（RoleController.create）；列表必须用 GET
    return httpRequest({
        url: '/iam/api/v1/roles',
        method: 'get',
        params: param,
    } as any);
}

/**
 * 创建角色
 * @param roleForm 角色信息
 */
export function createRole(roleForm: any) {
    return httpRequest({
        url: '/iam/api/v1/roles',
        method: 'post',
        data: roleForm,
    } as any);
}

/**
 * 更新角色
 * @param id 角色ID
 * @param roleForm 角色信息
 */
export function updateRole(id: number | string, roleForm: any) {
    return httpRequest({
        url: `/iam/api/v1/roles/${id}`,
        method: 'put',
        data: roleForm,
    } as any);
}

/**
 * 删除角色
 * @param id 角色ID
 */
export function deleteRole(id: number | string) {
    return httpRequest({
        url: `/iam/api/v1/roles/${id}`,
        method: 'delete',
    } as any);
}

/**
 * 批量删除角色
 * @param roleIds 角色ID列表
 */
export function batchDeleteRoles(roleIds: (number | string)[]) {
    // 后端无批量删除端点，逐条调用 DELETE /api/v1/roles/{id}
    return Promise.all(roleIds.map(id => deleteRole(id)));
}

/**
 * 获取角色详情
 * @param id 角色ID
 */
export function getRoleDetail(id: number | string) {
    return httpRequest({
        url: `/iam/api/v1/roles/${id}`,
        method: 'get',
    } as any);
}

/**
 * 获取角色权限列表
 * @param roleId 角色ID
 */
export function getRolePermissions(roleId: number | string) {
    return httpRequest({
        url: `/iam/api/v1/roles/${roleId}/resources`,
        method: 'get',
    } as any);
}

/**
 * 为角色分配权限
 * @param roleId 角色ID
 * @param permissionIds 权限ID列表
 */
export function assignRolePermissions(roleId: number | string, permissionIds: (number | string)[]) {
    return httpRequest({
        url: `/iam/api/v1/roles/${roleId}/resources`,
        method: 'post',
        data: permissionIds, // 后端 @RequestBody List<Long> （RoleController.assignResources）
    } as any);
}

/**
 * 解绑角色权限
 * @param roleId 角色ID
 * @param permissionIds 权限ID列表
 */
export function unbindRolePermissions(roleId: number | string, permissionIds: (number | string)[]) {
    return httpRequest({
        url: `/iam/api/v1/roles/${roleId}/resources`,
        method: 'delete',
        data: permissionIds,
    } as any);
}

/**
 * 为角色分配用户
 * @param roleId 角色ID
 * @param userIds 用户ID列表
 */
export function assignRoleUsers(roleId: number | string, userIds: (number | string)[]) {
    return httpRequest({
        url: `/iam/api/v1/roles/${roleId}/users/batch`,
        method: 'post',
        data: userIds,
    } as any);
}

/**
 * 获取角色用户列表
 * @param roleId 角色ID
 */
export function getRoleUsers(roleId: number | string) {
    return httpRequest({
        url: `/iam/api/v1/roles/${roleId}/users`,
        method: 'get',
    } as any);
}

/**
 * 分页查询角色用户
 * @param roleId 角色ID
 * @param param 查询参数
 */
export function queryRoleUsersPage(roleId: number | string, param: any) {
    return httpRequest({
        url: `/iam/api/v1/roles/${roleId}/users`,
        method: 'get',
        params: param,
    } as any);
}


/** 角色-自定义组织数据范围：已选组织 id 集合 */
export function getRoleOrgs(roleId: number | string) {
    return httpRequest({ url: `/iam/api/v1/roles/${roleId}/orgs`, method: 'get' } as any);
}

/** 角色-自定义组织数据范围（整体覆盖） */
export function assignRoleOrgs(roleId: number | string, orgIds: (number | string)[]) {
    return httpRequest({ url: `/iam/api/v1/roles/${roleId}/orgs`, method: 'post', data: orgIds } as any);
}