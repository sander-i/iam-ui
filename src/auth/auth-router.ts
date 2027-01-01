// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

// 认证路由工具（对外 API 冻结）：内部委托 sso-web 通用包（src/sso-web）
// 说明：函数使用 function 声明而非 const 箭头，保证在模块循环依赖（request/index -> auth-router -> sso-auth -> request/index）下仍可安全初始化
import { authConfig } from '@/auth/auth-config'
import { ssoAuth } from '@/auth/sso-auth'

const { currentOrigin } = authConfig();

/**
 * 清空本地认证信息（token / 权限 / 用户资料 / 会话验证标记）
 */
function clearAuth(): void {
    ssoAuth.clearSession()
}

/**
 * 跳转到 SSO 登录入口（sso-client SDK），由 SDK 302 到 SSO 授权端点
 * @param redirectPath 登录成功后的回跳地址
 */
function redirectToSso(redirectPath: string = '/'): void {
    ssoAuth.redirectToSso(redirectPath)
}

/**
 * 根据登录开关跳转到对应的登录入口
 * - sso 模式：跳转真实 SSO 登录页
 * - mock / am 模式：跳转本地登录页（/login）
 */
function redirectToLogin(redirectPath: string = '/'): void {
    if (authConfig().authMode === 'sso') {
        redirectToSso(redirectPath)
    } else {
        window.location.href = `${currentOrigin}/login?redirect=${encodeURIComponent(redirectPath)}`
    }
}

/**
 * 认证失效统一处理（axios 拦截器 / 路由守卫共用）
 * @returns 是否触发了登录跳转（sso 模式触发跳转；mock / am 模式不跳转，仅提示）
 */
function handleAuthFailure(): boolean {
    // mock / am 模式下本地会话为准，后端 401 不跳转登录页（等接入 SSO 后统一处理）
    if (authConfig().authMode !== 'sso') {
        return false
    }
    return ssoAuth.handleAuthFailure()
}

/**
 * 会话验证标记：本次会话内是否已通过登录验证（用于避免每次路由跳转都请求后端 verify）
 */
function getSessionVerified(): boolean {
    return ssoAuth.getSessionVerified()
}

function setSessionVerified(verified: boolean): void {
    ssoAuth.setSessionVerified(verified)
}

export function authRouter() {
    return {
        clearAuth,
        redirectToSso,
        redirectToLogin,
        handleAuthFailure,
        getSessionVerified,
        setSessionVerified
    }
}
