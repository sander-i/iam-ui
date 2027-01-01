<template>
    <el-dialog :title="`${mode === 'add' ? '新增' : '编辑'}`" v-model="visible" :width="dialogWidth || '560px'">
        <el-form :model="localForm" :rules="mergedRules" ref="formRef" :label-width="labelWidth || '110px'">
            <template v-for="field in filteredFields" :key="field.prop">
                <el-form-item v-if="shouldRenderComponent(field)" :label="field.label" :prop="field.prop"
                    :rules="mergedRules[field.prop]">
                    <component v-if="isValidComponentType(field.type)" :is="getComponentType(field.type)"
                        v-model="localForm[field.prop]" :readonly="shouldBeReadonly(field, props.mode)"
                        :disabled="shouldBeDisabled(field, props.mode)" v-bind="getComponentProps(field)"
                        :placeholder="field.placeholder">
                        <template v-if="field.options">
                            <el-option v-for="opt in field.options" :key="opt.value" :label="opt.label"
                                :value="opt.value" />
                        </template>
                    </component>
                </el-form-item>
            </template>
        </el-form>
        <template #footer>
            <div class="dialog-footer">
            <el-button @click="visible = false">取消</el-button>
            <el-button type="primary" :loading="loading" @click="submitForm">提交</el-button>
            </div>
        </template>
    </el-dialog>
</template>
<script setup lang="ts">
import { defineProps, defineEmits } from 'vue'
import type { EditDialogProps } from '@/types/field-config.types'
import { getComponentType, isValidComponentType, shouldRenderComponent, shouldBeReadonly, shouldBeDisabled } from '@/utils/field-utils'
import { useEditDialog } from './edit-dialog.composables'

const props = defineProps<EditDialogProps>()

const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void
    (e: 'submit', data: Record<string, any>): void
}>()

const {
    visible,
    localForm,
    formRef,
    filteredFields,
    mergedRules,
    getComponentProps,
    submitForm
} = useEditDialog(props, emit as (event: 'update:modelValue' | 'submit', ...args: any[]) => void)
</script>