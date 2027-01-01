// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

// 重新导出认证 API，兼容 import { xxx } from '@/auth'
export { getVerify, deleteLogout } from './sso'
export { getRoutes, getPermissions, getAdminFlag, ssoCallback, postAmLogin, postAmRegister, getUserName } from './iam'
