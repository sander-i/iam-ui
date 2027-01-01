<template>
  <div class="page-section">
  <el-card>
    <template #header>
    <div class="card-header"><span class="card-title">登录趋势</span></div>
    </template>
    <BaseEChart :option="chartOption" :loading="loading" height="360px" style="margin-bottom: 16px" />
    <el-table v-loading="loading" :data="rows" stripe>
      <el-table-column :formatter="dateFmt" prop="date" label="日期" />
      <el-table-column prop="loginCount" label="登录次数" />
      <el-table-column prop="loginFailCount" label="失败次数" />
      <el-table-column prop="loginFailRate" label="失败率(%)" />
    </el-table>
  </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getLoginTrend } from '@/request/apis/dashboard'
import BaseEChart from '@/components/dashboard/EChart.vue'

const rows = ref<any[]>([])
const loading = ref(true)
const dateFmt = (_r: any, _c: any, v: any) => v ?? '-'

const chartOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  legend: { data: ['登录次数', '失败次数'] },
  grid: { left: 40, right: 20, top: 40, bottom: 30 },
  xAxis: { type: 'category', data: rows.value.map(r => r.date) },
  yAxis: { type: 'value', minInterval: 1 },
  series: [
    { name: '登录次数', type: 'line', smooth: true, data: rows.value.map(r => r.loginCount) },
    { name: '失败次数', type: 'line', smooth: true, data: rows.value.map(r => r.loginFailCount) },
  ],
}))
onMounted(async () => {
  try {
  const res: any = await getLoginTrend()
  rows.value = Array.isArray(res) ? res : res?.data ?? []
  } finally {
    loading.value = false
  }
})
</script>
