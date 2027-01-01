// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * 登录模式开关
 * - mock：本地模拟登录，任意账号可登录，不依赖后端（纯 UI 开发用）
 * - am：直接调用 AM 后台登录/注册接口（validate-credentials / register），SSO 未接入前的默认模式
 * - sso：对接真实 SSO 平台（通过 VITE_AUTH_MODE=sso 开启）
 */
export type AuthMode = 'mock' | 'am' | 'sso'

export const authConfig = () => {
    // 登录开关：默认 am（直接对接 AM 后台登录接口）
    const rawAuthMode = import.meta.env.VITE_AUTH_MODE as AuthMode | undefined;
    const authMode: AuthMode =
        rawAuthMode === 'mock' ? 'mock'
            : rawAuthMode === 'am' ? 'am'
            : 'sso'; // 默认 sso（方案目标：首次访问跳 SSO 登录页）

    return {
      authMode,
      currentOrigin: window.location.origin,
      currentServiceName: 'am'
    };
  }
