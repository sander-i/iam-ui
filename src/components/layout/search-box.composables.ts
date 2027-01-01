// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import {
    computed,
    ref,
    reactive,
    watch,
    onMounted,
    toRaw
} from 'vue'
import type { ComputedRef } from 'vue'
import type { FormInstance } from "element-plus"
import type { ValidationRule, UnifiedFieldConfig, SearchBoxProps } from '../../types/field-config.types';
import { isPromise } from '../../utils/field-utils'

export function useSearchBox(props: SearchBoxProps, emit: (event: string, ...args: any[]) => void) {
    const getDefaultValue = (type?: string) => {
        switch (type) {
            case 'select': return ''
            case 'daterange': return []
            default: return ''
        }
    }
    const initBasicParams = () => {
        const params: Record<string, any> = {};
        props.fields
            .filter((f): f is UnifiedFieldConfig & { prop: string } => !f.advanced && !!f.prop)
            .forEach(f => {
                params[f.prop] = f.defaultValue ?? getDefaultValue(f.type);
            });
        return params;
    };
    const initAdvancedParams = () => {
        const params: Record<string, any> = {}
        props.fields
            .filter((f): f is UnifiedFieldConfig & { prop: string } => !!f.advanced && !!f.prop)
            .forEach(f => {
                params[f.prop] = f.defaultValue ?? getDefaultValue(f.type)
            })
        return params
    }
    // 响应式状态
    const isAdvanced = ref(false)
    const basicParams = reactive(initBasicParams())
    const basicFormRef = ref<FormInstance>()
    const advancedFormRef = ref<FormInstance>()
    const advancedParams = reactive(initAdvancedParams())
    // const typeValidators = reactive({
    //     mobile: { pattern: /^1[3-9]\d{9}$/ },
    //     email: { type: 'email' },
    //     idCard: { pattern: /(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/ },
    //     url: { type: 'url' },
    //     number: { type: 'number' }
    // })

    // 计算属性
    const formRules: ComputedRef<Record<string, any[]>> = computed(() => {
        const rules: Record<string, any[]> = {}
        props.fields.forEach(field => {
            if (!field.prop) return
            rules[field.prop] = [
                ...(field.rules || []),
                ...generateAutoRules(field)
            ]
        })
        return rules
    })

    const basicFields = computed(() => props.fields.filter(f => !f.advanced))
    const advancedFields = computed(() => props.fields.filter(f => f.advanced))

    // 方法
    const generateAutoRules = (field: UnifiedFieldConfig) => {
        const rules: ValidationRule[] = [];

        // 必填规则
        if (field.required) {
            rules.push({
                required: true,
                message: `${field.label}不能为空`,
                trigger: field.validateTrigger || 'blur'
            });
        }

        // 数据类型校验规则
        if (field.dataType) {
            const validatorConfig = {
                mobile: { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确' },
                email: { type: 'email', message: '邮箱格式不正确' },
                idCard: { pattern: /(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/, message: '身份证格式不正确' },
                url: { type: 'url', message: 'URL格式不正确' },
                number: { type: 'number', message: '必须为数字' }
            } as const;

            const validator = validatorConfig[field.dataType as keyof typeof validatorConfig];
            if (validator) {
                rules.push({ ...validator, trigger: field.validateTrigger || 'blur' });
            }
        }

        // 自定义校验器
        if (field.validator) {
            const validator = field.validator;
            rules.push({
                validator: (rule, value, callback) => {
                    try {
                        const result = validator(value, callback);

                        // 处理同步返回的 boolean
                        if (typeof result === 'boolean') {
                            return callback(result ? undefined : new Error('验证失败'));
                        }

                        // 安全检查 Promise
                        if (result && isPromise(result)) {
                            result
                                .then(() => callback())
                                .catch(err => callback(
                                    err instanceof Error ? err : new Error(String(err))
                                ));
                        }
                    } catch (e) {
                        callback(e instanceof Error ? e : new Error(String(e)));
                    }
                },
                trigger: field.validateTrigger || 'blur'
            });
        }

        return rules;
    };

    const syncInitialValues = () => {
        const values = props.initialValues || {}
        Object.keys(basicParams).forEach(k => basicParams[k] = values[k] ?? basicParams[k])
        Object.keys(advancedParams).forEach(k => advancedParams[k] = values[k] ?? advancedParams[k])
    }

    // 事件处理
    const toggleAdvanced = () => {
        isAdvanced.value = !isAdvanced.value
        emit('toggle-advanced', isAdvanced.value)
        if (!isAdvanced.value) emitSearch()
    }

    const emitSearch = () => {
        const params = cleanParams({
            ...toRaw(basicParams),
            ...(isAdvanced.value ? toRaw(advancedParams) : {})
        })
        emit('search', params)
    }

    const handleReset = () => {
        Object.assign(basicParams, initBasicParams())
        Object.assign(advancedParams, initAdvancedParams())
        emit('reset')
    }

    const handleFieldBlur = (field: UnifiedFieldConfig) => {
        if (field.validateTrigger !== 'blur') return

        validateField(field);
    }

    const handleFieldChange = (field: UnifiedFieldConfig) => {
        if (field.validateTrigger !== 'change') return

        validateField(field);
    }

    const validateField = (field: UnifiedFieldConfig) => {
        try {
            if (basicFormRef.value) {
                basicFormRef.value.validateField(field.prop).catch(error => {
                    console.error('字段验证失败:', error)
                })
            }
            if (isAdvanced.value && advancedFormRef.value) {
                advancedFormRef.value.validateField(field.prop).catch(error => {
                    console.error('字段验证失败:', error)
                })
            }
        } catch (error) {
            console.error('字段验证失败:', error)
        }
    }

    // 工具方法
    const cleanParams = (params: Record<string, any>) => {
        const cleaned = { ...params }
        Object.keys(cleaned).forEach(key => {
            if (cleaned[key] === '' ||
                (Array.isArray(cleaned[key]) && cleaned[key].length === 0)) {
                delete cleaned[key]
            }
        })
        return cleaned
    }

    const getOffset = (fieldCount: number) => {
        const totalSpan = fieldCount * 6
        return Math.max(24 - totalSpan - 1, 0)
    }

    // 生命周期
    onMounted(() => syncInitialValues())

    // Watchers
    watch(() => props.initialValues, syncInitialValues, { deep: true })

    // 开发环境调试
    // if (import.meta.env.DEV) {
    //     watch(formRules, logFormRules)
    // }

    return {
        isAdvanced,
        basicParams,
        advancedParams,
        formRules,
        basicFields,
        advancedFields,
        toggleAdvanced,
        emitSearch,
        handleReset,
        getOffset,
        handleFieldBlur,
        handleFieldChange
    }
}