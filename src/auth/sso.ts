// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import httpRequest from '@/request/index';

// sso-client SDK 端点（经 AM 后端，浏览器同源访问）
const ssoClientPrefix = '/iam/sso'

/**
 * 验证是否登录（SDK 会话）
 */
export function getVerify() {
  return httpRequest({
    url: ssoClientPrefix + '/me',
    method: 'get',
  });
}

/**
 * 退出登录：清理 SDK 会话与业务会话，返回 SSO 登出地址
 */
export function deleteLogout() {
  return httpRequest({
    url: ssoClientPrefix + '/logout',
    method: 'post',
  });
}
