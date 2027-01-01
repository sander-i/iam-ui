// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type {BaseEntity} from "../base/base-entity";

export interface UserRelRole extends BaseEntity {
    id: string,
    userId: string,
    roleId: string,
    isDelete: boolean
}