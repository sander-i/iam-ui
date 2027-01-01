// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import {
    getMenuTree,
    listMenus,
    createMenu,
    updateMenu,
    updateMenuStatus,
    deleteMenu,
    getMenuDetail
} from '@/request/apis/menu-api';
import type { MenuForm, SearchParams } from '@/types/menu.models';

export const MenuService = {
    /**
     * 获取菜单列表
     */
    async list(param: any) {
        return listMenus(param)
    },

    /**
     * 获取菜单树
     * @param param 查询参数
     */
    async tree(param: any) {
        return getMenuTree(param)
    },

    /**
     * 获取菜单详情
     * @param id 菜单ID
     */
    async detail(id: string) {
        return getMenuDetail(id)
    },

    /**
     * 新增菜单
     * @param menuForm 菜单信息
     */
    async add(menuForm: MenuForm) {
        return createMenu(menuForm)
    },

    /**
     * 更新菜单信息
     * @param menuForm 菜单信息
     */
    async edit(menuForm: MenuForm) {
        if (!menuForm.id) throw new Error('菜单ID不能为空')
        return updateMenu(menuForm.id, menuForm)
    },

    /**
     * 启用/禁用菜单
     * @param id 菜单ID
     * @param status 1=启用 0=禁用
     */
    async updateStatus(id: string, status: number) {
        return updateMenuStatus(id, status)
    },

    /**
     * 删除菜单
     * @param id 菜单ID
     */
    async delete(id: string) {
        return deleteMenu(id)
    },
}
