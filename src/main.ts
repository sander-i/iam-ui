// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { createApp } from 'vue'
import App from './App.vue'

import ElementPlus from 'element-plus'
import axios from 'axios'
import type { AxiosInstance } from 'axios'
import router from './router/index.ts'
import VueCookies from 'vue-cookies'
import { createI18n } from 'vue-i18n'
// import { createTransfer } from './common/transfer.js'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import { permission } from '@/directives/permission'
import { initSkyWalking } from '@/utils/trace'
import { initTheme } from '@/themes'
// 令牌必须最前；bridge 必须晚于 EP，否则被 EP 的 :root 默认值盖掉
import '@keystone/tokens/tokens.css'
import 'element-plus/dist/index.css'
import '@keystone/adapter-element/element-bridge.css'
import '@/assets/styles/page.scss'

import enUnauthorized from '@/locales/en/unauthorized.json'
import zhUnauthorized from '@/locales/zh/unauthorized.json'

// 开发环境配置
// import '@/utils/authMock.js'

// 扩展 Window 类型
declare global {
    interface Window {
        axios: AxiosInstance;
    }
}

const app = createApp(App)

// 注册 Element Plus 图标
Object.keys(ElementPlusIconsVue).forEach(key => {
    app.component(key, ElementPlusIconsVue[key as keyof typeof ElementPlusIconsVue])
})

const savedLang = localStorage.getItem('lang')
const browserLang = navigator.language.startsWith('zh') ? 'zh' : 'en'
const i18n = createI18n({
    legacy: false, // 必须关闭传统模式
    warnHtmlMessage: false, // 生产环境禁用HTML消息
    escapeParameter: true,  // 自动转义参数
    locale: savedLang || browserLang, // 持久化语言选择
    fallbackLocale: 'en',
    messages: {
        en: {
            unauthorized: enUnauthorized,
            // 其他模块...
        },
        zh: {
            unauthorized: zhUnauthorized,
            // 其他模块...
        }
    },
    datetimeFormats: {
        en: {
            short: {
                year: 'numeric', month: 'short', day: 'numeric'
            }
        },
        zh: {
            short: {
                year: 'numeric', month: 'short', day: 'numeric'
            }
        }
    }
})

// const transfer = useEventTransfer()

// 全局注入
// app.provide('transfer', transfer)
app.provide('$cookies', VueCookies)
app.provide('$router', router)

// 使用插件
app.directive('permission', permission)
app.use(ElementPlus as any)
app.use(router as any)
app.use(i18n as any).provide('i18n', i18n)

// 挂载 axios
window.axios = axios

// 浏览器链路探针：未配置 VITE_SW_COLLECTOR 时内部直接跳过
initSkyWalking()

// 主题运行时：读 ks-theme（与 index.html 防闪脚本同键）→ 写 data-theme/skin/tz 与 CSS 变量
initTheme()

app.mount('#app')
