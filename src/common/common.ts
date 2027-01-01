// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

export function clearEntity(entity: any) {
    try {
        for (const key in entity) {
            delete entity[key];
        }
    } catch (e) {
        console.error(e);
        return false;
    }
    return true;
}