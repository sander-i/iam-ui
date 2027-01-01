// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type {BaseEntity} from "../base/base-entity";

/**
 * 角色权限
 */
export interface RolePermissionDTO extends BaseEntity {
    id?: number;
    name?: string;
    memo?: string;
    permissionIds?: number[];
}