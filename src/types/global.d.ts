// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

declare interface BigInt {
    /** 序列化为字符串 */
    toJSON: () => string
}

declare module 'json-bigint' {
    function JSONBig(options?: {
        storeAsString: boolean
    }): {
        parse: (text: string) => any
        stringify: (value: any) => string
    }
    export = JSONBig
}