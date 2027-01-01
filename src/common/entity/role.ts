// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type {BaseEntity} from "../base/base-entity";

export interface Role extends BaseEntity {
    id: string,
    name: string,
    memo: string,
    isDelete: boolean
}