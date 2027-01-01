// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { ElMessage } from 'element-plus'

// 节流：同一类型提示在短时间内只展示一次，避免并发请求刷屏
const throttleMs = 5000
let lastNetworkTip = 0
let lastAuthTip = 0

/**
 * 网络层错误提示（如 ECONNREFUSED / 超时）
 * 注意：网络错误不代表未登录，只做提示、不跳转登录页
 */
export const notifyNetworkError = (msg = '网络异常，请检查后端服务是否可用'): void => {
    const now = Date.now()
    if (now - lastNetworkTip < throttleMs) return
    lastNetworkTip = now
    ElMessage.error(msg)
}

/**
 * 认证失效提示（mock 模式后端 401 时用，sso 模式会直接跳转登录页）
 */
export const notifyAuthError = (msg = '登录状态已失效，请重新登录'): void => {
    const now = Date.now()
    if (now - lastAuthTip < throttleMs) return
    lastAuthTip = now
    ElMessage.warning(msg)
}
