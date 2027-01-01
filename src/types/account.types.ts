// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { AccountForm } from './account.models';

export const isAccountForm = (data: unknown): data is AccountForm => {
    return typeof data === 'object' && data !== null && 'account' in data;
}