// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

export declare const MOCK_TOKEN: string
export declare const MOCK_PERMISSIONS: string[]

export declare function mockLogin(account?: string, password?: string): void
export declare function mockLogout(): void
export declare function mockVerify(): boolean
