// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { UnifiedFieldConfig, FixedActionConfig } from '@/types/field-config.types';

export const searchFields: UnifiedFieldConfig[] = [
  { type: 'input', prop: 'keyword', label: '关键词', placeholder: '请输入关键词', span: 4, showLabel: true, advanced: false },
  { type: 'input', prop: 'name', label: '菜单名称', placeholder: '请输入菜单名称', span: 4, showLabel: true, advanced: false },
  {
    type: 'select', prop: 'status', label: '状态', span: 3, showLabel: true, advanced: true, clearable: false,
    options: [{ label: '启用', value: 1 }, { label: '禁用', value: 0 }],
    validator: (value: string) => { if (value === '') throw new Error('请选择状态') }
  }
];

export const formFields: UnifiedFieldConfig[] = [
  { prop: 'id', label: 'ID', type: 'input', defaultValue: '', visibleIn: ['edit', 'view'], disabledWhenEdit: true },
  { prop: 'parentId', label: '上级ID', type: 'input', placeholder: '0 为根节点' },
  {
    prop: 'type', label: '资源类型', type: 'select', required: true,
    options: [
      { label: '目录', value: 1 },
      { label: '菜单', value: 2 },
      { label: '按钮', value: 3 },
      { label: 'API', value: 4 },
      { label: '数据权限', value: 5 }
    ], defaultValue: 2
  },
  { prop: 'name', label: '名称', type: 'input', required: true },
  { prop: 'code', label: '资源标识', type: 'input', placeholder: '如 res:menu:list' },
  { prop: 'path', label: '前端路由', type: 'input' },
  { prop: 'component', label: '前端组件', type: 'input' },
  { prop: 'icon', label: '图标', type: 'input' },
  { prop: 'sort', label: '排序', type: 'number', defaultValue: 0 },
  {
    prop: 'visible', label: '是否可见', type: 'select',
    options: [{ label: '隐藏', value: 0 }, { label: '可见', value: 1 }], defaultValue: 1
  },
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
  { prop: 'name', label: '名称', width: 120 },
  { prop: 'code', label: '资源标识', width: 170 },
  { prop: 'path', label: '前端路由', width: 150 },
  { prop: 'component', label: '前端组件', width: 200 },
  { prop: 'sort', label: '排序', width: 70 },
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