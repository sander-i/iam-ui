// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

export interface BaseEntity {

    /**
     * 页码
     */
    pageIndex: number,

    /**
     * 每页大小
     */
    pageSize: number,

    /**
     * 开始时间
     */
    startTime: string;

    /**
     * 结束时间
     */
    endTime: string,

    /**
     * 创建用户（后端为数值 ID，json-bigint 走字符串，故两者都接受）
     */
    creator?: string | number,

    /**
     * 创建时间
     */
    createdAt?: string,

    /**
     * 更新用户
     */
    updater?: string | number,

    /**
     * 更新时间
     */
    updatedAt?: string,

}
