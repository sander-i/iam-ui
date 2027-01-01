// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import httpRequest from '@/request/index';

const amAuthPrefix = '/iam/api/v1/auth'

/**
 * AM 后台登录/注册必须带上所属平台编码，缺省会被后端直接拒绝
 * （登录报「用户名或密码错误」，注册报「平台编码不能为空」）。
 * IAM 控制台固定为 IAM_CONSOLE，可用 VITE_PLATFORM_CODE 覆盖。
 */
const AM_LOGIN_PLATFORM_CODE =
  (import.meta.env.VITE_PLATFORM_CODE as string | undefined) || 'IAM_CONSOLE'

/**
 * AM 后台登录：校验账号密码，返回用户资料（含用户、角色、权限）
 * @param account 账号
 * @param password 密码
 */
export function postAmLogin(account: string, password: string) {
  return httpRequest({
    url: amAuthPrefix + '/validate-credentials',
    method: 'post',
    data: {
      'account': account,
      'password': password,
      'platformCode': AM_LOGIN_PLATFORM_CODE
    },
    // 登录接口失败不应触发全局认证失效跳转，由登录页自行处理
    skipAuthFailure: true,
  });
}

/**
 * AM 后台注册
 * @param username 用户名
 * @param password 密码
 */
export function postAmRegister(username: string, password: string) {
  return httpRequest({
    url: amAuthPrefix + '/register',
    method: 'post',
    data: {
      'username': username,
      'password': password,
      'platformCode': AM_LOGIN_PLATFORM_CODE
    },
    skipAuthFailure: true,
  });
}

/**
 * 获取登录用户名
 */
export function getUserName() {
  return httpRequest({
    url: amAuthPrefix + '/userName',
    method: 'get',
  });
}

/**
 * 获取路由（菜单）
 */
export function getRoutes() {
  return httpRequest({
    url: '/iam/api/v1/menu/tree',
    method: 'get',
  });
}

/**
 * 当前登录账号是否为管理账号（非管理账号将无法访问 iam-ui）
 */
export function getAdminFlag() {
  return httpRequest({
    url: amAuthPrefix + '/admin',
    method: 'get',
    // 准入校验失败由路由守卫处理，不触发全局认证失效跳转
    skipAuthFailure: true,
  } as any);
}

/**
 * 获取权限
 */
export function getPermissions() {
  return httpRequest({
    url: '/iam/api/v1/permission/codes',
    method: 'get',
  });
}


/**
 * sso回调
 */
export function ssoCallback() {
  return httpRequest({
    url: amAuthPrefix + '/sso/callback',
    method: 'post',
  });
}
