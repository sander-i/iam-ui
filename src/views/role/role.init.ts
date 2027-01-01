// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { UnifiedFieldConfig, FixedActionConfig } from '@/types/field-config.types';

export const searchFields: UnifiedFieldConfig[] = [
  { type: 'input', prop: 'keyword', label: '关键词', placeholder: '请输入关键词', span: 4, showLabel: true, advanced: false },
  { type: 'input', prop: 'name', label: '角色名称', placeholder: '请输入角色名称', span: 4, showLabel: true, advanced: false },
  {
    type: 'select', prop: 'status', label: '状态', span: 3, showLabel: true, advanced: true, clearable: false,
    options: [{ label: '启用', value: 1 }, { label: '禁用', value: 0 }],
    validator: (value: string) => { if (value === '') throw new Error('请选择状态') }
  }
];

export const formFields: UnifiedFieldConfig[] = [
  { prop: 'id', label: 'ID', type: 'input', defaultValue: '', visibleIn: ['edit', 'view'], disabledWhenEdit: true },
  { prop: 'code', label: '角色编码', type: 'input', required: true },
  { prop: 'name', label: '角色名称', type: 'input', required: true },
  {
    prop: 'dataScope', label: '数据权限范围', type: 'select',
    options: [
      { label: '全部', value: 1 },
      { label: '本平台', value: 2 },
      { label: '本组织及以下', value: 3 },
      { label: '本人', value: 4 },
      { label: '自定义', value: 5 }
    ], defaultValue: 4
  },
  { prop: 'memo', label: '备注', type: 'textarea' },
  {
    prop: 'status', label: '状态', type: 'select',
    options: [{ label: '启用', value: 1 }, { label: '禁用', value: 0 }], defaultValue: 1
  }
];

export const customColumns: UnifiedFieldConfig[] = [
  { prop: 'id', label: '编号', hiddenIn: ['list'] },
  { prop: 'code', label: '角色编码', width: 140 },
  { prop: 'name', label: '角色名称', width: 140 },
  {
    prop: 'dataScope', label: '数据范围', width: 120,
    options: [
      { label: '全部', value: 1 },
      { label: '本平台', value: 2 },
      { label: '本组织及以下', value: 3 },
      { label: '本人', value: 4 },
      { label: '自定义', value: 5 }
    ]
  },
  { prop: 'memo', label: '备注' },
  {
    prop: 'status', label: '状态', dataType: 'status', width: 90,
    options: [{ label: '禁用', value: 0 }, { label: '启用', value: 1 }]
  },
  { prop: 'createTime', label: '创建时间', width: 180, type: 'date' }
];

export const fixedActionColumn: FixedActionConfig = {
  view: true,
  edit: { visible: true },
  delete: { visible: true }
};


/** 弹窗表单统一宽度与 label */
export const dialogProps = {
  dialogWidth: '520px',
  labelWidth: '110px',
}