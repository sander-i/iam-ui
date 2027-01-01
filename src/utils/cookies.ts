// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import Cookies from 'js-cookie';

// 带类型校验的 Cookie 操作
export const cookieManager = {
    get: <T = string>(name: string): T | null => { // 返回 null 更符合无值场景
        const value = Cookies.get(name);

        if (value === undefined) return null;

        try {
            return JSON.parse(value) as T;
        } catch (e) {
            // 非 JSON 字符串直接返回原始值
            return value as unknown as T;
        }
    },

    set: (
        name: string,
        value: any,
        options?: Cookies.CookieAttributes
    ): void => {
        const serialized = typeof value === 'string'
            ? value
            : JSON.stringify(value);
        Cookies.set(name, serialized, options);
    },

    remove: (
        name: string,
        options?: Cookies.CookieAttributes
    ): void => {
        Cookies.remove(name, options);
    }
};