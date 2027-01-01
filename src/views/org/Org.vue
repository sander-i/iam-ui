<template>
  <div class="page-container">
    <el-card shadow="never">
      <template #header>
        <div class="header">
          <span class="title">组织管理</span>
          <el-button type="primary" v-permission="'idm:org:create'" @click="openAdd">新增组织</el-button>
        </div>
      </template>
      <el-table :data="tree" row-key="id" default-expand-all border v-loading="loading"
        :tree-props="{ children: 'children' }">
        <el-table-column prop="name" label="组织名称" min-width="240" />
        <el-table-column prop="sort" label="排序" width="80" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'">{{ row.status === 1 ? '启用' : '禁用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180">
          <template #default="{ row }">
            <el-button link type="primary" @click="openUsers(row)">人员</el-button>
          <el-button link type="primary" v-permission="'idm:org:update'" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" v-permission="'idm:org:delete'" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="editing ? '编辑组织' : '新增组织'" width="520px" class="app-form-dialog">
      <el-form :model="form" label-width="100px">
        <el-form-item label="上级组织">
          <el-tree-select v-model="form.parentId" :data="parentTree" check-strictly default-expand-all
            :render-after-expand="false" style="width:100%" placeholder="根组织" clearable />
        </el-form-item>
        <el-form-item label="组织名称" required>
          <el-input v-model="form.name" placeholder="请输入组织名称" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" style="width:100%">
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
      <div class="dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit">提交</el-button>
      </div>
      </template>
    </el-dialog>
    <!-- 组织下人员 -->
    <el-dialog v-model="usersVisible" :title="'组织人员 - '+(usersRow?.name||'')" width="560px" class="app-form-dialog">
            <div style="margin-bottom:12px">
        <el-button type="primary" size="small" v-permission="'idm:user:update'" @click="openAssign">关联用户</el-button>
      </div>
      <el-table :data="orgUsers" v-loading="usersLoading" size="small" max-height="380">
        <el-table-column prop="realName" label="姓名" min-width="110" />
        <el-table-column prop="userNo" label="工号" width="120" />
        <el-table-column prop="mobile" label="手机号" width="140" />
      </el-table>
      <el-empty v-if="!usersLoading && !orgUsers.length" description="该组织暂无人员" :image-size="70" />
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="usersVisible = false">关闭</el-button>
        </div>
      </template>
    </el-dialog>
    <!-- 关联用户 -->
    <el-dialog v-model="assignVisible" title="关联用户" width="440px" class="app-form-dialog">
      <el-form label-width="80px">
        <el-form-item label="用户">
          <el-select v-model="assignUserId" filterable placeholder="选择要关联的用户" style="width:100%">
            <el-option v-for="u in assignCandidates" :key="u.id" :label="orgUserLabel(u)" :value="u.id" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="assignVisible = false">取消</el-button>
          <el-button type="primary" :loading="assignSaving" @click="saveAssign">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import httpRequest from '@/request'

const flat = ref<any[]>([])
const tree = ref<any[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const saving = ref(false)
const editing = ref(false)
const editingId = ref('')

const form = reactive({ parentId: 0, name: '', sort: 0, status: 1 })

// 上级组织候选：排除自身及子孙（防成环）
const parentTree = ref<any[]>([])
const buildParentTree = (list: any[], excludeId: string) => {
  const map: Record<string, any> = {}
  const roots: any[] = []
  list.forEach(o => { map[String(o.id)] = { value: Number(o.id), label: o.name, children: [] } })
  list.forEach(o => {
    const node = map[String(o.id)]
    const pid = String(o.parentId ?? 0)
    // 排除自身：否则编辑时上级组织下拉里会出现自己，选中后 parentId 指向自身形成环
    if (String(o.id) === excludeId) return
    // 排除直接子节点：其整棵子树因挂在不入树的父节点上而不可达
    if (pid === excludeId) return
    if (pid === '0' || !map[pid]) roots.push(node)
    else map[pid].children.push(node)
  })
  // 清理：若父节点被排除，把其子孙提升逻辑交给后端校验；这里仅防直接成环
  const prune = (nodes: any[]) => nodes.filter(n => {
    n.children = prune(n.children)
    return true
  })
  return prune(roots)
}

const buildTree = (list: any[]) => {
  const map: Record<string, any> = {}
  const roots: any[] = []
  list.forEach(o => { map[String(o.id)] = { ...o, children: [] } })
  list.forEach(o => {
    const node = map[String(o.id)]
    const pid = String(o.parentId ?? 0)
    if (pid === '0' || !map[pid]) roots.push(node)
    else map[pid].children.push(node)
  })
  return roots
}

const load = async () => {
  loading.value = true
  try {
    const res: any = await httpRequest({ url: '/iam/api/v1/orgs', method: 'get' } as any)
    flat.value = Array.isArray(res?.data) ? res.data : []
    tree.value = buildTree(flat.value)
    rebuildParentTree()
  } finally {
    loading.value = false
  }
}

/** 上级组织候选树：编辑时需排除自身及其后代，避免形成环 */
const rebuildParentTree = () => {
  parentTree.value = [{ value: 0, label: '根组织', children: buildParentTree(flat.value, editing.value ? editingId.value : '') }]
}

const openAdd = () => {
  editing.value = false
  editingId.value = ''
  Object.assign(form, { parentId: 0, name: '', sort: 0, status: 1 })
  rebuildParentTree()
  dialogVisible.value = true
}

const openEdit = (row: any) => {
  editing.value = true
  editingId.value = String(row.id)
  Object.assign(form, { parentId: Number(row.parentId ?? 0), name: row.name, sort: row.sort ?? 0, status: row.status ?? 1 })
  // editingId 刚更新，必须重建候选树，否则排除的是上一次编辑的节点（首次为空），
  // 允许把自身/后代选作上级从而形成环。
  rebuildParentTree()
  dialogVisible.value = true
}

const submit = async () => {
  if (!form.name) { ElMessage.warning('请填写组织名称'); return }
  saving.value = true
  try {
    if (editing.value) {
      await httpRequest({ url: '/iam/api/v1/orgs/' + editingId.value, method: 'put', data: { ...form } } as any)
      ElMessage.success('保存成功')
    } else {
      await httpRequest({ url: '/iam/api/v1/orgs', method: 'post', data: { ...form } } as any)
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    load()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '提交失败')
  } finally {
    saving.value = false
  }
}

const remove = async (row: any) => {
  try {
    await ElMessageBox.confirm('确认删除组织 ' + row.name + '？', '警告', { type: 'warning' })
  } catch { return }
  try {
    await httpRequest({ url: '/iam/api/v1/orgs/' + row.id, method: 'delete' } as any)
    ElMessage.success('删除成功')
    load()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '删除失败')
  }
}
// ===== 组织下人员 =====
const usersVisible = ref(false)
const usersLoading = ref(false)
const usersRow = ref<any>(null)
const orgUsers = ref<any[]>([])

const openUsers = async (row: any) => {
  usersRow.value = row
  usersVisible.value = true
  usersLoading.value = true
  try {
    const res: any = await httpRequest({ url: '/iam/api/v1/users', method: 'get', params: { page: 1, size: 100, orgId: row.id } } as any)
    orgUsers.value = res?.data?.list || []
  } catch {
    orgUsers.value = []
  } finally {
    usersLoading.value = false
  }
}
const orgUserLabel = (u: any) => (u.realName || u.userNo || u.id) + (u.userNo ? '（' + u.userNo + '）' : '')
const assignVisible = ref(false)
const assignSaving = ref(false)
const assignUserId = ref<any>(null)
const assignCandidates = ref<any[]>([])

const openAssign = async () => {
  assignVisible.value = true
  assignUserId.value = null
  try {
    const res: any = await httpRequest({ url: '/iam/api/v1/users', method: 'get', params: { page: 1, size: 200 } } as any)
    assignCandidates.value = (res?.data?.list || []).filter((u: any) => u.orgId !== usersRow.value?.id)
  } catch {
    assignCandidates.value = []
  }
}

const saveAssign = async () => {
  if (!assignUserId.value) {
    ElMessage.warning('请选择用户')
    return
  }
  assignSaving.value = true
  try {
    await httpRequest({ url: '/iam/api/v1/users/' + assignUserId.value, method: 'put', data: { orgId: usersRow.value.id } } as any)
    ElMessage.success('关联成功')
    assignVisible.value = false
    openUsers(usersRow.value)
  } catch {
    ElMessage.error('关联失败')
  } finally {
    assignSaving.value = false
  }
}
onMounted(load)
</script>

<style scoped>
/* 内边距统一由全局 page.scss 的 .page-container 提供（15px），
   此处不再覆写——覆写会让本页与其他列表页差 5px，卡片底边对不齐。 */
</style>
