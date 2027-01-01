// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * SFC 模块声明。
 *
 * 必须是「脚本」级 .d.ts（文件内不能有顶层 import/export），
 * 否则 `declare module '*.vue'` 会被当作模块增强而失效，
 * 所有 `import X from './x.vue'` 都会报 TS2307。
 */
declare module '*.vue' {
    import type { DefineComponent } from 'vue'
    const component: DefineComponent<{}, {}, any>
    export default component
}