// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { ref, watch, watchEffect, computed } from 'vue'
import type { Ref } from 'vue'
import type { ElForm } from 'element-plus'
import { shouldShow } from '../../utils/field-utils'
import type { UnifiedFieldConfig, EditDialogProps } from '../../types/field-config.types';

export const useEditDialog = (
    props: EditDialogProps,
    emit: (event: 'update:modelValue' | 'submit', ...args: any[]) => void
) => {
    // 响应式状态
    const visible = ref(props.modelValue)
    const localForm = ref<Record<string, any>>({})
    const formRef = ref<InstanceType<typeof ElForm>>()

    // 字段过滤逻辑
    const filteredFields = computed(() =>
        props.fields.filter(field =>
            shouldShow(field, {
                currentMode: props.mode,
                formData: localForm.value,
                sceneMode: 'form'
            })
        )
    )

    // 组件属性处理
    const getComponentProps = (field: UnifiedFieldConfig) => ({
        ...field.componentProps,
        ...(props.mode === 'edit' ? field.editProps : {})
    })

    // 验证规则合并
    const mergedRules = computed(() =>
        // props.fields.reduce((rules, field) => {
        //     return buildValidationRules(field, {
        //         currentMode: props.mode ?? 'add',
        //         formData: props.fields,
        //         isFieldHidden: false
        //     })
        // }, {} as Record<string, any>)
        props.fields.reduce((rules, field) => {
            const isDisabled = props.mode === 'edit' &&
                (field.disabledWhenEdit || field.readonlyWhenEdit)

            if (!isDisabled && field.rules) {
                rules[field.prop] = field.rules.filter(rule =>
                    !(isDisabled && rule.required)
                )
            }
            return rules
        }, {} as Record<string, any>)
    )

    // 初始化表单数据
    const initFormData = () => {
        localForm.value = props.fields.reduce((form, field) => {
            const isDisabled = props.mode === 'edit' &&
                (field.disabledWhenEdit || field.readonlyWhenEdit)

            form[field.prop] = isDisabled
                ? props.formData.value[field.prop]
                : props.formData.value[field.prop] ?? field.defaultValue
            return form
        }, {} as Record<string, any>)
    }

    // 表单提交处理
    // todo  props.mode === 'edit' 需要更加精细的控制新增、编辑、查看所展示的字段，以及字段是否只读
    // 对于非当前模式下字段或只读字段进行过滤，对于只读特殊字段加标识进行跳过过滤（ID）
    const submitForm = async () => {
        try {
            await formRef.value?.validate()

            const filteredData = Object.entries(localForm.value).reduce(
                (data, [key, value]) => {
                    const field = props.fields.find(f => f.prop === key)
                    const disabled = shouldShow(field, {
                        currentMode: props.mode,
                        formData: localForm.value,
                        sceneMode: 'form'
                    })

                    if (disabled || field?.required) data[key] = value
                    return data
                }, {} as Record<string, any>
            )

            emit('submit', filteredData)
            visible.value = false
        } catch (error) {
            console.error('表单验证失败:', error)
        }
    }

    // 状态同步
    watch(() => props.modelValue, val => {
        visible.value = val
        val && initFormData()
    })

    watchEffect(() => {
        // if (visible.value) initFormData()
    })

    watch(visible, val => emit('update:modelValue', val))

    return {
        visible,
        localForm,
        formRef,
        filteredFields,
        mergedRules,
        getComponentProps,
        submitForm
    }
}