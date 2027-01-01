// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type {BaseEntity} from "../../base/base-entity";

export interface UserDTO extends BaseEntity {
    id?: number;
    roleId?: number;
    accountId?: number;
    communityId?: number;
    name?: string;
    gender?: number;
    phone?: string;
    email?: string;
    country?: number;
    province?: number;
    city?: number;
    county?: number;
    address?: string;
    status?: number;
    deleted?: number;
    roleIds?: number[];
    creator?: number;
    createdAt?: string;
    updater?: number;
    updatedAt?: string;
}