// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import 'vue-router'

// 扩展 vue-router 的 RouteMeta，声明本项目使用的路由元信息字段
declare module 'vue-router' {
    interface RouteMeta {
        /** 是否需要登录认证 */
        requiresAuth?: boolean
        /** 独立页面（不渲染系统布局，全屏展示），如 mock 登录页 */
        standalone?: boolean
        /** SSO 网关相关页面 */
        ssoGateway?: boolean
        /** 访问该路由所需的权限字符 */
        permissions?: string[]
    }
}

export {}
