<template>
  <div class="page-section">
  <el-card>
    <template #header>
    <div class="card-header"><span class="card-title">在线用户</span></div>
    </template>
    <BaseEChart :option="chartOption" :loading="loading" height="320px" style="margin-bottom: 16px" />
    <el-table v-loading="loading" :data="rows" stripe>
      <el-table-column prop="sessionId" label="会话ID" />
      <el-table-column prop="userId" label="用户ID" />
      <el-table-column prop="ip" label="IP" />
      <el-table-column prop="device" label="设备" />
      <el-table-column prop="loginTime" label="登录时间" />
    </el-table>
  </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getOnline } from '@/request/apis/dashboard'
import BaseEChart from '@/components/dashboard/EChart.vue'

const rows = ref<any[]>([])
const loading = ref(true)

const chartOption = computed(() => {
  const byHour = new Map<string, number>()
  for (const r of rows.value) {
    const h = String(r.loginTime ?? '').slice(0, 13) + ':00'
    byHour.set(h, (byHour.get(h) ?? 0) + 1)
  }
  const hours = [...byHour.keys()].sort()
  return {
    tooltip: { trigger: 'axis' },
    grid: { left: 40, right: 20, top: 30, bottom: 30 },
    xAxis: { type: 'category', data: hours },
    yAxis: { type: 'value', minInterval: 1 },
    series: [{ name: '登录会话数', type: 'bar', data: hours.map(h => byHour.get(h)) }],
  }
})
onMounted(async () => {
  try {
  const res: any = await getOnline()
  rows.value = Array.isArray(res) ? res : res?.data ?? []
  } finally {
    loading.value = false
  }
})
</script>
