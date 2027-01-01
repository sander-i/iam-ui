// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import httpRequest from '@/request/index';

/**
 * 验证是否登录
 */
export function getVerify() {
    return httpRequest({
        url: '/sso/kisso/token/verify',
        method: 'get',
    });
}

/**
 * 解析token是否正常
 * @param param ssoToken
 */
export function getAnalysis(param: string) {
    return httpRequest({
        url: '/sso/kisso/token/analysis',
        method: 'get',
        params: {
            'ssoToken': param
        }
    });
}

/**
 * Form登录
 * @param account 帐号
 * @param password 密码
 */
export function postLogin(account: string, password: string, remember = false) {
    return httpRequest({
        url: '/sso/kisso/token/login',
        method: 'post',
        // 账号密码走 RequestBody，避免明文暴露于 URL / 日志 / Referer
        data: {
            account,
            password,
            remember
        },
    });
}

/**
 * 刷新token
 */
export function putRenewal() {
    return httpRequest({
        url: '/sso/kisso/token/renewal',
        method: 'put',
    });
}

/**
 * 退出登录
 */
export function deleteLogout() {
    return httpRequest({
        url: '/sso/kisso/token/logout',
        method: 'delete',
    });
}