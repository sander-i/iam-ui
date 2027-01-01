// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { 
    pageRoles, 
    createRole, 
    updateRole, 
    deleteRole,
    batchDeleteRoles,
    getRoleDetail,
    getRolePermissions,
    assignRolePermissions,
    unbindRolePermissions,
    assignRoleUsers,
    getRoleUsers,
    queryRoleUsersPage
} from '@/request/apis/role-api';
import type { RoleForm, SearchParams } from '@/types/role.models';

export const RoleService = {
    /**
     * 获取角色列表（分页）
     */
    async list(searchParams: SearchParams) {
        return pageRoles(searchParams)
    },

    /**
     * 新增角色
     * @param roleForm 角色信息
     */
    async add(roleForm: RoleForm) {
        return createRole(roleForm)
    },

    /**
     * 更新角色信息
     * @param roleForm 角色信息
     */
    async edit(roleForm: RoleForm) {
        if (!roleForm.id) throw new Error('角色ID不能为空')
        return updateRole(roleForm.id, roleForm)
    },

    /**
     * 删除角色
     * @param id 角色ID
     */
    async delete(id: string) {
        return deleteRole(id)
    },

    /**
     * 批量删除角色
     * @param ids 角色ID列表
     */
    async batchDelete(ids: string[]) {
        return batchDeleteRoles(ids)
    },

    /**
     * 获取角色详情
     * @param id 角色ID
     */
    async detail(id: string) {
        return getRoleDetail(id)
    },

    /**
     * 获取角色权限列表
     * @param roleId 角色ID
     */
    async getRolePermissions(roleId: string) {
        return getRolePermissions(roleId)
    },

    /**
     * 为角色分配权限
     * @param roleId 角色ID
     * @param permissionIds 权限ID列表
     */
    async assignRolePermissions(roleId: string, permissionIds: string[]) {
        return assignRolePermissions(roleId, permissionIds)
    },

    /**
     * 解绑角色权限
     * @param roleId 角色ID
     * @param permissionIds 权限ID列表
     */
    async unbindRolePermissions(roleId: string, permissionIds: string[]) {
        return unbindRolePermissions(roleId, permissionIds)
    },

    /**
     * 为角色分配用户
     * @param roleId 角色ID
     * @param userIds 用户ID列表
     */
    async assignRoleUsers(roleId: string, userIds: string[]) {
        return assignRoleUsers(roleId, userIds)
    },

    /**
     * 获取角色用户列表
     * @param roleId 角色ID
     */
    async getRoleUsers(roleId: string) {
        return getRoleUsers(roleId)
    },

    /**
     * 分页查询角色用户
     * @param roleId 角色ID
     * @param param 查询参数
     */
    async queryRoleUsersPage(roleId: string, param: any) {
        return queryRoleUsersPage(roleId, param)
    },
}