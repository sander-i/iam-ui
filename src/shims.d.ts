// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

declare module 'vue-cookies' {
    export interface VueCookies {
      set(key: string, value: any, expire?: string): boolean;
      get<T = unknown>(key: string): T | null;
      remove(key: string): boolean;
    }
    const cookies: VueCookies;
    export default cookies;
  }

// skywalking-client-js 未提供类型声明（仓库内无 @types 包）
declare module 'skywalking-client-js' {
    export interface SkyWalkingRegisterOptions {
        collector: string;
        service: string;
        serviceVersion?: string;
        pagePath?: string;
        jsErrors?: boolean;
        apiErrors?: boolean;
        resourceErrors?: boolean;
        detailMode?: boolean;
        enableSPA?: boolean;
        [key: string]: unknown;
    }
    const ClientMonitor: {
        register(options: SkyWalkingRegisterOptions): void
    }
    export default ClientMonitor
}