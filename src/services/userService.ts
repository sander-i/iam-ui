// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { 
    pageUsers, 
    createUser, 
    updateUser, 
    deleteUser, 
    batchDeleteUsers,
    getUserProfile,
    updateUserStatus,
    getUserRoles,
    assignUserRoles,
    getUserPermissions,
    getCurrentUserPermissions
} from '@/request/apis/user-api';
import type { UserForm, SearchParams } from '@/types/user.models';

export const UserService = {
    /**
     * 获取用户列表（分页）
     */
    async list(searchParams: SearchParams) {
        return pageUsers(searchParams)
    },

    /**
     * 新增用户
     * @param userForm 用户信息
     */
    async add(userForm: UserForm) {
        return createUser(userForm)
    },

    /**
     * 更新用户信息
     * @param userForm 用户信息
     */
    async edit(userForm: UserForm) {
        if (!userForm.id) throw new Error('用户ID不能为空')
        return updateUser(userForm.id, userForm)
    },

    /**
     * 删除用户
     * @param id 用户ID
     */
    async delete(id: string) {
        return deleteUser(id)
    },

    /**
     * 批量删除用户
     * @param ids 用户ID列表
     */
    async batchDelete(ids: string[]) {
        return batchDeleteUsers(ids)
    },

    /**
     * 获取用户详情
     * @param id 用户ID
     * @param include 包含信息（roles,account,permissions）
     * @param includeInherited 是否包含继承权限
     */
    async detail(id: string, include?: string, includeInherited: boolean = true) {
        return getUserProfile(id, include, includeInherited)
    },

    /**
     * 更新用户状态
     * @param id 用户ID
     * @param status 状态（1启用 0禁用）
     */
    async updateStatus(id: string, status: number) {
        return updateUserStatus(id, status)
    },

    /**
     * 获取用户角色列表
     * @param userId 用户ID
     */
    async getUserRoles(userId: string) {
        return getUserRoles(userId)
    },

    /**
     * 为用户分配角色
     * @param userId 用户ID
     * @param roleIds 角色ID列表
     */
    async assignUserRoles(userId: string, roleIds: string[]) {
        return assignUserRoles(userId, roleIds)
    },

    /**
     * 获取用户权限列表
     * @param userId 用户ID
     * @param includeInherited 是否包含继承权限
     */
    async getUserPermissions(userId: string, includeInherited: boolean = true) {
        return getUserPermissions(userId, includeInherited)
    },

    /**
     * 获取当前用户权限
     */
    async getCurrentUserPermissions() {
        return getCurrentUserPermissions()
    },
};