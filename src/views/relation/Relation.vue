<template>
  <div class="page-container">
    <el-card shadow="never">
      <template #header>
        <div class="header">
          <span class="title">{{ mode === 'user' ? '用户关联角色' : '角色关联用户' }}</span>
          <el-button type="primary" @click="load">刷新</el-button>
        </div>
      </template>
      <el-table :data="rows" v-loading="loading" border stripe>
        <template v-if="mode === 'user'">
          <el-table-column label="用户" width="220">
            <template #default="{ row }">{{ userName(row.userId) }}</template>
          </el-table-column>
          <el-table-column label="角色" min-width="220">
            <template #default="{ row }">{{ roleName(row.roleId) }}</template>
          </el-table-column>
        </template>
        <template v-else>
          <el-table-column label="角色" width="220">
            <template #default="{ row }">{{ roleName(row.roleId) }}</template>
          </el-table-column>
          <el-table-column label="用户" min-width="220">
            <template #default="{ row }">{{ userName(row.userId) }}</template>
          </el-table-column>
        </template>
        <el-table-column prop="createTime" label="创建时间" width="190" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useRoute } from 'vue-router'
import httpRequest from '@/request'

const route = useRoute()
// /userRelRole 与 /roleRelUser 共用本组件，Vue Router 会复用实例而不重新挂载，
// 因此 mode 必须按路由实时推导，不能只在 setup 里读一次。
const mode = ref(String(route.meta.relationMode ?? 'user'))

const rows = ref<any[]>([])
const users = ref<any[]>([])
const roles = ref<any[]>([])
const loading = ref(false)

const userName = (id: any) => {
  const u = users.value.find(x => String(x.id) === String(id))
  return u ? (u.realName || u.userNo || String(id)) : (id ?? '-')
}
const roleName = (id: any) => {
  const r = roles.value.find(x => String(x.id) === String(id))
  return r ? (r.name + ' (' + r.code + ')') : (id ?? '-')
}

// 请求序号：只有最新一次请求允许写入，避免快速切换路由时旧响应覆盖新数据
let requestSeq = 0

const load = async () => {
  const seq = ++requestSeq
  loading.value = true
  try {
    const [u, r, rel] = await Promise.all([
      httpRequest({ url: '/iam/api/v1/users', method: 'get', params: { page: 1, size: 1000 } } as any),
      httpRequest({ url: '/iam/api/v1/roles', method: 'get', params: { page: 1, size: 1000 } } as any),
      httpRequest({ url: '/iam/api/v1/userRole/' + (mode.value === 'user' ? 'userRelRole' : 'roleRelUser'), method: 'post', data: {} } as any),
    ])
    if (seq !== requestSeq) return
    users.value = (u as any)?.data?.list ?? []
    roles.value = (r as any)?.data?.list ?? []
    rows.value = (rel as any)?.data?.list ?? []
  } catch (e: any) {
    if (seq === requestSeq) {
      ElMessage.error(e?.response?.data?.message || e?.message || '加载失败')
    }
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}
// 两个路由共用实例：路径变化时更新 mode、清空旧数据并重新加载（首次进入也由此触发）
watch(() => route.path, () => {
  mode.value = String(route.meta.relationMode ?? 'user')
  rows.value = []
  load()
}, { immediate: true })
</script>

<style scoped>
/* 内边距统一由全局 page.scss 的 .page-container 提供（15px），
   此处不再覆写——覆写会让本页与其他列表页差 5px，卡片底边对不齐。 */
</style>
