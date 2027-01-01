// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type {BaseEntity} from "../base/base-entity";

export interface UserRelRoleDTO extends BaseEntity {
    userName?: string,
    userId?: string,
    userIds?: string[],
    roleName?: string,
    roleId?: string,
    roleIds?: string[],
    isDelete: boolean
}