// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { 
    getPermissionTree,
    pagePermissions,
    createPermission,
    updatePermission,
    deletePermission,
    refreshUserPermissions
} from '@/request/apis/permission-api';
import type { PermissionForm, SearchParams } from '@/types/permission.models';

export const PermissionService = {
    /**
     * 获取权限列表
     */
    async list(searchParams: SearchParams) {
        return pagePermissions(searchParams)
    },

    /**
     * 获取权限树
     * @param treeType 树类型
     */
    async tree(treeType?: number) {
        return getPermissionTree(treeType)
    },

    /**
     * 分页查询权限列表
     */
    async page(searchParams: SearchParams) {
        return pagePermissions(searchParams)
    },

    /**
     * 新增权限
     * @param permissionForm 权限信息
     */
    async add(permissionForm: PermissionForm) {
        return createPermission(permissionForm)
    },

    /**
     * 更新权限信息
     * @param permissionForm 权限信息
     */
    async edit(permissionForm: PermissionForm) {
        if (!permissionForm.id) throw new Error('权限ID不能为空')
        return updatePermission(permissionForm.id, permissionForm)
    },

    /**
     * 删除权限
     * @param id 权限ID
     */
    async delete(id: string) {
        return deletePermission(id)
    },

    /**
     * 刷新用户权限缓存
     * @param userId 用户ID
     */
    async refreshUserPermissions(userId: string) {
        return refreshUserPermissions(userId)
    },
}