// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { BaseEntity } from "../base/base-entity";

export interface Menu extends BaseEntity {
    id: string,
    pid: string,
    type: number,
    name: string,
    icon: string,
    path: string,
    component: string,
    sort: number,
    status: number,
    isCache: boolean,
    isVisible: boolean,
    memo: string,
    isDelete: boolean,
    hasChildren?: boolean
    children?: Menu[]
}