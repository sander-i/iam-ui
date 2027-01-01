<template>
  <div class="page-section">
  <el-card>
    <template #header>
    <div class="card-header"><span class="card-title">会话时长</span></div>
    </template>
    <BaseEChart :option="chartOption" :loading="loading" height="360px" style="margin-bottom: 16px" />
    <el-table v-loading="loading" :data="rows" stripe>
      <el-table-column :formatter="dateFmt" prop="date" label="日期" />
      <el-table-column prop="sessionCount" label="会话数" />
      <el-table-column prop="avgSessionSeconds" label="平均时长(s)" />
      <el-table-column prop="totalSessionSeconds" label="总时长(s)" />
    </el-table>
  </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getSessionDuration } from '@/request/apis/dashboard'
import BaseEChart from '@/components/dashboard/EChart.vue'

const rows = ref<any[]>([])
const loading = ref(true)

const chartOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  legend: { data: ['平均时长(s)', '会话数'] },
  grid: { left: 40, right: 20, top: 40, bottom: 30 },
  xAxis: { type: 'category', data: rows.value.map(r => r.date) },
  yAxis: [
    { type: 'value', name: '秒', minInterval: 1 },
    { type: 'value', name: '会话数', minInterval: 1 },
  ],
  series: [
    { name: '平均时长(s)', type: 'bar', data: rows.value.map(r => r.avgSessionSeconds) },
    { name: '会话数', type: 'line', yAxisIndex: 1, smooth: true, data: rows.value.map(r => r.sessionCount) },
  ],
}))
const dateFmt = (_r: any, _c: any, v: any) => v ?? '-'
onMounted(async () => {
  try {
  const res: any = await getSessionDuration()
  rows.value = Array.isArray(res) ? res : res?.data ?? []
  } finally {
    loading.value = false
  }
})
</script>
