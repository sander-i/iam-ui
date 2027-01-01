<template>
    <el-dialog v-model="visible" :title="title" width="60%" top="5vh" destroy-on-close>
      <div v-loading="loading" class="detail-container">
        <template v-if="detailData">
          <el-descriptions :column="2" border class="prevent-label-selection">
            <template v-for="(item, key) in displayFields" :key="key">
              <el-descriptions-item :label="item.label">
                <!-- 密码字段特殊处理 -->
                <div v-if="item.dataType === 'pwd'" class="password-field">
                  <span class="value-display">
                    {{ getPasswordDisplay(item) }}
                  </span>
                  <el-icon class="eye-icon" @click="togglePasswordDisplay(item.prop)">
                        <View v-show="showPasswordMap[item.prop]" />
                        <Hide v-show="!showPasswordMap[item.prop]" />
                    </el-icon>
                </div>
                <!-- 其他字段处理保持不变 -->
                <template v-else-if="item.slot">
                  <slot :name="item.slot" :data="detailData" />
                </template>
                <span v-else>
                  {{ formatFieldValue(key, item) }}
                </span>
              </el-descriptions-item>
            </template>
          </el-descriptions>
        </template>
        <div v-else class="empty-tip">
          <el-empty description="暂无详细信息" />
        </div>
      </div>
      <template #footer>
        <div class="dialog-footer">
        <el-button @click="visible = false">关 闭</el-button>
        </div>
      </template>
    </el-dialog>
  </template>
<script setup lang="ts">
import { computed, defineProps, defineEmits } from 'vue'
import type { DetailDialogProps } from '@/types/field-config.types';
import { useDetailDialog } from './detail-dialog.composables'

const props = defineProps<DetailDialogProps>()
const emit = defineEmits(['update:modelValue'])

const { 
    visible, 
    showPasswordMap,
    displayFields, 
    formatFieldValue,
    togglePasswordDisplay,
    getPasswordDisplay 
} = useDetailDialog(props, emit)
const loading = computed(() => props.loading || false)
</script>
<style scoped src="@/assets/styles/components/layout/detail-dialog.scss"></style>