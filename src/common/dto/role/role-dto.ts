// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type {BaseEntity} from "../../base/base-entity";

export interface RoleDTO extends BaseEntity {
    id?: number;
    code?: string;
    name?: string;
    dataScope?: number;
    memo?: string;
    status?: number;
    deleted?: number;
    creator?: number;
    createdAt?: string;
    updater?: number;
    updatedAt?: string;
}