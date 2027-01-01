// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { BaseEntity } from '@/types/base-entity';

export interface PlatForm extends BaseEntity {
    id?: string;
    code?: string;
    name?: string;
    type?: number;
    status?: number;
    syncMode?: number;
    remark?: string;
    createTime?: string;
    updateTime?: string;
}

export interface PlatFormForm extends PlatForm {}

export interface BaseSearchParams {
    keyword: string | null;
    name: string | null;
    code: string | null;
    status: number | null;
}

export interface SearchParams extends BaseSearchParams {
    pageIndex: number;
    pageSize: number;
}

export type PlatFormFormKey = keyof PlatFormForm;
export type SearchParamsKey = keyof SearchParams;
