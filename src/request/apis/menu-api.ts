// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import httpRequest from '../index';

// 后端无独立菜单控制器：菜单/目录即 iam_resource（type=1 目录 / 2 菜单），
// CRUD 统一走 ResourceController /api/v1/resources；菜单树走 MenuTreeController /api/v1/menu/tree。
export function getMenuTree(param?: any) {
  return httpRequest({
    url: '/iam/api/v1/menu/tree',
    method: 'get',
    params: param,
  } as any);
}

export function listMenus(param?: any) {
  return httpRequest({
    url: '/iam/api/v1/resources',
    method: 'get',
    params: param,
  } as any);
}

export function createMenu(menuForm: any) {
  return httpRequest({
    url: '/iam/api/v1/resources',
    method: 'post',
    data: menuForm,
  } as any);
}

export function updateMenu(id: number | string, menuForm: any) {
  return httpRequest({
    url: `/iam/api/v1/resources/${id}`,
    method: 'put',
    data: menuForm,
  } as any);
}

export function updateMenuStatus(id: number | string, status: number) {
  return httpRequest({
    url: `/iam/api/v1/resources/${id}`,
    method: 'put',
    data: { status },
  } as any);
}

export function deleteMenu(id: number | string) {
  return httpRequest({
    url: `/iam/api/v1/resources/${id}`,
    method: 'delete',
  } as any);
}

export function getMenuDetail(id: number | string) {
  return httpRequest({
    url: `/iam/api/v1/resources/${id}`,
    method: 'get',
  } as any);
}

export function getAllMenus() {
  return httpRequest({
    url: '/iam/api/v1/resources',
    method: 'get',
  } as any);
}
