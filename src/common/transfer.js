// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import {onMounted, onUnmounted} from 'vue';

export const createTransfer = () => {
    const listeners = {};
    const on = (event, callback) => {
        (listeners[event] || (listeners[event] = [])).push(callback);
    };
    const emit = (event, ...args) => {
        listeners[event]?.forEach((callback) => callback(...args));
    };
    onMounted(() => {
        emit('mounted');
    });
    onUnmounted(() => {
        emit('unmounted');
    });
    return {on, emit};
};