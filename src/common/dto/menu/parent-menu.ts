// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

export interface ParentMenu {
    value: string;
    label: string;
    children: ParentMenu[];
}