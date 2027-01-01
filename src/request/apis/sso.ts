// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import httpRequest from '../index';

export function getVerify() {
    return httpRequest({
        url: '/iam/sso/me',
        method: 'get',
    });
}

export function getSSOVerify() {
    return httpRequest({
        url: '/sso/kisso/token/verify',
        method: 'get',
    });
}

export function getRenewal() {
    return httpRequest({
        url: '/iam/kisso/token/renewal',
        method: 'get',
    });
}

export function postProxyLogin() {
    return httpRequest({
        url: '/iam/kisso/token/proxyLogin',
        method: 'post',
    });
}

export function getReplyLogin() {
    return httpRequest({
        url: '/sso/replyLogin',
        method: 'get',
    });
}

export function postOkLogin(token: any) {
    return httpRequest({
        url: '/iam/kisso/token/okLogin',
        method: 'post',
        headers: {
            'accessToken': token
        }
    });
}

export function getLogout() {
    return httpRequest({
        url: '/iam/kisso/token/logout',
        method: 'get',
    });
}