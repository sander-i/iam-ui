// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type {BaseEntity} from "../base/base-entity";

export interface PermissionVO extends BaseEntity {
    id: string,
    roleId: string,
    menuId: string,
}