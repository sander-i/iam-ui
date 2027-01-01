<template>
  <div class="page-section">
  <el-card>
    <template #header>
    <div class="card-header"><span class="card-title">用户增长</span></div>
    </template>
    <BaseEChart :option="chartOption" :loading="loading" height="360px" style="margin-bottom: 16px" />
    <el-table v-loading="loading" :data="rows" stripe>
      <el-table-column :formatter="dateFmt" prop="date" label="日期" />
      <el-table-column prop="newUsers" label="新增用户" />
      <el-table-column prop="activeUsers" label="活跃用户" />
    </el-table>
  </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getUserGrowth } from '@/request/apis/dashboard'
import BaseEChart from '@/components/dashboard/EChart.vue'

const rows = ref<any[]>([])
const loading = ref(true)

const chartOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  legend: { data: ['活跃用户', '新增用户'] },
  grid: { left: 40, right: 20, top: 40, bottom: 30 },
  xAxis: { type: 'category', data: rows.value.map(r => r.date) },
  yAxis: { type: 'value', minInterval: 1 },
  series: [
    { name: '活跃用户', type: 'line', smooth: true, areaStyle: {}, data: rows.value.map(r => r.activeUsers) },
    { name: '新增用户', type: 'line', smooth: true, areaStyle: {}, data: rows.value.map(r => r.newUsers) },
  ],
}))
const dateFmt = (_r: any, _c: any, v: any) => v ?? '-'
onMounted(async () => {
  try {
  const res: any = await getUserGrowth()
  rows.value = Array.isArray(res) ? res : res?.data ?? []
  } finally {
    loading.value = false
  }
})
</script>
