// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import httpRequest from '../index';
import type {UserRelRoleDTO} from "../../common/dto/user-rel-role-dto";

/**
 * 获取用户关联角色信息
 * @param param 用户关联角色信息
 */
export function postUserRelRoleList(param: UserRelRoleDTO) {
    return httpRequest({
        url: '/iam/api/v1/userRole/userRelRole',
        method: 'post',
        data: param,
    });
}

/**
 * 获取角色关联用户信息
 * @param param 角色关联用户信息
 */
export function postRoleRelUserList(param: UserRelRoleDTO) {
    return httpRequest({
        url: '/iam/api/v1/userRole/roleRelUser',
        method: 'post',
        data: param,
    });
}

/**
 * 用户关联角色关系
 * @param param 用户关联角色表单
 */
export function putUserRelRole(param: UserRelRoleDTO) {
    return httpRequest({
        url: '/iam/api/v1/userRole/userRelRole',
        method: 'put',
        data: param,
    });
}

/**
 * 角色关联用户关系
 * @param param 角色关联用户表单
 */
export function putRoleRelUser(param: UserRelRoleDTO) {
    return httpRequest({
        url: '/iam/api/v1/userRole/roleRelUser',
        method: 'put',
        data: param,
    });
}

