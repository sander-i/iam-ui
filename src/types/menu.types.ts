// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * 菜单 VO
 */
export interface MenuVO {
    id?: number;
    pid?: number;
    type?: number;
    name?: string;
    icon?: string;
    routeUrl?: string;
    moduleUrl?: string;
    sort?: number;
    display?: number;
    status?: number;
    authority?: string;
    isCached?: number;
    children?: MenuVO[];
}

/**
 * 菜单 DTO
 */
export interface MenuDTO {
    id?: number;
    pid?: number;
    type: number;
    name: string;
    icon?: string;
    path?: string;
    component?: string;
    sort?: number;
    status?: number;
    isCache?: number;
    isVisible?: number;
}
