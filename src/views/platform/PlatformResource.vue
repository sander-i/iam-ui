<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import httpRequest from '@/request'
import { downloadFile } from '@/utils/download'

const activeTab = ref('users')
const loading = ref(false)
const syncing = ref(false)
const platforms = ref<any[]>([])
const selectedPlatformId = ref<string>('')

const users = ref<any[]>([])
const roles = ref<any[]>([])
const menus = ref<any[]>([])
const permissions = ref<any[]>([])

// 加入用户
const addUserVisible = ref(false)
const addUserSaving = ref(false)
const globalUsers = ref<any[]>([])
const selectedUserIds = ref<number[]>([])

const typeText = (t: number) => (({ 1: '目录', 2: '菜单', 3: '按钮', 4: 'API', 5: '数据权限' }) as any)[t] ?? t

// 选定平台后，按 X-Platform-Id 覆盖平台上下文（请求级覆盖，不改变全局当前平台）
const platformHeaders = () => ({ 'X-Platform-Id': String(selectedPlatformId.value) })

const loadPlatforms = async () => {
  const res: any = await httpRequest({ url: '/iam/api/v1/platforms', method: 'get', params: { page: 1, size: 200 } } as any)
  platforms.value = res?.data?.list ?? res?.data ?? []
  if (!selectedPlatformId.value && platforms.value.length) {
    selectedPlatformId.value = String(platforms.value[0].id)
  }
}

const loadUsers = async () => {
  const res: any = await httpRequest({ url: '/iam/api/v1/users', method: 'get', params: { page: 1, size: 1000 }, headers: platformHeaders() } as any)
  users.value = res?.data?.list ?? []
}
const loadRoles = async () => {
  const res: any = await httpRequest({ url: '/iam/api/v1/roles', method: 'get', params: { page: 1, size: 1000 }, headers: platformHeaders() } as any)
  roles.value = res?.data?.list ?? []
}
const loadMenus = async () => {
  const res: any = await httpRequest({ url: '/iam/api/v1/menu/tree', method: 'get', headers: platformHeaders() } as any)
  menus.value = Array.isArray(res?.data) ? res.data : []
}
const loadPermissions = async () => {
  const res: any = await httpRequest({ url: '/iam/api/v1/resources', method: 'get', params: { page: 1, size: 1000 }, headers: platformHeaders() } as any)
  permissions.value = res?.data?.list ?? []
}

const refresh = async () => {
  if (!selectedPlatformId.value) return
  loading.value = true
  try {
    if (activeTab.value === 'users') await loadUsers()
    else if (activeTab.value === 'roles') await loadRoles()
    else if (activeTab.value === 'menus') await loadMenus()
    else if (activeTab.value === 'permissions') await loadPermissions()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

// ===== 加入用户 =====
const loadGlobalUsers = async () => {
  const res: any = await httpRequest({ url: '/iam/api/v1/users/global', method: 'get', params: { page: 1, size: 1000 } } as any)
  globalUsers.value = res?.data?.list ?? []
}
const openAddUser = async () => {
  selectedUserIds.value = []
  await loadGlobalUsers()
  addUserVisible.value = true
}
const submitAddUsers = async () => {
  if (!selectedUserIds.value.length) { ElMessage.warning('请选择用户'); return }
  addUserSaving.value = true
  try {
    await httpRequest({ url: '/iam/api/v1/platforms/' + selectedPlatformId.value + '/users', method: 'post', data: selectedUserIds.value } as any)
    ElMessage.success('用户已加入')
    addUserVisible.value = false
    await loadUsers()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '加入失败')
  } finally {
    addUserSaving.value = false
  }
}
const removeUser = async (row: any) => {
  try {
    await ElMessageBox.confirm('确认将用户「' + (row.realName || row.userNo || row.id) + '」移出当前平台？', '警告', { type: 'warning' })
  } catch { return }
  try {
    await httpRequest({ url: '/iam/api/v1/platforms/' + selectedPlatformId.value + '/users', method: 'delete', data: [Number(row.id)] } as any)
    ElMessage.success('已移出')
    await loadUsers()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '移出失败')
  }
}

// 触发同步：把控制台资源定义复制到当前选定平台（按 code 幂等）
const triggerSync = async () => {
  if (!selectedPlatformId.value) { ElMessage.warning('请先选择平台'); return }
  try {
    await ElMessageBox.confirm('将把「IAM 控制台」的资源定义（目录/菜单/按钮/API/数据权限）同步到当前选定平台，已存在的标识会自动跳过。是否继续？', '触发同步', { type: 'warning' })
  } catch { return }
  syncing.value = true
  try {
    const res: any = await httpRequest({
      url: '/iam/api/v1/platform/resource/sync', method: 'post', headers: platformHeaders(),
    } as any)
    const d = res?.data ?? {}
    ElMessage.success('同步完成：新增 ' + (d.created ?? 0) + ' 条，跳过 ' + (d.skipped ?? 0) + ' 条')
    await refresh()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '同步失败')
  } finally {
    syncing.value = false
  }
}

const exportSync = async () => {
  if (!selectedPlatformId.value) { ElMessage.warning('请先选择平台'); return }
  try {
    await downloadFile('/iam/api/v1/platform/resource/sync/export', 'platform-resources-' + selectedPlatformId.value + '.csv', selectedPlatformId.value)
  } catch (e: any) {
    ElMessage.error(e?.message || '导出失败')
  }
}

const onPlatformChange = () => { refresh() }
const onTabChange = () => { refresh() }
onMounted(async () => { await loadPlatforms(); await refresh() })
</script>

<template>
  <div class="page-container platform-resource-container">
    <el-card shadow="never" class="platform-selector">
      <template #header>
        <div class="card-header">
          <span class="title">平台资源同步</span>
          <div class="actions">
            <el-select v-model="selectedPlatformId" placeholder="请选择平台" style="width: 300px" @change="onPlatformChange">
              <el-option v-for="p in platforms" :key="p.id" :label="p.name" :value="String(p.id)">
                <span>{{ p.name }}</span>
                <span style="float:right;color:#8492a6;font-size:13px">{{ p.code }}</span>
              </el-option>
            </el-select>
            <el-button type="primary" :loading="syncing" v-permission="'plat:resource:sync:trigger'" @click="triggerSync">触发同步</el-button>
            <el-button plain v-permission="'plat:resource:sync:export'" @click="exportSync">导出同步结果</el-button>
          </div>
        </div>
      </template>
    </el-card>

    <el-card shadow="never" class="resource-card" v-if="selectedPlatformId">
      <el-tabs v-model="activeTab" @tab-change="onTabChange">
        <el-tab-pane label="用户管理" name="users">
          <div class="tab-toolbar">
            <el-button type="primary" v-permission="'idm:user:assign'" @click="openAddUser">加入用户</el-button>
          </div>
          <el-table :data="users" v-loading="loading" border stripe>
            <el-table-column prop="userNo" label="工号" width="140" />
            <el-table-column prop="realName" label="姓名" width="120" />
            <el-table-column prop="mobile" label="手机号" width="140" />
            <el-table-column prop="email" label="邮箱" min-width="180" />
            <el-table-column label="状态" width="90">
              <template #default="{ row }">
                <el-tag :type="row.status === 1 ? 'success' : 'info'">{{ row.status === 1 ? '启用' : '禁用' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="90" fixed="right">
              <template #default="{ row }">
                <el-button link type="danger" v-permission="'idm:user:assign'" @click="removeUser(row)">移出</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="角色管理" name="roles">
          <el-table :data="roles" v-loading="loading" border stripe>
            <el-table-column prop="code" label="角色编码" width="160" />
            <el-table-column prop="name" label="角色名称" width="150" />
            <el-table-column label="数据范围" width="130">
              <template #default="{ row }">{{ ({1:'全部',2:'本平台',3:'本组织及以下',4:'本人',5:'自定义'} as any)[row.dataScope] ?? '-' }}</template>
            </el-table-column>
            <el-table-column prop="remark" label="备注" min-width="160" />
            <el-table-column label="状态" width="90">
              <template #default="{ row }">
                <el-tag :type="row.status === 1 ? 'success' : 'info'">{{ row.status === 1 ? '启用' : '禁用' }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="菜单管理" name="menus">
          <el-tree :data="menus" v-loading="loading" node-key="id" default-expand-all
            :props="{ children: 'children', label: 'name' }">
            <template #default="{ data }">
              <span class="tree-node">
                <span>{{ data.name }}</span>
                <el-tag size="small" type="info" style="margin-left: 8px">{{ data.path }}</el-tag>
              </span>
            </template>
          </el-tree>
        </el-tab-pane>

        <el-tab-pane label="权限管理" name="permissions">
          <el-table :data="permissions" v-loading="loading" border stripe>
            <el-table-column prop="name" label="权限名称" width="150" />
            <el-table-column prop="code" label="权限标识" width="200" />
            <el-table-column label="类型" width="90">
              <template #default="{ row }"><el-tag size="small">{{ typeText(row.type) }}</el-tag></template>
            </el-table-column>
            <el-table-column prop="apiMethod" label="方法" width="90" />
            <el-table-column prop="apiPath" label="接口路径" min-width="200" />
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-empty v-else description="暂无可访问平台" />

    <!-- 加入用户 -->
    <el-dialog v-model="addUserVisible" title="加入用户" width="760px" top="6vh" class="app-form-dialog">
      <el-form label-width="80px">
        <el-form-item label="用户">
      <el-select v-model="selectedUserIds" multiple filterable collapse-tags collapse-tags-tooltip reserve-keyword
        placeholder="选择要加入当前平台的全局用户（可搜索）" style="width:100%">
        <el-option v-for="u in globalUsers" :key="u.id" :label="(u.realName || u.userNo || u.id) + '（' + (u.userNo || u.id) + '）'" :value="Number(u.id)" />
      </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="addUserVisible = false">取消</el-button>
          <el-button type="primary" :loading="addUserSaving" @click="submitAddUsers">加入</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.platform-resource-container { display: flex; flex-direction: column; height: 90vh; }
.platform-selector { flex-shrink: 0; margin-bottom: 16px; }
.resource-card { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.resource-card :deep(.el-card__body) { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
.resource-card :deep(.el-tabs) { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.resource-card :deep(.el-tabs__header) { flex-shrink: 0; }
.resource-card :deep(.el-tabs__content) { flex: 1; min-height: 0; overflow: auto; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.actions { display: flex; gap: 10px; align-items: center; }
.title { font-size: 16px; font-weight: bold; color: #303133; }
.tree-node { display: flex; align-items: center; }
.tab-toolbar { margin-bottom: 12px; }
</style>
