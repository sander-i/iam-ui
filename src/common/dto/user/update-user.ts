// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type {BaseEntity} from "../../base/base-entity"

export interface UpdateUser extends BaseEntity {

    id: number,

    /**
     * 帐号id
     */
    accountId: number,

    /**
     * 来源社区id
     */
    communityId: number,

    /**
     * 用户名
     */
    name: string,

    /**
     * 性别
     */
    gender: number,

    /**
     * 电话
     */
    phone: number,

    /**
     * 邮箱
     */
    email: string,

    /**
     * 国家
     */
    country: number,

    /**
     * 省
     */
    province: number,

    /**
     * 市
     */
    city: number,

    /**
     * 区/县
     */
    county: number,

    /**
     * 地址
     */
    address: string,

    /**
     * 状态
     */
    status: number,

}