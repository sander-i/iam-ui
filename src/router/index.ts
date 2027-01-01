// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { authGuard } from '@/auth/route-guard'

// 类型明确的组件导入
const user = () => import("@/views/user/User.vue")
const role = () => import("@/views/role/Role.vue")
const menu = () => import("@/views/menu/Menu.vue")
const permission = () => import("@/views/permission/Permission.vue")
const account = () => import("@/views/account/Account.vue")
const platform = () => import("@/views/platform/Platform.vue")
const platformResource = () => import("@/views/platform/PlatformResource.vue")
const dashboardOverview = () => import("@/views/dashboard/overview.vue")
const dashboardOnline = () => import("@/views/dashboard/online.vue")
const dashboardLoginTrend = () => import("@/views/dashboard/login-trend.vue")
const dashboardUserGrowth = () => import("@/views/dashboard/user-growth.vue")
const dashboardSessionDuration = () => import("@/views/dashboard/session-duration.vue")
const platformAccess = () => import("@/views/platform/access.vue")
const auditLoginLog = () => import("@/views/audit/login-log.vue")
const auditOperLog = () => import("@/views/audit/oper-log.vue")
const auditChangeLog = () => import("@/views/audit/change-log.vue")
const org = () => import("@/views/org/Org.vue")
const authorize = () => import("@/views/authorize/Authorize.vue")
const resourceTypeList = () => import("@/views/resource/ResourceTypeList.vue")
const relation = () => import("@/views/relation/Relation.vue")

const login = () => import('@/views/login.vue')
const proxyLogin = () => import('@/views/proxy-login.vue')
const NotFound = () => import('@/views/not-found.vue')
const Unauthorized = () => import('@/views/unauthorized.vue')

const routes: RouteRecordRaw[] = [
    {
        path: '/',
        redirect: '/dashboard/overview'
    },
    {
        path: '/dashboard',
        redirect: '/dashboard/overview'
    },
    // 系统管理模块
    {
        path: '/system/user',
        component: user,
        meta: { requiresAuth: true, permissions: ['idm:user:list'] }
    },
    {
        path: '/system/role',
        component: role,
        meta: { requiresAuth: true, permissions: ['auth:role:list'] }
    },
    {
        path: '/system/menu',
        component: menu,
        meta: { requiresAuth: true, permissions: ['res:menu:list'] }
    },
    // 统一权限/按钮·API·数据权限（资源按 type 过滤的独立页）
    { path: '/system/button', component: resourceTypeList, meta: { requiresAuth: true, permissions: ['res:button:list'], resourceType: 3 } },
    { path: '/system/api', component: resourceTypeList, meta: { requiresAuth: true, permissions: ['res:api:list'], resourceType: 4 } },
    { path: '/system/data', component: resourceTypeList, meta: { requiresAuth: true, permissions: ['res:data:list'], resourceType: 5 } },
    {
        path: '/system/permission',
        component: permission,
        meta: { requiresAuth: true, permissions: ['res:resource:list'] }
    },
    {
        path: '/system/account',
        component: account,
        meta: { requiresAuth: true, permissions: ['idm:account:list'] }
    },
    {
        path: '/system/platform',
        component: platform,
        meta: { requiresAuth: true, permissions: ['plat:platform:list'] }
    },
    {
        path: '/system/platform-resource',
        component: platformResource,
        meta: { requiresAuth: true, permissions: ['plat:resource:sync'] }
    },
    // 保留旧路径作为重定向（向后兼容）
    {
        path: '/user',
        redirect: '/system/user'
    },
    {
        path: '/role',
        redirect: '/system/role'
    },
    {
        path: '/menu',
        redirect: '/system/menu'
    },
    {
        path: '/permission',
        redirect: '/system/permission'
    },
    {
        path: '/account',
        redirect: '/system/account'
    },
    {
        path: '/platform-resource',
        redirect: '/system/platform-resource'
    },
    {
        path: '/platform',
        redirect: '/system/platform'
    },
    {
        path: '/userRelRole',
        component: relation,
        meta: { requiresAuth: true, permissions: ['idm:user:assign'], relationMode: 'user' }
    },
    {
        path: '/roleRelUser',
        component: relation,
        meta: { requiresAuth: true, permissions: ['auth:role:assign'], relationMode: 'role' }
    },
    {
        path: '/login',
        component: login,
        meta: {
            requiresAuth: false,
            standalone: true
        }
    },
    // 兼容旧地址：/mockLogin 重定向到统一登录页
    {
        path: '/mockLogin',
        redirect: '/login'
    },
    {
        path: '/proxyLogin',
        component: proxyLogin,
        meta: {
            requiresAuth: false,
            ssoGateway: true
        }
    },
    { path: '/404', name: 'NotFound', component: NotFound },
    { path: '/notFound', redirect: { name: 'NotFound' } },
    { path: '/unauthorized', component: Unauthorized },
    // 运营 Dashboard（§1/§9）
    { path: '/dashboard/overview', component: dashboardOverview, meta: { requiresAuth: true, permissions: ['dashboard:overview'] } },
    { path: '/dashboard/online', component: dashboardOnline, meta: { requiresAuth: true, permissions: ['dashboard:online'] } },
    { path: '/dashboard/login-trend', component: dashboardLoginTrend, meta: { requiresAuth: true, permissions: ['dashboard:login-trend'] } },
    { path: '/dashboard/user-growth', component: dashboardUserGrowth, meta: { requiresAuth: true, permissions: ['dashboard:user-growth'] } },
    { path: '/dashboard/session-duration', component: dashboardSessionDuration, meta: { requiresAuth: true, permissions: ['dashboard:session-duration'] } },
    // 平台接入（§7.4）
    { path: '/platform/access', component: platformAccess, meta: { requiresAuth: true, permissions: ['plat:client:list'] } },
    // 统一身份/组织管理（§1 idm:org:list）
    { path: '/system/org', component: org, meta: { requiresAuth: true, permissions: ['idm:org:list'] } },
    // 统一权限/授权管理（§1 auth:assign:view）
    { path: '/system/authorize', component: authorize, meta: { requiresAuth: true, permissions: ['auth:assign:view'] } },
    { path: '/org', redirect: '/system/org' },
    { path: '/authorize', redirect: '/system/authorize' },
    { path: '/audit/login', component: auditLoginLog, meta: { requiresAuth: true, permissions: ['audit:login:list'] } },
    { path: '/audit/oper', component: auditOperLog, meta: { requiresAuth: true, permissions: ['audit:oper:list'] } },
    { path: '/audit/change', component: auditChangeLog, meta: { requiresAuth: true, permissions: ['audit:change:list'] } },
    // 通配符路由放在最后
    { path: '/:pathMatch(.*)*', redirect: '/404' }
]

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes,
    scrollBehavior(to, from, savedPosition) {
        return savedPosition || { top: 0 }
    }
})

router.beforeEach(authGuard)

export default router
