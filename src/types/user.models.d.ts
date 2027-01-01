// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { BaseEntity } from '@/types/base-entity';

export interface BaseUser extends BaseEntity {
    id: string;
    userNo: string;
    realName: string;
    mobile: string;
    email: string;
    avatar: string;
    status: number;
    createTime: string;
    updateTime: string;
    deleted: number;
}

/** 用户列表分页参数：后端 /api/v1/users 使用 page/size（不是 pageIndex/pageSize） */
export interface PageQuery {
    page: number;
    size: number;
}

export interface BaseSearchParams {
    keyword: string | null;
    realName: string | null;
    status: string | null;
}

export interface UserForm extends BaseUser {}

export type UserFormKey = keyof UserForm;
export type SearchParams = BaseSearchParams & PageQuery
