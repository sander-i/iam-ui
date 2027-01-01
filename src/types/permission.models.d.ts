// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { BaseEntity } from '@/types/base-entity';
import type { PaginationConfig } from '@/types/field-config.types'

export interface BasePermission extends BaseEntity {
    id: string;
    type: number;
    name: string;
    code: string;
    parentId: string;
    apiMethod: string;
    apiPath: string;
    status: number;
    createTime: string;
    updateTime: string;
}

export interface BaseSearchParams {
    keyword: string | null;
    name: string | null;
    code: string | null;
    status: string | null;
}

export interface PermissionForm extends BasePermission {}

export type PermissionFormKey = keyof PermissionForm;
export type SearchParams = BaseSearchParams & PaginationConfig
