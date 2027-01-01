<template>
  <div class="page-section">
    <h3 class="page-title">运营概览</h3>
    <el-row :gutter="16">
      <el-col v-for="m in metrics" :key="m.key" :xs="12" :sm="12" :md="8" :lg="6" style="margin-bottom: 16px">
        <el-card shadow="hover" class="metric-card">
          <el-skeleton :loading="overviewLoading" animated :rows="1">
            <template #default>
              <div class="metric">
                <div class="metric-icon" :class="'metric-icon--' + m.tone">
                  <el-icon><component :is="m.icon" /></el-icon>
                </div>
                <div class="metric-info">
                  <div class="label">{{ m.label }}</div>
                  <div class="value">{{ m.value }}</div>
                </div>
              </div>
            </template>
          </el-skeleton>
        </el-card>
      </el-col>
    </el-row>
    <el-row :gutter="16">
      <el-col :xs="24" :lg="12" style="margin-bottom: 16px">
        <el-card shadow="never">
          <template #header>
            <div class="card-header"><span class="card-title">登录趋势（近 7 日）</span></div>
          </template>
          <BaseEChart :option="trendOption" :loading="trendLoading" height="320px" />
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="12" style="margin-bottom: 16px">
        <el-card shadow="never">
          <template #header>
            <div class="card-header"><span class="card-title">用户增长（近 7 日）</span></div>
          </template>
          <BaseEChart :option="growthOption" :loading="growthLoading" height="320px" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { User, UserFilled, CircleCheck, CircleClose, Connection, TrendCharts, Timer } from '@element-plus/icons-vue'
import { getOverview, getLoginTrend, getUserGrowth } from '@/request/apis/dashboard'
import BaseEChart from '@/components/dashboard/EChart.vue'

const data = ref<any>(null)
const trendRows = ref<any[]>([])
const growthRows = ref<any[]>([])
// 三个面板各自维护 loading，某个慢请求不会拖住其余面板的骨架屏
const overviewLoading = ref(true)
const trendLoading = ref(true)
const growthLoading = ref(true)
onMounted(() => {
  // 三个请求相互独立；任一失败只影响自己那块，不会跳过后续图表
  getOverview()
    .then(res => {
      const r: any = res
      data.value = Array.isArray(r) ? r[0] : r?.data ?? r
    })
    .catch(err => console.error('概览加载失败:', err))
    .finally(() => { overviewLoading.value = false })

  getLoginTrend()
    .then(t => {
      const res: any = t
      trendRows.value = Array.isArray(res) ? res : res?.data ?? []
    })
    .catch(err => {
      console.error('登录趋势加载失败:', err)
      trendRows.value = []
    })
    .finally(() => { trendLoading.value = false })

  getUserGrowth()
    .then(g => {
      const res: any = g
      growthRows.value = Array.isArray(res) ? res : res?.data ?? []
    })
    .catch(err => {
      console.error('用户增长加载失败:', err)
      growthRows.value = []
    })
    .finally(() => { growthLoading.value = false })
})

const metrics = computed(() => [
  { key: 'activeUsers', label: '活跃用户', value: data.value?.activeUsers ?? '-', icon: User, tone: 'primary' },
  { key: 'newUsers', label: '新增用户', value: data.value?.newUsers ?? '-', icon: UserFilled, tone: 'success' },
  { key: 'loginCount', label: '登录次数', value: data.value?.loginCount ?? '-', icon: CircleCheck, tone: 'primary' },
  { key: 'loginFailCount', label: '登录失败', value: data.value?.loginFailCount ?? '-', icon: CircleClose, tone: 'danger' },
  { key: 'onlineUsers', label: '在线用户', value: data.value?.onlineUsers ?? '-', icon: Connection, tone: 'success' },
  { key: 'onlinePeak', label: '在线峰值', value: data.value?.onlinePeak ?? '-', icon: TrendCharts, tone: 'warning' },
  { key: 'avgSessionSeconds', label: '平均会话时长(s)', value: data.value?.avgSessionSeconds ?? '-', icon: Timer, tone: 'info' },
])

const trendOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  legend: { data: ['登录次数', '失败次数'] },
  grid: { left: 40, right: 20, top: 40, bottom: 30 },
  xAxis: { type: 'category', data: trendRows.value.map(r => r.date) },
  yAxis: { type: 'value', minInterval: 1 },
  series: [
    { name: '登录次数', type: 'line', smooth: true, data: trendRows.value.map(r => r.loginCount) },
    { name: '失败次数', type: 'line', smooth: true, data: trendRows.value.map(r => r.loginFailCount) },
  ],
}))

const growthOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  legend: { data: ['活跃用户', '新增用户'] },
  grid: { left: 40, right: 20, top: 40, bottom: 30 },
  xAxis: { type: 'category', data: growthRows.value.map(r => r.date) },
  yAxis: { type: 'value', minInterval: 1 },
  series: [
    { name: '活跃用户', type: 'line', smooth: true, areaStyle: {}, data: growthRows.value.map(r => r.activeUsers) },
    { name: '新增用户', type: 'line', smooth: true, areaStyle: {}, data: growthRows.value.map(r => r.newUsers) },
  ],
}))
</script>
