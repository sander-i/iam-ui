<template>
    <div class="search-container">
        <!-- 基础搜索表单 -->
        <el-form :model="basicParams" :rules="formRules" class="basic-form">
            <el-row :gutter="20">
                <el-col v-for="(field, index) in basicFields" :key="index" :span="field.span || 6">
                    <el-form-item :label="field.showLabel ? field.label : ''" :prop="field.prop"
                        class="basic-form-item">
                        <el-input v-if="field.type === 'input'" v-model="basicParams[field.prop]"
                            @blur="handleFieldBlur(field)" @change="handleFieldChange(field)"
                            :placeholder="field.placeholder" :clearable="field.clearable ?? true"
                            @keyup.enter="emitSearch">
                        </el-input>
                        <el-select v-else-if="field.type === 'select'" v-model="basicParams[field.prop]"
                            :placeholder="field.placeholder" :clearable="field.clearable ?? true">
                            <el-option v-for="opt in field.options" :key="opt.value" :label="opt.label"
                                :value="opt.value" />
                        </el-select>
                    </el-form-item>
                </el-col>
                <!-- 高级搜索切换按钮 -->
                <el-col :offset="getOffset(basicFields.length)" :span="2" class="toggle-col">
                    <el-form-item label=" ">
                        <el-text v-if="advancedFields.length > 0" class="toggle-col-text" type="primary" tag="p"
                            @click="toggleAdvanced">
                            {{ isAdvanced ? '收起' : '展开' }}
                            <el-icon :class="{ 'rotate-180': isAdvanced }">
                                <ArrowDown />
                            </el-icon>
                        </el-text>
                    </el-form-item>
                </el-col>
            </el-row>
        </el-form>
        <!-- 高级搜索表单 -->
        <el-collapse-transition>
            <div v-show="isAdvanced" class="advanced-form">
                <el-form :model="advancedParams" :rules="formRules">
                    <el-row :gutter="20">
                        <el-col v-for="(field, index) in advancedFields" :key="index" :span="field.span || 8">
                            <el-form-item :label="field.showLabel ? field.label : ''" :prop="field.prop">
                                <el-input v-if="field.type === 'input'" v-model="advancedParams[field.prop]"
                                    :placeholder="field.placeholder" :clearable="field.clearable ?? true"
                                    @blur="handleFieldBlur(field)" @change="handleFieldChange(field)" />
                                <el-select v-else-if="field.type === 'select'" v-model="advancedParams[field.prop]"
                                    :placeholder="field.placeholder" :clearable="field.clearable ?? true">
                                    <el-option v-for="opt in field.options" :key="opt.value" :label="opt.label"
                                        :value="opt.value" />
                                </el-select>
                                <el-date-picker v-else-if="field.type === 'daterange'"
                                    v-model="advancedParams[field.prop]" type="daterange" value-format="YYYY-MM-DD"
                                    range-separator="至" :start-placeholder="field.startPlaceholder || '开始日期'"
                                    :end-placeholder="field.endPlaceholder || '结束日期'" />

                                <slot v-else-if="field.type === 'custom'" :name="`field-${field.prop}`"
                                    v-bind="{ field, model: advancedParams }" />
                            </el-form-item>
                        </el-col>
                    </el-row>
                </el-form>
            </div>
        </el-collapse-transition>
        <div class="action-btns">
            <el-button @click="handleReset">重置</el-button>
            <el-button type="primary" @click="emitSearch">搜索</el-button>
        </div>
    </div>
</template>
<script setup lang="ts">
import { defineProps, defineEmits } from 'vue'
import type { SearchBoxProps } from '@/types/field-config.types';
import { useSearchBox } from './search-box.composables'

const props = defineProps<SearchBoxProps>()
const emit = defineEmits<{
    (e: 'search', params: Record<string, any>): void
    (e: 'reset', initialValues: Record<string, any>): void
    (e: 'toggle-advanced', isExpanded: boolean): void
}>()

const {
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
} = useSearchBox(props, emit as unknown as (e: string, ...args: any[]) => void)
</script>
<style scoped src="@/assets/styles/components/layout/search-box.scss"></style>