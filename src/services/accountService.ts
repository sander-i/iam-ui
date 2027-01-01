// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import httpRequest from '@/request';
import type { AccountForm, SearchParams } from '@/types/account.models';

const prefix = '/iam/api/v1/accounts'

export const AccountService = {
    /**
     * 获取账号列表
     */
    async list(searchParams: SearchParams) {
        return httpRequest({
            url: prefix,
            method: 'get',
            params: searchParams
        })
    },

    /**
     * 分页查询账号列表
     */
    async page(searchParams: SearchParams) {
        return httpRequest({
            url: prefix,
            method: 'get',
            params: searchParams
        })
    },

    /**
     * 新增账号
     * @param accountForm 账号信息
     */
    async add(accountForm: AccountForm) {
        return httpRequest({
            url: prefix,
            method: 'post',
            data: accountForm
        })
    },

    /**
     * 更新账号信息
     * @param accountForm 账号信息
     */
    async edit(accountForm: AccountForm) {
        return httpRequest({
            url: prefix + '/' + accountForm.id,
            method: 'put',
            data: accountForm
        })
    },

    /**
     * 删除账号
     * @param id 账号ID
     */
    async delete(id: string) {
        return httpRequest({
            url: prefix + '/' + id,
            method: 'delete'
        })
    },

    async updateStatus(id: string, status: number) {
        return httpRequest({
            url: prefix + '/' + id + '/status',
            method: 'put',
            data: { status }
        })
    },
}