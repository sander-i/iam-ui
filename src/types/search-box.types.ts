// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

export type SearchBoxEvents = {
    onSearch: (params: Record<string, any>) => void
    onReset: () => void
    onToggleAdvanced: (isAdvanced: boolean) => void
}