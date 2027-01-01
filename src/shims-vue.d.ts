// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { ComponentCustomProperties } from 'vue';
import type VueCookies from 'vue-cookies';

declare module '@vue/runtime-core' {
    interface ComponentCustomProperties {
        $cookies: typeof VueCookies;
        $router: Router;
    }
}

declare global {
    interface Window {
        axios: AxiosInstance;
    }
}