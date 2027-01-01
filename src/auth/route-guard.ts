// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { authManager } from '@/auth/auth-manager'
import { authConfig } from '@/auth/auth-config'
import { authRouter } from '@/auth/auth-router'
import type { NavigationGuardNext, RouteLocationNormalized } from 'vue-router'

const {
    redirectToSso
} = authRouter();

export const authGuard = async (
    to: RouteLocationNormalized,
    from: RouteLocationNormalized,
    next: NavigationGuardNext
): Promise<void> => {
    console.log('[路由跳转]', from.fullPath, '=>', to.fullPath)

    // 对于不需要认证的路由，直接放行
    if (!to.meta.requiresAuth) {
        return next()
    }

    // 1. 登录验证：无 token 或本次会话未验证过 → 重新验证
    //    （修复：之前只有“没有 token”才验证，过期/伪造 token 会直接放行）
    if (!authManager.token || !authManager.isVerified) {
        const isValid = await authManager.verifyLogin()
        if (!isValid) {
            console.log('无有效登录态，清空认证信息')
            authManager.clearSession()
            redirectToLoginEntry(to, next)
            return
        }
    }

    // 1.5 管理端准入：非管理账号直接拒绝访问 iam-ui
    if (!(await authManager.ensureAdmin())) {
        console.log('非管理账号，拒绝访问 iam-ui')
        return next({ path: '/unauthorized', replace: true })
    }

    // 2. 刷新权限
    if (!authManager.permissions.length) {
        try {
            await authManager.refreshPermissions()
        } catch (error) {
            console.log('权限刷新失败:', error)
        }
        // 刷新后会话已失效（token 被清空，例如接口 401 触发拦截器清理）→ 跳转登录
        if (!authManager.token) {
            authManager.clearSession()
            redirectToLoginEntry(to, next)
            return
        }
    } else {
        // 本地已有权限缓存时也必须同步 v-permission 使用的权限 store：
        // store 是内存态，刷新页面 / 新标签页后为空，跳过后全站按钮都会被隐藏
        await authManager.syncPermissionStore()
    }

    // 已登录访问 proxyLogin → 回首页
    if (to.path === '/proxyLogin' && authManager.token) {
        return next('/')
    }

    // 3. 权限检查（路由配置了权限要求时）
    if (to.meta.permissions) {
        // 超级管理员全放行（设计 §5「超管全放行」，与后端 PermissionAspect 的超管旁路一致）：
        // 平台上下文已就绪且确认为超管时直接通过，避免前后端权限码不一致把超管挡在门外。
        const { usePlatformStore } = await import('@/store/platform')
        const platformStore = usePlatformStore()
        const isSuperAdmin = platformStore.ready && platformStore.superAdmin
        const hasPermission = isSuperAdmin || (to.meta.permissions as string[]).some((perm: string) =>
            authManager.permissions.includes(perm)
        )
        if (!hasPermission) {
            console.log('权限不足:', to.meta.permissions)
            // 未登录 → 跳登录入口；已登录但权限不足 → 跳权限不足页
            if (!authManager.token) {
                authManager.clearSession()
                redirectToLoginEntry(to, next)
                return
            }
            return next('/unauthorized')
        }
    }

    next()
}

/**
 * 认证失败时跳转到对应的登录入口
 * - sso 模式：跳转 SSO 登录页（window.location 硬跳）
 * - mock / am 模式：SPA 跳转本地登录页，并携带回跳地址
 */
const redirectToLoginEntry = (to: RouteLocationNormalized, next: NavigationGuardNext): void => {
    if (authConfig().authMode === 'sso') {
        // SSO 模式：整页硬跳转到 SSO 登录页，同时调用 next(false) 取消本次路由导航，
        // 避免 Vue Router 报「next 未调用 / Invalid navigation guard」。
        redirectToSso(to.fullPath)
        next(false)
    } else {
        next({ path: '/login', query: { redirect: to.fullPath } })
    }
}

export const hasPermissions = (required: string[]): boolean => {
    if (!required || required.length === 0) return true
    return required.some(perm => authManager.permissions.includes(perm))
}
