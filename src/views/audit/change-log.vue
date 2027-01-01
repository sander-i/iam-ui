<template>
  <div class="page-section">
  <el-card shadow="never">
    <template #header>
      <div class="head"><span class="card-title">授权变更日志</span>
        <el-button type="primary" plain v-permission="'audit:change:export'" @click="onExport">导出</el-button>
      </div>
    </template>
    <el-table :data="rows" stripe v-loading="loading">
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="operatorId" label="操作人ID" width="100" />
      <el-table-column prop="targetType" label="目标类型" width="100" />
      <el-table-column prop="targetId" label="目标ID" width="100" />
      <el-table-column prop="changeType" label="变更类型" width="100" />
      <el-table-column prop="beforeJson" label="变更前" show-overflow-tooltip />
      <el-table-column prop="afterJson" label="变更后" show-overflow-tooltip />
      <el-table-column prop="createTime" label="创建时间" width="180" />
      <el-table-column label="操作" width="90" fixed="right">
        <template #default="{ row }">
          <!-- 只读查看类动作统一用 info，与 DataTable 的「查看」同色 -->
          <el-button link type="info" v-permission="'audit:change:detail'" @click="openDetail(row)">详情</el-button>
        </template>
      </el-table-column>
    </el-table>
    <div class="pagination">
      <el-pagination background layout="total, sizes, prev, pager, next, jumper" :total="total"
        v-model:current-page="page" v-model:page-size="size" @current-change="load" @size-change="onSize" />
    </div>

    <el-dialog v-model="detailVisible" title="授权变更日志详情" width="720px" top="6vh" class="app-detail-dialog">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="ID">{{ detail.id }}</el-descriptions-item>
        <el-descriptions-item label="平台ID">{{ detail.platformId }}</el-descriptions-item>
        <el-descriptions-item label="操作人ID">{{ detail.operatorId }}</el-descriptions-item>
        <el-descriptions-item label="目标类型">{{ detail.targetType }}</el-descriptions-item>
        <el-descriptions-item label="目标ID">{{ detail.targetId }}</el-descriptions-item>
        <el-descriptions-item label="变更类型">{{ detail.changeType }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ detail.createTime }}</el-descriptions-item>
      </el-descriptions>
      <div class="json-block"><b>变更前</b><pre>{{ pretty(detail.beforeJson) }}</pre></div>
      <div class="json-block"><b>变更后</b><pre>{{ pretty(detail.afterJson) }}</pre></div>
    </el-dialog>
  </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import httpRequest from '@/request'
import { downloadFile } from '@/utils/download'

const rows = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const size = ref(20)
const loading = ref(false)
const detailVisible = ref(false)
const detail = ref<any>({})

const pretty = (v: any) => {
  if (v == null || v === '') return '-'
  try { return JSON.stringify(JSON.parse(v), null, 2) } catch { return String(v) }
}

const load = async () => {
  loading.value = true
  try {
    const res: any = await httpRequest({ url: '/iam/api/v1/audit/change', method: 'get', params: { page: page.value, size: size.value } })
    rows.value = res?.data?.list ?? []
    total.value = res?.data?.total ?? 0
  } finally { loading.value = false }
}
const onSize = () => { page.value = 1; load() }
const openDetail = (row: any) => { detail.value = row; detailVisible.value = true }
const onExport = async () => {
  try { await downloadFile('/iam/api/v1/audit/change/export', 'change-log.csv') }
  catch (e: any) { ElMessage.error(e?.message || '导出失败') }
}
onMounted(load)
</script>
<style scoped>
.head { display: flex; justify-content: space-between; align-items: center; }
.pagination { padding: 16px 0; display: flex; justify-content: flex-end; }
.json-block { margin-top: 12px; }
.json-block pre { background:var(--ds-color-bg); padding:10px; border-radius:4px; max-height:200px; overflow:auto; margin:6px 0 0; }
</style>
