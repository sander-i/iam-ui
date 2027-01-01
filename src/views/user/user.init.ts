// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { UnifiedFieldConfig, FixedActionConfig } from '@/types/field-config.types';

export const searchFields: UnifiedFieldConfig[] = [
  { type: 'input', prop: 'keyword', label: '关键词', placeholder: '请输入关键词', span: 4, showLabel: true, advanced: false },
  { type: 'input', prop: 'realName', label: '姓名', placeholder: '请输入姓名', span: 4, showLabel: true, advanced: false },
  {
    type: 'select', prop: 'status', label: '状态', span: 3, showLabel: true, advanced: true, clearable: false,
    options: [{ label: '启用', value: 1 }, { label: '禁用', value: 0 }],
    validator: (value: string) => { if (value === '') throw new Error('请选择状态') }
  }
];

export const formFields: UnifiedFieldConfig[] = [
  { prop: 'id', label: 'ID', type: 'input', defaultValue: '', visibleIn: ['edit', 'view'], disabledWhenEdit: true },
  { prop: 'userNo', label: '工号', type: 'input', placeholder: '全局唯一，留空自动生成' },
  { prop: 'realName', label: '姓名', type: 'input', required: true },
  { prop: 'mobile', label: '手机号', type: 'input', placeholder: '请输入手机号' },
  { prop: 'email', label: '邮箱', type: 'input', placeholder: '请输入邮箱' },
  { prop: 'orgId', label: '所属组织', type: 'select', clearable: true, placeholder: '未分配组织', options: [] },
  {
    prop: 'status', label: '状态', type: 'select',
    options: [{ label: '启用', value: 1 }, { label: '禁用', value: 0 }], defaultValue: 1
  }
];

export const customColumns: UnifiedFieldConfig[] = [
  { prop: 'id', label: '编号', hiddenIn: ['list'] },
  { prop: 'userNo', label: '工号', width: 140 },
  { prop: 'realName', label: '姓名', width: 120 },
  { prop: 'orgId', label: '所属组织', width: 140 },
  { prop: 'mobile', label: '手机号', width: 140 },
  { prop: 'email', label: '邮箱', width: 200 },
  {
    prop: 'status', label: '状态', dataType: 'status', width: 90,
    options: [{ label: '禁用', value: 0 }, { label: '启用', value: 1 }]
  },
  { prop: 'createTime', label: '创建时间', width: 180, type: 'date' },
  { prop: 'updateTime', label: '更新时间', width: 180, type: 'date' }
];

export const fixedActionColumn: FixedActionConfig = {
  view: true,
  edit: { visible: true },
  delete: { visible: true }
};


/** 弹窗表单统一宽度与 label */
export const dialogProps = {
  dialogWidth: '560px',
  labelWidth: '110px',
}