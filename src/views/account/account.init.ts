// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { UnifiedFieldConfig, FixedActionConfig } from '@/types/field-config.types';

export const searchFields: UnifiedFieldConfig[] = [
  { type: 'input', prop: 'keyword', label: '关键词', placeholder: '请输入关键词', span: 4, showLabel: true, advanced: false },
  { type: 'input', prop: 'accountName', label: '账号', placeholder: '请输入账号', span: 4, showLabel: true, advanced: false },
  {
    type: 'select', prop: 'status', label: '状态', span: 3, showLabel: true, advanced: true, clearable: false,
    options: [{ label: '启用', value: 1 }, { label: '禁用', value: 0 }],
    validator: (value: string) => { if (value === '') throw new Error('请选择状态') }
  }
];

// 表单字段（新增：关联已有用户；查看：回显关联用户 + 登录信息）
export const formFields: UnifiedFieldConfig[] = [
  { prop: 'id', label: 'ID', type: 'input', defaultValue: '', visibleIn: ['view'], disabledWhenEdit: true },
  { prop: 'accountName', label: '账号', type: 'input', required: true, placeholder: '平台内唯一登录名' },
  { prop: 'userId', label: '关联用户ID', type: 'input', required: true, placeholder: 'iam_user.id' },
  {
    prop: 'password', label: '登录密码', type: 'input', visibleIn: ['add'],
    componentProps: { type: 'password', 'show-password': true }, placeholder: '留空 = 仅 SSO 登录'
  },
  {
    prop: 'status', label: '状态', type: 'select',
    options: [{ label: '启用', value: 1 }, { label: '禁用', value: 0 }], defaultValue: 1
  },
  { prop: 'userName', label: '关联用户', type: 'input', visibleIn: ['view'], disabledWhenEdit: true },
  { prop: 'lastLoginTime', label: '最后登录时间', type: 'date', visibleIn: ['view'] },
  { prop: 'lastLoginIp', label: '最后登录IP', type: 'input', visibleIn: ['view'] }
];

export const customColumns: UnifiedFieldConfig[] = [
  { prop: 'id', label: '编号', hiddenIn: ['list'] },
  { prop: 'userName', label: '关联用户', width: 120, defaultValue: '-' },
  { prop: 'accountName', label: '账号', width: 150 },
  {
    prop: 'status', label: '状态', type: 'select', width: 90,
    options: [{ label: '禁用', value: 0 }, { label: '启用', value: 1 }]
  },
  { prop: 'lastLoginTime', label: '最后登录时间', width: 180, type: 'date' },
  { prop: 'lastLoginIp', label: '最后登录IP', width: 140 },
  { prop: 'createTime', label: '创建时间', width: 180, type: 'date' },
  { prop: 'updateTime', label: '更新时间', width: 180, type: 'date' }
];

export const fixedActionColumn: FixedActionConfig = {
  view: true,
  edit: { visible: false },
  delete: { visible: true }
};


/** 弹窗表单统一宽度与 label */
export const dialogProps = {
  dialogWidth: '560px',
  labelWidth: '110px',
}