// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { effectScope, watchEffect, type Directive, type DirectiveBinding } from 'vue'
import { hasPermission } from '@/store/permission'

/**
 * v-permission 指令：无权限时隐藏元素（§5 步骤 3）。
 * 用法：<el-button v-permission="'idm:user:create'">新增</el-button>
 *
 * 权限码是异步加载的（登录 / 平台切换后才有值），挂载时往往还是空集合；
 * 一次性「移除节点」会让按钮永久消失。这里用独立 effectScope 跟踪
 * usePermissionStore().codes / superAdmin，权限变化时自动重判。
 */
type ScopeEl = HTMLElement & {
  __vPermissionScope?: ReturnType<typeof effectScope>
  __vPermissionCode?: string
  __vPermissionDisplay?: string
}

function toggle(el: ScopeEl) {
  const code = el.__vPermissionCode
  const allowed = !code || hasPermission(code)
  el.style.display = allowed ? (el.__vPermissionDisplay ?? '') : 'none'
}

export const permission: Directive = {
  mounted(el: ScopeEl, binding: DirectiveBinding) {
    el.__vPermissionDisplay = el.style.display || ''
    el.__vPermissionCode = binding.value as string | undefined
    const scope = effectScope(true)
    scope.run(() => watchEffect(() => toggle(el)))
    el.__vPermissionScope = scope
  },
  // 绑定值本身变化时（v-permission="xxx" 的表达式改了）更新权限码
  updated(el: ScopeEl, binding: DirectiveBinding) {
    const code = binding.value as string | undefined
    if (code !== el.__vPermissionCode) {
      el.__vPermissionCode = code
      toggle(el)
    }
  },
  unmounted(el: ScopeEl) {
    el.__vPermissionScope?.stop()
    delete el.__vPermissionScope
  },
}
