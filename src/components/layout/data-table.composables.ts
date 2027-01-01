// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { ref, computed } from 'vue'
import { ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'
import type { DataTableProps, BatchActionConfig } from '@/types/field-config.types';
import { shouldShow } from '@/utils/field-utils'

type DataTableEmits = {
    (e: 'add'): void;
    (e: 'delete', id: string): void;
    (e: 'edit', row: any): void;
    (e: 'view', row: any): void;
    (e: 'page-change', current: number, size: number): void;
    (e: 'selection-change', selections: any[]): void;
    (e: 'batch-delete', ids: string[]): void;
};

// 操作处理函数
export function useDataTable(props: DataTableProps, emit: DataTableEmits) {
    const dataTableRef = ref();
    const selectedRows = ref<any[]>([]);
    const mode = 'list';

    // 字段过滤逻辑
    const filteredFields = computed(() =>
        props.columns.filter(field =>
            shouldShow(field, {
                currentMode: mode,
                formData: props.columns,
                sceneMode: 'table'
            })
        )
    )

    const defaultFormatter = (row: any, col: any) => {
        const value = row[col.prop]

        // 优先处理密码类型
        if (col.type === 'password') {
            return value ? '********' : (col.defaultValue || '')
        }

        // 处理空值情况
        if ([null, 'null', undefined, ''].includes(value)) {
            return col.defaultValue ?? ''
        }

        // 处理日期时间类型
        if (col.type === 'date' || col.dataType === 'date') {
            // 格式化日期时间，只显示 YYYY-MM-DD HH:mm:ss 部分
            if (value instanceof Date) {
                return dayjs(value).format('YYYY-MM-DD HH:mm:ss');
            }

            // 处理字符串格式的日期时间
            if (typeof value === 'string') {
                // 处理 ISO 8601 格式的时间字符串，如：2025-05-30T02:50:41.000+00:00
                if (value.includes('T')) {
                    return dayjs(value).format('YYYY-MM-DD HH:mm:ss');
                }
                return value; // 如果不是 ISO 格式，直接返回原值
            }
        }

        // 处理下拉选项类型
        if (col.options && Array.isArray(col.options)) {
            const option = col.options.find((opt: any) => opt.value === value);
            return option ? option.label : value;
        }

        // 处理动态选项类型
        if (col.dynamicOptions && typeof col.dynamicOptions === 'object' && !(col.dynamicOptions instanceof Array)) {
            // 处理 { 1: '启用', 0: '禁用' } 这种形式的动态选项
            if (col.dynamicOptions.hasOwnProperty(value)) {
                return col.dynamicOptions[value];
            }
        }

        // 自定义格式化函数
        return col.formatter?.(value, row) || value
    }

    const advancedFormatter = (row: any, col: any) => {
        switch (col.type) {
            case 'currency':
                return `¥${row[col.prop]}`
            case 'percentage':
                return `${row[col.prop]}%`
            case 'date':
                return dayjs(row[col.prop]).format('YYYY-MM-DD HH:mm:ss')
            default:
                return defaultFormatter(row, col)
        }
    }

    const passwordFormatter = (row: any, col: any) => {
        // 无论是否有值都显示掩码
        return col.default || '********'
    }

    // 勾选变化处理
    const handleSelectionChange = (selection: any) => {
        selectedRows.value = selection;
        emit('selection-change', selection);
    }

    // 条件控制可勾选
    const checkSelectable = (row: any) => {
        return row.status !== 'disabled' // 示例：根据状态控制是否可选
    }

    // 分页变化处理
    const handlePageChange = (current: any) => {
        emit('page-change', current, props.data?.length ?? 0)
    }

    // 新增按钮点击
    const handleAdd = () => {
        emit('add')
    }

    // 批量删除处理
    const handleBatchDelete = () => {
        if (selectedRows.value.length === 0) return
        ElMessageBox.confirm(`确认删除选中的 ${selectedRows.value.length} 条记录？`).then(() => {
            // const ids = selectedRows.value.map(item => {
            //     // 双重校验保证类型安全
            //     if (typeof item !== 'object' || !('id' in item)) {
            //         throw new TypeError('数据项结构异常，缺少必要字段')
            //     }
            //     return item.id
            // })

            emit('batch-delete', selectedRows.value.map(item => item['id']))
        })
    }

    // 工具栏批量操作：统一处理二次确认与选中行入参
    const handleBatchAction = async (action: BatchActionConfig) => {
        const rows = selectedRows.value
        if (!rows.length || !action.handler) return
        if (action.confirm) {
            const content = typeof action.confirm === 'function' ? action.confirm(rows) : action.confirm
            try {
                await ElMessageBox.confirm(content, '提示', { type: 'warning' })
            } catch {
                return
            }
        }
        await action.handler(rows)
    }

    return {
        filteredFields,
        defaultFormatter,
        advancedFormatter,
        passwordFormatter,
        handleSelectionChange,
        checkSelectable,
        handlePageChange,
        handleAdd,
        handleBatchDelete,
        selectedRows,
        handleBatchAction,
    }
}
