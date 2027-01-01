// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { UnifiedFieldConfig, FixedActionConfig } from '@/types/field-config.types';

export const searchFields: UnifiedFieldConfig[] = [
  { type: 'input', prop: 'keyword', label: '关键词', placeholder: '请输入关键词', span: 4, showLabel: true, advanced: false },
  { type: 'input', prop: 'name', label: '权限名称', placeholder: '请输入权限名称', span: 4, showLabel: true, advanced: false },
  { type: 'input', prop: 'code', label: '权限标识', placeholder: '请输入权限标识', span: 4, showLabel: true, advanced: false },
  {
    type: 'select', prop: 'status', label: '状态', span: 3, showLabel: true, advanced: true, clearable: false,
    options: [{ label: '启用', value: 1 }, { label: '禁用', value: 0 }],
    validator: (value: string) => { if (value === '') throw new Error('请选择状态') }
  }
];

export const formFields: UnifiedFieldConfig[] = [
  { prop: 'id', label: 'ID', type: 'input', defaultValue: '', visibleIn: ['edit', 'view'], disabledWhenEdit: true },
  {
    prop: 'type', label: '资源类型', type: 'select', required: true,
    options: [
      { label: '目录', value: 1 },
      { label: '菜单', value: 2 },
      { label: '按钮', value: 3 },
      { label: 'API', value: 4 },
      { label: '数据权限', value: 5 }
    ], defaultValue: 3
  },
  { prop: 'name', label: '权限名称', type: 'input', required: true },
  { prop: 'code', label: '权限标识', type: 'input', required: true, placeholder: '如 res:resource:list' },
  { prop: 'parentId', label: '关联菜单ID', type: 'input', placeholder: '所属菜单资源 id' },
  {
    prop: 'apiMethod', label: '接口方法', type: 'select',
    options: [
      { label: 'GET', value: 'GET' },
      { label: 'POST', value: 'POST' },
      { label: 'PUT', value: 'PUT' },
      { label: 'DELETE', value: 'DELETE' },
      { label: 'PATCH', value: 'PATCH' }
    ]
  },
  { prop: 'apiPath', label: '接口路径', type: 'input' },
  {
    prop: 'status', label: '状态', type: 'select',
    options: [{ label: '启用', value: 1 }, { label: '禁用', value: 0 }], defaultValue: 1
  }
];

export const customColumns: UnifiedFieldConfig[] = [
  { prop: 'id', label: '编号', hiddenIn: ['list'] },
  {
    prop: 'type', label: '类型', width: 90,
    options: [
      { label: '目录', value: 1 },
      { label: '菜单', value: 2 },
      { label: '按钮', value: 3 },
      { label: 'API', value: 4 },
      { label: '数据权限', value: 5 }
    ]
  },
  { prop: 'name', label: '权限名称', width: 180 },
  { prop: 'code', label: '权限标识', width: 180 },
  { prop: 'parentId', label: '关联菜单ID', width: 110 },
  { prop: 'apiMethod', label: '方法', width: 90 },
  { prop: 'apiPath', label: '接口路径', width: 200 },
  {
    prop: 'status', label: '状态', dataType: 'status', width: 80,
    options: [{ label: '禁用', value: 0 }, { label: '启用', value: 1 }]
  }
];

export const fixedActionColumn: FixedActionConfig = {
  view: true,
  edit: { visible: true },
  delete: { visible: true }
};


/** 弹窗表单统一宽度与 label */
export const dialogProps = {
  dialogWidth: '600px',
  labelWidth: '110px',
}