// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { computed, ref, watch, onUnmounted } from 'vue'
import type { UnifiedFieldConfig, DetailDialogProps } from '@/types/field-config.types'
import { ElMessage } from 'element-plus'

/**
 * 增强的字段配置接口，扩展自统一字段配置(UnifiedFieldConfig)
 *
 * 这个接口在基础字段配置上增加了额外的格式化选项和空值显示文本
 */
export interface EnhancedFieldConfig extends UnifiedFieldConfig {
    /**
     * 格式化选项，用于控制日期或数字的显示格式
     *
     * 可以是以下两种类型之一：
     * - Intl.DateTimeFormatOptions: 用于日期时间格式化
     * - Intl.NumberFormatOptions: 用于数字格式化
     *
     * @example
     * // 日期格式示例
     * { year: 'numeric', month: 'long', day: 'numeric' }
     *
     * @example
     * // 数字格式示例
     * { style: 'currency', currency: 'USD' }
     */
    formatOptions?: Intl.DateTimeFormatOptions | Intl.NumberFormatOptions;

    /**
     * 当字段值为空(null/undefined)时显示的替代文本
     *
     * @default '' (默认可能为空字符串，具体取决于实现)
     *
     * @example
     * emptyText: 'N/A' // 空值时显示"N/A"
     */
    emptyText?: string;
}

export const useDetailDialog = (props: DetailDialogProps, emit: any) => {
    const internalLoading = ref(false)
    const visible = ref(props.modelValue)
    // 密码显示状态管理
    const showPasswordMap = ref<Record<string, boolean>>({})
    // 存储定时器引用
    const timerRefs = ref<Record<string, number>>({})
    const timingLength = ref<number>(30000)

    // 清理单个字段的定时器
    const clearTimer = (key: string) => {
        if (timerRefs.value[key]) {
            clearTimeout(timerRefs.value[key])
            delete timerRefs.value[key]
        }
    }

    // 清理所有定时器
    const clearAllTimers = () => {
        Object.values(timerRefs.value).forEach(timerId => clearTimeout(timerId))
        timerRefs.value = {}
    }

    // 自动隐藏逻辑
    watch(showPasswordMap, (newVal, oldVal) => {
        // 处理新增的可见项
        Object.entries(newVal).forEach(([key, isVisible]) => {
            if (isVisible && !oldVal?.[key]) {
                // 先清理已有定时器
                clearTimer(key)
                // 设置新定时器
                timerRefs.value[key] = window.setTimeout(() => {
                    showPasswordMap.value = {
                        ...showPasswordMap.value,
                        [key]: false
                    }
                }, timingLength.value)
            }
        })

        // 处理变为隐藏的项
        Object.keys(oldVal || {}).forEach(key => {
            if (!newVal[key] && oldVal?.[key]) {
                clearTimer(key)
            }
        })
    }, { deep: true })

    // 同步内外显隐状态
    watch(
        () => props.modelValue,
        val => visible.value = val
    )

    watch(visible, val => {
        if (!val) {
            // 关闭时清理所有状态
            clearAllTimers()
            showPasswordMap.value = {}
        }
        emit('update:modelValue', val)
    })

    // 组件卸载时清理
    onUnmounted(() => {
        clearAllTimers()
    })

    const loadData = async () => {
        internalLoading.value = true
        try {
            // ... 数据加载逻辑 ...
        } finally {
            internalLoading.value = false
        }
    }

    // 处理字段显示配置
    const displayFields = computed(() => {
        return props.fields.reduce((acc: Record<string, UnifiedFieldConfig>, field) => {
            acc[field.prop] = {
                prop: field.prop,
                label: field.label,
                type: field.type,
                dataType: field.dataType,
                options: field.options,
                dynamicOptions: field.dynamicOptions,
                formatter: field.formatter,
                nestedKey: field.nestedKey,
                slot: field.slot
            }
            return acc
        }, {})
    })

    // 通用值格式化
    const formatValue = (value: any, config: EnhancedFieldConfig) => {
        if (value === undefined || value === null)
            return config.emptyText || '-'

        switch (config.type) {
            case 'date': {
                // Intl.DateTimeFormat#format 对字符串会做 ToNumber，后端 "2025-05-30T02:50:41"
                // 会变成 NaN 并抛 RangeError: Invalid time value
                // 数值时间戳（毫秒）直接交给 Date，字符串时间戳会解析失败
                const d = value instanceof Date
                    ? value
                    : typeof value === 'number'
                        ? new Date(value)
                        : new Date(String(value).replace(' ', 'T'))
                if (Number.isNaN(d.getTime())) return config.emptyText || '-'
                return new Intl.DateTimeFormat('zh-CN', config.formatOptions).format(d)
            }
            case 'select':
                // 处理下拉选项类型的值显示
                if (config.options && Array.isArray(config.options)) {
                    const option = config.options.find((opt: any) => opt.value === value);
                    return option ? option.label : value;
                }
                // 处理动态选项类型（{ api, labelField, valueField } 配置对象没有索引签名，
                // 这里按字典读取；Object.prototype.hasOwnProperty 避免值名命中原型属性）
                if (config.dynamicOptions && typeof config.dynamicOptions === 'object') {
                    const optionMap = config.dynamicOptions as Record<string, any>
                    if (Object.prototype.hasOwnProperty.call(optionMap, value)) {
                        return optionMap[value];
                    }
                }
                return value.toString();
            case 'currency':
                return new Intl.NumberFormat('zh-CN', {
                    style: 'currency',
                    currency: 'CNY',
                    ...config.formatOptions
                }).format(value)
            default:
                return config.formatter?.(value) || value.toString()
        }
    }

    // 字段值格式化处理
    const formatFieldValue = (key: string, config: UnifiedFieldConfig) => {
        const getNestedValue = (obj: any, path: string) => {
            return path.split('.').reduce((o, p) => o?.[p], obj)
        }

        const rawValue = props.detailData?.[key]
        const value = config.nestedKey
            ? getNestedValue(props.detailData, config.nestedKey)
            : rawValue

        return formatValue(value, config as EnhancedFieldConfig)
    }

    // 切换密码显示状态
    const togglePasswordDisplay = (fieldName: string) => {
        if (!showPasswordMap.value[fieldName]) {
            ElMessage({
                message: '隐私数据仅可查看 ' + (timingLength.value / 1000) + ' 秒',
                type: 'warning',
            })
        }

        showPasswordMap.value = {
            ...showPasswordMap.value,
            [fieldName]: !showPasswordMap.value[fieldName]
        }
    }

    // 获取密码显示内容
    const getPasswordDisplay = (item: UnifiedFieldConfig) => {
        const rawValue = props.detailData?.[item.prop]

        // 显示逻辑优先级：
        // 1. 显示状态开启时显示真实值
        // 2. 配置了默认值显示默认值
        // 3. 无值时显示空字符串
        return showPasswordMap.value[item.prop]
            ? rawValue || ''
            : item.defaultValue || '********'
    }

    return {
        loading: computed(() => props.loading || internalLoading.value),
        visible,
        showPasswordMap,
        displayFields,
        formatFieldValue,
        togglePasswordDisplay,
        getPasswordDisplay
    }
}
