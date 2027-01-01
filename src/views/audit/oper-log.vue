<template>
  <div class="page-section">
  <el-card shadow="never">
    <template #header>
      <div class="head"><span class="card-title">操作日志</span>
        <el-button type="primary" plain v-permission="'audit:oper:export'" @click="onExport">导出</el-button>
      </div>
    </template>
    <el-table :data="rows" stripe v-loading="loading">
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="userId" label="用户ID" width="90" />
      <el-table-column prop="module" label="模块" width="110" />
      <el-table-column prop="action" label="动作" width="120" />
      <el-table-column prop="method" label="方法" width="80" />
      <el-table-column prop="path" label="路径" />
      <el-table-column prop="result" label="结果" width="80" :formatter="resultFmt" />
      <el-table-column prop="costMs" label="耗时(ms)" width="90" />
      <el-table-column prop="ip" label="IP" width="130" />
      <el-table-column prop="operTime" label="操作时间" width="180" />
      <el-table-column label="操作" width="90" fixed="right">
        <template #default="{ row }">
          <!-- 只读查看类动作统一用 info，与 DataTable 的「查看」同色 -->
          <el-button link type="info" v-permission="'audit:oper:detail'" @click="openDetail(row)">详情</el-button>
        </template>
      </el-table-column>
    </el-table>
    <div class="pagination">
      <el-pagination background layout="total, sizes, prev, pager, next, jumper" :total="total"
        v-model:current-page="page" v-model:page-size="size" @current-change="load" @size-change="onSize" />
    </div>

    <el-dialog v-model="detailVisible" title="操作日志详情" width="720px" top="6vh" class="app-detail-dialog">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="ID">{{ detail.id }}</el-descriptions-item>
        <el-descriptions-item label="平台ID">{{ detail.platformId }}</el-descriptions-item>
        <el-descriptions-item label="用户ID">{{ detail.userId }}</el-descriptions-item>
        <el-descriptions-item label="模块">{{ detail.module }}</el-descriptions-item>
        <el-descriptions-item label="动作">{{ detail.action }}</el-descriptions-item>
        <el-descriptions-item label="方法">{{ detail.method }}</el-descriptions-item>
        <el-descriptions-item label="路径">{{ detail.path }}</el-descriptions-item>
        <el-descriptions-item label="结果">{{ resultFmt(null, null, detail.result) }}</el-descriptions-item>
        <el-descriptions-item label="耗时(ms)">{{ detail.costMs }}</el-descriptions-item>
        <el-descriptions-item label="IP">{{ detail.ip }}</el-descriptions-item>
        <el-descriptions-item label="参数">{{ detail.params }}</el-descriptions-item>
        <el-descriptions-item label="操作时间">{{ detail.operTime }}</el-descriptions-item>
      </el-descriptions>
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

const resultFmt = (_r: any, _c: any, v: number) => (v === 1 ? '成功' : '失败')

const load = async () => {
  loading.value = true
  try {
    const res: any = await httpRequest({ url: '/iam/api/v1/audit/oper', method: 'get', params: { page: page.value, size: size.value } })
    rows.value = res?.data?.list ?? []
    total.value = res?.data?.total ?? 0
  } finally { loading.value = false }
}
const onSize = () => { page.value = 1; load() }
const openDetail = (row: any) => { detail.value = row; detailVisible.value = true }
const onExport = async () => {
  try { await downloadFile('/iam/api/v1/audit/oper/export', 'oper-log.csv') }
  catch (e: any) { ElMessage.error(e?.message || '导出失败') }
}
onMounted(load)
</script>
<style scoped>
.head { display: flex; justify-content: space-between; align-items: center; }
.pagination { padding: 16px 0; display: flex; justify-content: flex-end; }
</style>
