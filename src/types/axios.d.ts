// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { AxiosRequestConfig } from 'axios';

declare module 'axios' {
    interface AxiosRequestConfig {
        silent?: boolean;
        customTag?: string;
        /** 跳过全局认证失效处理（用于登录/注册等请求，失败时由调用方自行处理） */
        skipAuthFailure?: boolean;
    }
}
