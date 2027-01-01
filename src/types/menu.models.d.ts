// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { BaseEntity } from '@/types/base-entity';
import type { PaginationConfig } from '@/types/field-config.types'

export interface BaseMenu extends BaseEntity {
    id: string;
    parentId: string;
    type: number;
    name: string;
    code: string;
    path: string;
    component: string;
    icon: string;
    sort: number;
    visible: number;
    status: number;
    createTime: string;
    updateTime: string;
}

export interface BaseSearchParams {
    keyword: string | null;
    name: string | null;
    status: string | null;
}

export interface MenuForm extends BaseMenu {}

export type MenuFormKey = keyof MenuForm;
export type SearchParams = BaseSearchParams & PaginationConfig
