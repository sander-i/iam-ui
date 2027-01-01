<template>
  <div class="page-container">
    <el-card shadow="never">
      <template #header><span class="title">授权管理</span></template>
      <el-tabs v-model="activeTab">
        <!-- 角色 → 资源 -->
        <el-tab-pane label="角色授权" name="role">
          <el-form inline>
            <el-form-item label="角色">
              <el-select v-model="roleId" placeholder="请选择角色" style="width:260px" @change="loadRoleGrants">
                <el-option v-for="r in roles" :key="r.id" :label="r.name + ' (' + r.code + ')'" :value="String(r.id)" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :disabled="!roleId" :loading="saving" v-permission="'auth:assign:grant'" @click="saveRole">保存授权</el-button>
            </el-form-item>
          </el-form>
          <el-tree ref="roleTreeRef" :data="resourceTree" node-key="id" show-checkbox default-expand-all
            :props="{ children: 'children', label: 'name' }" v-loading="loading" style="max-height:520px;overflow:auto">
            <template #default="{ data }">
              <span>
                {{ data.name }}
                <el-tag size="small" :type="typeTag(data.type)" style="margin-left:8px">{{ typeLabel(data.type) }}</el-tag>
                <el-tag size="small" type="info" style="margin-left:4px">{{ data.code }}</el-tag>
              </span>
            </template>
          </el-tree>
        </el-tab-pane>

        <!-- 用户 → 角色 -->
        <el-tab-pane label="用户授权" name="user">
          <el-form inline>
            <el-form-item label="用户">
              <el-select v-model="userId" placeholder="请选择用户" style="width:260px" @change="loadUserGrants">
                <el-option v-for="u in users" :key="u.id" :label="u.realName || u.userNo || u.id" :value="String(u.id)" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :disabled="!userId" :loading="saving" v-permission="'auth:assign:grant'" @click="saveUser">保存授权</el-button>
            </el-form-item>
          </el-form>
          <el-checkbox-group v-model="userRoleIds" v-loading="loading">
            <el-checkbox v-for="r in roles" :key="r.id" :value="String(r.id)" style="display:block;margin:6px 0">
              {{ r.name }} ({{ r.code }})
            </el-checkbox>
          </el-checkbox-group>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import httpRequest from '@/request'

const activeTab = ref('role')
const loading = ref(false)
const saving = ref(false)

const roles = ref<any[]>([])
const users = ref<any[]>([])
const resources = ref<any[]>([])
const resourceTree = ref<any[]>([])

const roleId = ref('')
const userId = ref('')
const roleTreeRef = ref<any>(null)
const userRoleIds = ref<string[]>([])

const TYPE_MAP: Record<number, { label: string; tag: string }> = {
  1: { label: '目录', tag: 'warning' },
  2: { label: '菜单', tag: 'success' },
  3: { label: '按钮', tag: 'danger' },
  4: { label: 'API', tag: 'primary' },
  5: { label: '数据权限', tag: 'info' },
}
const typeLabel = (t?: number) => TYPE_MAP[t ?? 0]?.label || '未知'
const typeTag = (t?: number) => TYPE_MAP[t ?? 0]?.tag || 'info'

const buildTree = (list: any[]) => {
  const map: Record<string, any> = {}
  const roots: any[] = []
  list.forEach(o => { map[String(o.id)] = { ...o, id: String(o.id), children: [] } })
  list.forEach(o => {
    const node = map[String(o.id)]
    const pid = String(o.parentId ?? 0)
    if (pid === '0' || !map[pid]) roots.push(node)
    else map[pid].children.push(node)
  })
  return roots
}

const loadBase = async () => {
  const [r, u, res] = await Promise.all([
    httpRequest({ url: '/iam/api/v1/roles', method: 'get', params: { page: 1, size: 1000 } } as any),
    httpRequest({ url: '/iam/api/v1/users', method: 'get', params: { page: 1, size: 1000 } } as any),
    httpRequest({ url: '/iam/api/v1/resources', method: 'get', params: { page: 1, size: 1000 } } as any),
  ])
  roles.value = (r as any)?.data?.list ?? []
  users.value = (u as any)?.data?.list ?? []
  resources.value = (res as any)?.data?.list ?? []
  resourceTree.value = buildTree(resources.value)
}

const loadRoleGrants = async () => {
  if (!roleId.value) return
  loading.value = true
  try {
    const res: any = await httpRequest({ url: '/iam/api/v1/assignments', method: 'get', params: { targetType: 'role', targetId: roleId.value } } as any)
    const ids = (Array.isArray(res?.data) ? res.data : []).map((v: any) => String(v))
    roleTreeRef.value?.setCheckedKeys(ids, false)
  } finally {
    loading.value = false
  }
}

const loadUserGrants = async () => {
  if (!userId.value) return
  loading.value = true
  try {
    const res: any = await httpRequest({ url: '/iam/api/v1/assignments', method: 'get', params: { targetType: 'user', targetId: userId.value } } as any)
    userRoleIds.value = (Array.isArray(res?.data) ? res.data : []).map((v: any) => String(v))
  } finally {
    loading.value = false
  }
}

const saveRole = async () => {
  saving.value = true
  try {
    // 只保存完全勾选的节点：半选（父节点部分子项被选中）不应落库，
    // 否则下次 setCheckedKeys 会因级联勾选把未授权的后代一并授权出去。
    const checked = roleTreeRef.value?.getCheckedKeys() ?? []
    const objectIds = checked.map((v: any) => Number(v))
    await httpRequest({ url: '/iam/api/v1/assignments', method: 'post', data: { targetType: 'role', targetId: Number(roleId.value), objectIds } } as any)
    ElMessage.success('授权已保存')
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

const saveUser = async () => {
  saving.value = true
  try {
    const objectIds = userRoleIds.value.map(v => Number(v))
    await httpRequest({ url: '/iam/api/v1/assignments', method: 'post', data: { targetType: 'user', targetId: Number(userId.value), objectIds } } as any)
    ElMessage.success('授权已保存')
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

onMounted(loadBase)
</script>

<style scoped>
/* 内边距统一由全局 page.scss 的 .page-container 提供（15px），
   此处不再覆写——覆写会让本页与其他列表页差 5px，卡片底边对不齐。 */
</style>
