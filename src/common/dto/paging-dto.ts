// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type {BaseEntity} from "../base/base-entity";

export interface PagingDTO extends BaseEntity {
    nextPage: number
    pageNum: number
    pages: number
    prePage: number
    size: number
    startRow: number
    total: number
}
