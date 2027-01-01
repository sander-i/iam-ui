// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { BaseEntity } from '@/types/base-entity';
import type { PaginationConfig } from '@/types/field-config.types'

export interface BaseRole extends BaseEntity {
    id: string;
    name: string;
    code: string;
    dataScope: number;
    isDefault: number;
    status: number;
    memo: string;
    createTime: string;
    updateTime: string;
}

export interface BaseSearchParams {
    keyword: string | null;
    name: string | null;
    status: string | null;
}

export interface RoleForm extends BaseRole {}

export type RoleFormKey = keyof RoleForm;
export type SearchParams = BaseSearchParams & PaginationConfig
