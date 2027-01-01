// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { getPermissions, getAdminFlag, postAmLogin, postAmRegister, getUserName } from "@/auth"
import { authConfig } from '@/auth/auth-config'
import { authRouter } from '@/auth/auth-router'
import { ssoAuth } from '@/auth/sso-auth'
// 心跳装配（独立文件，仅 sso 模式生效）：SSO 定制化 -> 功能定制 驱动
import { ensureSsoHeartbeat, stopSsoHeartbeat, fetchAndStoreHeartbeatInterval } from '@/auth/sso-heartbeat-instance'
import type { SsoAccountChangeInfo } from '@/sso-web'
import { mockLogin as mockLoginLocal, MOCK_PERMISSIONS } from '@/utils/authMock'
import type { AmUserProfile, LoginResult } from '@/types/auth.models'

const {
    currentServiceName
} = authConfig();

const {
    clearAuth,
    redirectToLogin,
    getSessionVerified,
    setSessionVerified
} = authRouter();

export class AuthManager {
    private static instance: AuthManager

    /** 账号切换已触发重载：防止重载前心跳再次回调导致重复刷新 */
    private accountSwitching = false

    /** 管理端准入校验结果（null=未校验） */
    private adminVerified: boolean | null = null
    public static getInstance(): AuthManager {
        if (!AuthManager.instance) {
            AuthManager.instance = new AuthManager()
        }
        return AuthManager.instance
    }

    // Token 管理
    public get token(): string | null {
        return localStorage.getItem(currentServiceName + 'Token')
    }

    public set token(value: string | null) {
        if (value) {
            localStorage.setItem(currentServiceName + 'Token', value)
        } else {
            localStorage.removeItem(currentServiceName + 'Token')
        }
    }

    // 权限管理
    // 注意：空字符串必须归一为 []。历史缺陷——''.split(',') === ['']（length=1），
    // 会让路由守卫误判「已有权限」而跳过 refreshPermissions，权限永远停留在空，
    // 结果是所有配了 meta.permissions 的菜单都被判无权限并跳 /unauthorized。
    public get permissions(): string[] {
        const raw = localStorage.getItem(currentServiceName + 'Permissions')
        return raw ? raw.split(',').filter(Boolean) : []
    }

    public set permissions(value: string[] | null) {
        const list = (value || []).filter(Boolean)
        if (list.length) {
            localStorage.setItem(currentServiceName + 'Permissions', list.join(','))
        } else {
            // 无权限时删除键而非写入 ''，避免下游把 '' 误读成「有 1 条权限」
            localStorage.removeItem(currentServiceName + 'Permissions')
        }
    }

    // 用户资料（响应式发布，UI 可订阅；localStorage 持久化）
    public readonly userProfileRef = ssoAuth.userProfileRef

    public get userProfile(): AmUserProfile | null {
        return this.userProfileRef.value
    }

    public set userProfile(value: AmUserProfile | null) {
        this.userProfileRef.value = value
        if (value) {
            localStorage.setItem(currentServiceName + 'UserProfile', JSON.stringify(value))
        } else {
            localStorage.removeItem(currentServiceName + 'UserProfile')
        }
    }

    // 本次会话是否已通过登录验证（避免每次路由跳转都请求后端 verify）
    public get isVerified(): boolean {
        return getSessionVerified()
    }

    public set isVerified(value: boolean) {
        setSessionVerified(value)
    }

    // 把权限码写入 v-permission 指令读取的权限 store（纯内存操作，不发请求）
    private async writePermissionStore(codes: string[]): Promise<void> {
        const { usePermissionStore } = await import('@/store/permission')
        const ps = usePermissionStore()
        ps.codes = codes.map(String)
        ps.ready = true
    }

    /**
     * 用本地缓存的权限同步 v-permission 使用的权限 store。
     * store 是内存态：刷新页面 / 新标签页后会清空，而 localStorage 里的权限仍然存在。
     * 路由守卫每次运行都会调用本方法，避免「守卫因已有缓存跳过刷新 → store.codes 为空 →
     * 全站 v-permission 按钮被隐藏」。只读缓存不发请求；需要最新权限时调用 refreshPermissions()。
     */
    public async syncPermissionStore(): Promise<void> {
        const codes = authConfig().authMode === 'mock' ? MOCK_PERMISSIONS : this.permissions
        await this.writePermissionStore(codes)
    }

    // 刷新权限
    public async refreshPermissions(): Promise<string[]> {
        const mode = authConfig().authMode
        // mock 模式：使用本地模拟权限，不请求后端
        if (mode === 'mock') {
            localStorage.setItem(currentServiceName + 'Permissions', MOCK_PERMISSIONS.join(','))
            await this.writePermissionStore(MOCK_PERMISSIONS)
            return MOCK_PERMISSIONS
        }
        // am 模式：登录响应不含权限码，与 sso 一样走 /permission/codes
        if (mode === 'am') {
            try {
                const res = await getPermissions()
                const codes = Array.isArray(res.data) ? res.data : []
                if (codes.length) {
                    localStorage.setItem(currentServiceName + 'Permissions', codes.join(','))
                } else {
                    localStorage.removeItem(currentServiceName + 'Permissions')
                }
                await this.writePermissionStore(codes)
                return codes
            } catch (err) {
                console.error('权限加载失败:', err)
                localStorage.removeItem(currentServiceName + 'Permissions')
                await this.writePermissionStore([])
                return []
            }
        }
        // sso 模式：请求后端
        try {
            const res = await getPermissions()
            const codes = Array.isArray(res.data) ? res.data : []
            if (codes.length) {
                localStorage.setItem(currentServiceName + 'Permissions', codes.join(','))
            } else {
                // 如果没有权限数据，清空本地权限
                localStorage.removeItem(currentServiceName + 'Permissions')
            }
            await this.writePermissionStore(codes)
            return codes
        } catch (err) {
            console.error('权限加载失败:', err)
            // 出错时清空本地权限
            localStorage.removeItem(currentServiceName + 'Permissions')
            await this.writePermissionStore([])
            // 不抛出错误，允许继续执行
            return []
        }
    }

    /**
     * 管理端准入校验：非管理账号直接拒绝访问 iam-ui。
     * 校验地址本身免管理端拦截；接口异常时不阻断（后端拦截器仍会拒绝非管理员），避免服务抖动锁死入口。
     */
    public async ensureAdmin(): Promise<boolean> {
        if (authConfig().authMode === 'mock') {
            return true
        }
        if (this.adminVerified === true) {
            return true
        }
        try {
            const res: any = await getAdminFlag()
            const admin = !!(res && res.success && res.data === true)
            this.adminVerified = admin
            return admin
        } catch (e) {
            console.warn('[am] 管理端准入校验失败，交由后端接口拦截', e)
            return true
        }
    }

    // 本地登录验证
    public async localVerifyLogin(): Promise<boolean> {
        // 简单检查是否存在token
        return !!this.token
    }

    // 本地模拟登录（mock 模式）
    public mockLogin(account: string, password: string): void {
        mockLoginLocal(account, password)
        this.isVerified = true
    }

    // AM 后台登录
    public async loginWithAm(account: string, password: string): Promise<LoginResult> {
        try {
            const res = await postAmLogin(account, password)
            if (res.success && res.data) {
                this.applyAmProfile(res.data)
                return { success: true }
            }
            return { success: false, message: res.message || '登录失败，请检查账号密码' }
        } catch (error) {
            console.error('AM 登录失败:', error)
            return { success: false, message: '登录请求失败，请检查后端服务是否可用' }
        }
    }

    // AM 后台注册（注册成功后自动登录）
    public async registerWithAm(username: string, password: string): Promise<LoginResult> {
        try {
            const res = await postAmRegister(username, password)
            if (res.success && res.data) {
                this.applyAmProfile(res.data)
                return { success: true }
            }
            return { success: false, message: res.message || '注册失败' }
        } catch (error) {
            console.error('AM 注册失败:', error)
            return { success: false, message: '注册请求失败，请检查后端服务是否可用' }
        }
    }

    // 应用 AM 后台返回的用户资料，建立本地会话
    private applyAmProfile(profile: AmUserProfile): void {
        // 后端 UserProfileDTO 是扁平结构（见 types/auth.models.d.ts）：优先用响应里的 token
        this.token = profile.token ?? (profile.userId != null ? String(profile.userId) : '')
        // 权限码不在登录响应里，由 refreshPermissions() 走 /permission/codes 获取
        this.permissions = []
        this.userProfile = profile
        this.isVerified = true
    }

    // 登录验证（按登录开关走 mock / am / sso）
    public async verifyLogin(): Promise<boolean> {
        const mode = authConfig().authMode
        if (mode === 'mock') {
            return this.mockVerifyLogin()
        }
        if (mode === 'am') {
            return this.amVerifyLogin()
        }
        return this.ssoVerifyLogin()
    }

    // mock 模式本地验证：存在 token 即视为已登录
    private async mockVerifyLogin(): Promise<boolean> {
        if (this.token) {
            if (!this.permissions.length) {
                await this.refreshPermissions()
            }
            this.isVerified = true
            return true
        }
        return false
    }

    // am 模式本地验证：存在 token 即视为已登录（权限在登录时已写入本地）
    private async amVerifyLogin(): Promise<boolean> {
        if (this.token) {
            this.isVerified = true
            return true
        }
        return false
    }

    // sso 模式：委托 sso-web 通用包（/me 校验 -> AmUserProfile 映射 -> 写本地会话）
    private async ssoVerifyLogin(): Promise<boolean> {
        const ok = await ssoAuth.verifyLogin()
        if (!ok) {
            this.clearSession()
            return false
        }
        // 用户资料已由 verifyLogin 写入；权限改由路由守卫在「管理端准入校验」通过后再刷新，
        // 避免非管理账号在准入校验前就请求管理接口（/permissions）
        this.isVerified = true
        // 登录态确立后启动 SSO 心跳（仅 sso 模式；mock / am 模式下为空操作）
        // 心跳过期回调：先尝试静默重登（借 SSO 会话无跳转重建 BFF 会话，避免整页跳转），
        // 静默恢复成功则重启心跳继续；失败（SSO 会话也没了）才 handleAuthFailure 跳登录页
        // 登录/刷新 token 时拉取一次定制化配置，把心跳间隔存入 localStorage + cookie
        await fetchAndStoreHeartbeatInterval()
        ensureSsoHeartbeat({
            onExpired: () => this.handleHeartbeatExpired(),
            onAccountChanged: (info) => this.handleAccountChanged(info)
        })
        return true
    }

    /**
     * 心跳过期处理：先静默重登（无跳转），成功则无感恢复并重启心跳；
     * 失败（SSO 会话也没了）才 handleAuthFailure 跳登录页。
     * 独立方法便于递归引用（恢复后重启心跳时复用同一回调）。
     */
    private async handleHeartbeatExpired(): Promise<void> {
        try {
            const restored = await ssoAuth.silentLogin()
            if (restored) {
                // 无感恢复：BFF 会话已重建（等同刷新 token），重新拉取定制化配置
                // （管理员可能已改心跳间隔），再刷新权限并重启心跳继续监测
                await this.refreshPermissions()
                await fetchAndStoreHeartbeatInterval()
                this.isVerified = true
                ensureSsoHeartbeat({
                    onExpired: () => this.handleHeartbeatExpired(),
                    onAccountChanged: (info) => this.handleAccountChanged(info)
                })
                return
            }
        } catch (e) {
            console.warn('[sso] 心跳过期后静默重登异常', e)
        }
        ssoAuth.handleAuthFailure()
    }

    /**
     * 心跳检测到账号切换（同一浏览器在 SSO 换了账号）：
     * 清空本地会话并整页重载，强制按新账号重新拉取用户信息与权限（否则界面仍是旧账号数据）。
     */
    private handleAccountChanged(info: SsoAccountChangeInfo): void {
        if (this.accountSwitching) return
        this.accountSwitching = true
        console.warn('[sso] 检测到登录账号切换，重新加载用户信息', info)
        this.clearSession()
        window.location.reload()
    }

    // 清空会话（登录态 + 会话验证标记）
    public clearSession(): void {
        clearAuth()
        this.userProfileRef.value = null
        this.isVerified = false
        this.adminVerified = null
        // 会话已清空，停止心跳，避免继续无意义轮询
        stopSsoHeartbeat()
    }

    // 退出登录（按登录开关走 mock / am / sso）
    public async logout(): Promise<void> {
        // sso 模式：委托 sso-web（清理 SDK 会话并取回 SSO 登出地址 -> 跳转；取不到时走本地登录页兜底）
        if (authConfig().authMode === 'sso') {
            // 登出即会话终止：先停心跳，再走 SDK 登出链
            stopSsoHeartbeat()
            await ssoAuth.logout({ mode: 'global', fallback: () => ssoAuth.redirectToSso('/') });
            return
        }
        this.clearSession()
        // mock / am 模式跳本地登录页
        redirectToLogin()
    }

    // 获取用户名（优先从缓存获取，缓存不存在则调用接口）
    public async getUserName(): Promise<string> {
        try {
            // 先从缓存中获取
            const cachedUserName = localStorage.getItem(currentServiceName + 'UserName')
            if (cachedUserName) {
                return cachedUserName
            }

            // 缓存不存在，调用接口获取
            const response: any = await getUserName()
            const userName = response.data || ''

            // 将用户名缓存到 localStorage
            if (userName) {
                localStorage.setItem(currentServiceName + 'UserName', userName)
            }

            return userName
        } catch (error) {
            console.error('获取用户名时发生错误:', error)
            return ''
        }
    }

    // 从缓存中获取用户名（同步方法，不请求接口）
    public getCachedUserName(): string {
        return localStorage.getItem(currentServiceName + 'UserName') || ''
    }

}

export const authManager = AuthManager.getInstance()
