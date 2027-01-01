// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import {
    createPlatform,
    updatePlatform,
    deletePlatform,
    pagePlatforms,
    getPlatformDetail
} from '@/request/apis/platform-api';
import type { PlatFormForm } from '@/types/platform.models';

export const PlatformService = {
    /**
     * 创建平台
     * @param platformForm 平台表单（`id` 为字符串，与列表回填模型一致）
     */
    async create(platformForm: PlatFormForm) {
        return createPlatform(platformForm)
    },

    /**
     * 更新平台
     * @param id 平台ID
     * @param platformForm 平台表单
     */
    async update(id: string, platformForm: PlatFormForm) {
        return updatePlatform(id, platformForm)
    },

    /**
     * 删除平台
     * @param id 平台ID
     */
    async delete(id: string) {
        return deletePlatform(id)
    },

    /**
     * 分页查询平台
     * @param param 查询参数
     */
    async page(param: any) {
        return pagePlatforms(param)
    },

    /**
     * 获取平台详情
     * @param id 平台ID
     */
    async detail(id: string) {
        return getPlatformDetail(id)
    },
};
