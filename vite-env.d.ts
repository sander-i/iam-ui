// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

declare module 'sass-embedded' {
    import type { Options } from 'sass-embedded'
    export * from 'sass-embedded'
    export default function sass(
        options?: Options<'async'>
    ): Promise<import('sass-embedded').CompileResult>
}