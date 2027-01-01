<template>
  <div ref="el" :style="{ height, width: '100%' }" />
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import * as echarts from 'echarts/core'
import { LineChart, BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent, DataZoomComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([LineChart, BarChart, GridComponent, TooltipComponent, LegendComponent, DataZoomComponent, CanvasRenderer])

const props = withDefaults(defineProps<{
  option: Record<string, any>
  height?: string
  loading?: boolean
}>(), { height: '360px', loading: false })

const el = ref<HTMLDivElement | null>(null)
let chart: echarts.ECharts | null = null
let ro: ResizeObserver | null = null

function cssVar(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return v || fallback
}

// echarts 不识别 CSS 变量：注入主题色
function resolveTheme(option: Record<string, any>): Record<string, any> {
  const color = cssVar('--el-color-primary', '#409eff')
  const success = cssVar('--el-color-success', '#67c23a')
  const warning = cssVar('--el-color-warning', '#e6a23c')
  const danger = cssVar('--el-color-danger', '#f56c6c')
  const info = cssVar('--el-color-info', '#909399')
  const textColor = cssVar('--el-text-color-primary', '#303133')
  const axisColor = cssVar('--el-text-color-secondary', '#909399')
  const borderColor = cssVar('--el-border-color-light', '#e4e7ed')
  const merged = { color: [color, success, warning, danger, info], textStyle: { color: textColor }, ...option }
  const styleAxes = (axes: any) => {
    for (const a of axes || []) {
      if (!a) continue
      a.axisLine = { lineStyle: { color: borderColor }, ...(a.axisLine || {}) }
      a.axisLabel = { color: axisColor, ...(a.axisLabel || {}) }
      a.splitLine = { lineStyle: { color: borderColor }, ...(a.splitLine || {}) }
    }
  }
  styleAxes(merged.xAxis ? (Array.isArray(merged.xAxis) ? merged.xAxis : [merged.xAxis]) : [])
  styleAxes(merged.yAxis ? (Array.isArray(merged.yAxis) ? merged.yAxis : [merged.yAxis]) : [])
  if (merged.legend) merged.legend.textStyle = { color: textColor, ...(merged.legend.textStyle || {}) }
  return merged
}

function render() {
  if (!chart) return
  chart.setOption(resolveTheme(props.option), { notMerge: true })
}

onMounted(() => {
  if (!el.value) return
  chart = echarts.init(el.value)
  render()
  ro = new ResizeObserver(() => chart && chart.resize())
  ro.observe(el.value)
})

watch(() => props.option, render, { deep: true })

watch(() => props.loading, (v) => {
  if (!chart) return
  if (v) chart.showLoading({ text: '', color: cssVar('--el-color-primary', '#409eff') })
  else chart.hideLoading()
})

onBeforeUnmount(() => {
  ro && ro.disconnect()
  chart && chart.dispose()
  chart = null
})
</script>
