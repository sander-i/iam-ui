<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { authManager } from '@/auth/auth-manager'
import { authConfig } from '@/auth/auth-config'
import { authRouter } from '@/auth/auth-router'
import { ssoAuth } from '@/auth/sso-auth'
import { createSsoLogin } from '@/sso-web'
import { runtimeString } from '@/config/runtime'

const router = useRouter()
const route = useRoute()

const authMode = authConfig().authMode
const isMock = authMode === 'mock'
const isAm = authMode === 'am'
const isSso = authMode === 'sso'

const activeTab = ref<'login' | 'register'>('login')
const submitting = ref(false)

/**
 * am 模式自助注册开关。
 * 关闭原因：iam-ui 是管理端，注册产出的是 DEFAULT_MEMBER 账号，随后被路由守卫的
 * ensureAdmin() 拦到 /unauthorized，用户能注册但进不去。后端若改为给新用户分配可访问
 * IAM 控制台的角色，把这里改成 true 即可恢复（postAmRegister / registerWithAm 实现保留）。
 * sso 模式的注册由 SSO 平台负责，不受此开关影响。
 */
const SHOW_AM_REGISTER = false

const loginFormRef = ref<FormInstance>()
const registerFormRef = ref<FormInstance>()

const loginForm = reactive({ account: '', password: '' })
const registerForm = reactive({ username: '', password: '', confirmPassword: '' })

// 登录表单规则：am 模式与后端 LoginReq 校验一致；mock 模式任意账号密码可登录
const accountRules = computed<FormRules>(() => {
    if (isAm) {
        return {
            account: [
                { required: true, message: '请输入账号', trigger: 'blur' },
                { min: 4, max: 20, message: '账号长度为 4-20 位', trigger: 'blur' },
            ],
            password: [
                { required: true, message: '请输入密码', trigger: 'blur' },
                // {
                //     pattern: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,20}$/,
                //     message: '密码需包含字母和数字，长度 8-20 位',
                //     trigger: 'blur',
                // },
            ],
        }
    }
    return {
        account: [{ required: true, message: '请输入账号', trigger: 'blur' }],
        password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
    }
})

const registerRules: FormRules = {
    username: [
        { required: true, message: '请输入用户名', trigger: 'blur' },
        { min: 4, max: 20, message: '用户名长度为 4-20 位', trigger: 'blur' },
    ],
    password: [
        { required: true, message: '请输入密码', trigger: 'blur' },
        // {
        //     pattern: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,20}$/,
        //     message: '密码需包含字母和数字，长度 8-20 位',
        //     trigger: 'blur',
        // },
    ],
    confirmPassword: [
        { required: true, message: '请再次输入密码', trigger: 'blur' },
        {
            validator: (_rule, value, callback) => {
                if (value !== registerForm.password) {
                    callback(new Error('两次输入的密码不一致'))
                } else {
                    callback()
                }
            },
            trigger: 'blur',
        },
    ],
}


const modeTitle = computed(() => {
    if (isSso) return 'SSO 登录'
    if (isAm) return 'AM 后台登录'
    return '本地模拟登录（mock）'
})

const modeDesc = computed(() => {
    if (isSso) return '当前为 sso 模式：会话失效时优先静默重登（无跳转），也可在站内弹窗或跳转统一登录。'
    if (isAm) return SHOW_AM_REGISTER
        ? '使用 AM 后台账号密码登录，无账号可点击「注册」创建。'
        : '使用 AM 后台账号密码登录。账号由管理员分配。'
    return 'mock 模式下任意账号密码均可登录，不校验后端。'
})

const doRedirect = () => {
    const redirectPath = (route.query.redirect as string) || '/'
    router.replace(redirectPath)
}


const silentFailed = ref(false)

// 站内弹窗登录：走同源 /sso 代理（dev 由 vite proxy、prod 由 nginx 转发），
// 避免硬编码 :8443 跨域直连导致生产环境 404/跨站 cookie 写不进去。
// 基础路径优先级：/app-config.js 运行时配置 > VITE_API_SSO_BASE > /sso。
const SSO_BASE = runtimeString(
    'ssoBasePath',
    import.meta.env.VITE_API_SSO_BASE as string | undefined,
    '/sso'
)
const SSO_LOGIN_ENDPOINT = runtimeString(
    'ssoLoginEndpoint',
    import.meta.env.VITE_SSO_LOGIN_ENDPOINT as string | undefined,
    `${SSO_BASE}/kisso/token/login`
)

const ssoLogin = createSsoLogin({
    endpoint: SSO_LOGIN_ENDPOINT,
    auth: ssoAuth,
    onSuccess: doRedirect
})

// sso 模式：静默重登优先（SSO 会话仍在则无跳转重建会话）；失败展示站内弹窗/跳转两个入口
onMounted(async () => {
    if (!isSso) return
    try {
        if (await ssoAuth.silentLogin()) {
            doRedirect()
            return
        }
    } catch (e) {
        console.warn('[sso] login 页静默重登异常', e)
    }
    silentFailed.value = true
})

const goSsoLogin = () => {
    const redirectPath = (route.query.redirect as string) || '/'
    authRouter().redirectToSso(redirectPath)
}

onUnmounted(() => {
    ssoLogin.destroy()
})

const handleLogin = async () => {
    if (!loginFormRef.value) return
    const valid = await loginFormRef.value.validate().catch(() => false)
    if (!valid) return

    submitting.value = true
    try {
        if (isMock) {
            authManager.mockLogin(loginForm.account, loginForm.password)
            // 权限 store 的同步统一由 authManager.syncPermissionStore() 在路由守卫中完成，
            // 三种登录模式（含 sso / 注册）共用，视图层不再各自刷新。
            ElMessage.success('模拟登录成功（mock 模式）')
            doRedirect()
            return
        }
        if (isAm) {
            const result = await authManager.loginWithAm(loginForm.account, loginForm.password)
            if (result.success) {
                ElMessage.success('登录成功')
                doRedirect()
            } else {
                ElMessage.error(result.message || '登录失败')
            }
            return
        }
    } finally {
        submitting.value = false
    }
}

const handleRegister = async () => {
    // 入口已隐藏（SHOW_AM_REGISTER=false），此处兜底防止未来误触或被直接调用
    if (!isAm || !SHOW_AM_REGISTER) return
    if (!registerFormRef.value) return
    const valid = await registerFormRef.value.validate().catch(() => false)
    if (!valid) return

    submitting.value = true
    try {
        const result = await authManager.registerWithAm(registerForm.username, registerForm.password)
        if (result.success) {
            ElMessage.success('注册成功，已自动登录')
            doRedirect()
        } else {
            ElMessage.error(result.message || '注册失败')
        }
    } finally {
        submitting.value = false
    }
}
</script>

<template>
    <div class="login-page">
        <el-card class="login-card">
            <h2 class="title">用户管理平台</h2>
            <el-alert
                type="info"
                :closable="false"
                show-icon
                :title="modeTitle"
                :description="modeDesc"
                class="mode-alert"
            />
            <div v-if="isSso" class="sso-fallback">
                <p v-if="!silentFailed" class="sso-tip">正在校验登录态…</p>
                <template v-else>
                    <p class="sso-tip">SSO 会话已失效，请选择登录方式：</p>
                    <el-button type="primary" class="submit-btn" @click="ssoLogin.open()">
                        账号密码登录（站内弹窗）
                    </el-button>
                    <el-button class="submit-btn go-sso-btn" @click="goSsoLogin">
                        前往统一登录
                    </el-button>
                </template>
            </div>
            <el-tabs v-else v-model="activeTab" class="login-tabs">
                <el-tab-pane label="登录" name="login">
                    <el-form
                        ref="loginFormRef"
                        :model="loginForm"
                        :rules="accountRules"
                        label-position="top"
                        @submit.prevent="handleLogin"
                    >
                        <el-form-item label="账号" prop="account">
                            <el-input
                                v-model="loginForm.account"
                                placeholder="请输入账号"
                                clearable
                                @keyup.enter="handleLogin"
                            />
                        </el-form-item>
                        <el-form-item label="密码" prop="password">
                            <el-input
                                v-model="loginForm.password"
                                type="password"
                                show-password
                                placeholder="请输入密码"
                                @keyup.enter="handleLogin"
                            />
                        </el-form-item>
                        <el-button type="primary" class="submit-btn" :loading="submitting" @click="handleLogin">
                            登 录
                        </el-button>
                    </el-form>
                </el-tab-pane>
                <el-tab-pane v-if="isAm && SHOW_AM_REGISTER" label="注册" name="register">
                    <el-form
                        ref="registerFormRef"
                        :model="registerForm"
                        :rules="registerRules"
                        label-position="top"
                        @submit.prevent="handleRegister"
                    >
                        <el-form-item label="用户名" prop="username">
                            <el-input
                                v-model="registerForm.username"
                                placeholder="用户名（4-20 位）"
                                clearable
                            />
                        </el-form-item>
                        <el-form-item label="密码" prop="password">
                            <el-input
                                v-model="registerForm.password"
                                type="password"
                                show-password
                                placeholder="密码需包含字母和数字（8-20 位）"
                            />
                        </el-form-item>
                        <el-form-item label="确认密码" prop="confirmPassword">
                            <el-input
                                v-model="registerForm.confirmPassword"
                                type="password"
                                show-password
                                placeholder="请再次输入密码"
                                @keyup.enter="handleRegister"
                            />
                        </el-form-item>
                        <el-button type="primary" class="submit-btn" :loading="submitting" @click="handleRegister">
                            注 册
                        </el-button>
                    </el-form>
                </el-tab-pane>
            </el-tabs>
        </el-card>
    </div>
</template>

<style scoped>
.login-page {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    background: #f5f7fa;
}

.login-card {
    width: 420px;
}

.title {
    margin: 0 0 16px;
    text-align: center;
}

.mode-alert {
    margin-bottom: 8px;
}

.login-tabs {
    margin-top: 8px;
}

.submit-btn {
    width: 100%;
}

.sso-fallback {
    margin-top: 8px;
    text-align: center;
}

.sso-tip {
    margin: 0 0 12px;
    color: #606266;
}

.go-sso-btn {
    margin: 12px 0 0;
}
</style>
