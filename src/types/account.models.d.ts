// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { BaseEntity } from '@/types/base-entity';
import type { PaginationConfig } from '@/types/field-config.types'

export interface BaseAccount extends BaseEntity {
    id: string;
    userId: string;
    userName: string;
    accountName: string;
    password?: string;
    status: number;
    lastLoginTime: string;
    lastLoginIp: string;
    createTime: string;
    updateTime: string;
}

export interface BaseSearchParams {
    keyword: string | null;
    accountName: string | null;
    status: string | null;
}

export interface AccountForm extends BaseAccount {}

export type AccountFormKey = keyof AccountForm;
export type SearchParams = BaseSearchParams & PaginationConfig
