// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type {BaseEntity} from "../base/base-entity";

export interface User extends BaseEntity {
    id: string,
    name: string,
    gender: number,
    phone: string,
    email: string,
    country: number,
    province: number,
    city: number,
    county: number,
    address: string,
    status: number
}