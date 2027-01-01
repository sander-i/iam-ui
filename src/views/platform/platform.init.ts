// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { UnifiedFieldConfig, FixedActionConfig } from '@/types/field-config.types';

export const searchFields: UnifiedFieldConfig[] = [
  { type: 'input', prop: 'keyword', label: '关键词', placeholder: '请输入关键词', span: 4, showLabel: true, advanced: false },
  { type: 'input', prop: 'name', label: '平台名称', placeholder: '请输入平台名称', span: 4, showLabel: true, advanced: false },
  { type: 'input', prop: 'code', label: '平台编码', placeholder: '请输入平台编码', span: 4, showLabel: true, advanced: false },
  {
    type: 'select', prop: 'status', label: '状态', span: 3, showLabel: true, advanced: true, clearable: false,
    options: [{ label: '启用', value: 1 }, { label: '停用', value: 0 }],
    validator: (value: string) => { if (value === '') throw new Error('请选择状态') }
  }
];

export const formFields: UnifiedFieldConfig[] = [
  { prop: 'id', label: 'ID', type: 'input', defaultValue: '', visibleIn: ['edit', 'view'], disabledWhenEdit: true },
  { prop: 'code', label: '平台编码', type: 'input', required: true, placeholder: '请输入平台编码(唯一)' },
  { prop: 'name', label: '平台名称', type: 'input', required: true, placeholder: '请输入平台名称' },
  {
    prop: 'type', label: '平台类型', type: 'select', required: true,
    options: [{ label: '内置(控制台)', value: 1 }, { label: '被管平台', value: 2 }], defaultValue: 2
  },
  {
    prop: 'syncMode', label: '资源同步方式', type: 'select',
    options: [{ label: '手动', value: 1 }, { label: '定时', value: 2 }, { label: '事件推送', value: 3 }], defaultValue: 1
  },
  { prop: 'remark', label: '备注', type: 'textarea', placeholder: '请输入备注信息' },
  {
    prop: 'status', label: '状态', type: 'select',
    options: [{ label: '启用', value: 1 }, { label: '停用', value: 0 }], defaultValue: 1
  }
];

export const customColumns: UnifiedFieldConfig[] = [
  { prop: 'id', label: '编号', hiddenIn: ['list'] },
  { prop: 'code', label: '平台编码', width: 150 },
  { prop: 'name', label: '平台名称', width: 150 },
  {
    prop: 'type', label: '平台类型', width: 130,
    options: [{ label: '内置(控制台)', value: 1 }, { label: '被管平台', value: 2 }]
  },
  {
    prop: 'syncMode', label: '同步方式', width: 110,
    options: [{ label: '手动', value: 1 }, { label: '定时', value: 2 }, { label: '事件推送', value: 3 }]
  },
  { prop: 'remark', label: '备注' },
  {
    prop: 'status', label: '状态', width: 90,
    options: [{ label: '停用', value: 0 }, { label: '启用', value: 1 }]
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
  dialogWidth: '600px',
  labelWidth: '110px',
}