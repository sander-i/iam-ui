// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { reactive, ref } from 'vue';

interface FontConfig {
    color: string;
}

export function useAppConfig() {
    const fontConfig = reactive<FontConfig>({
        color: 'rgba(0, 0, 0, .1)'
    });

    const currentUser = ref("");

    return {
        fontConfig,
        currentUser
    };
}