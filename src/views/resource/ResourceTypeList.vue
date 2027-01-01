<template>
  <div class="page-container">
    <el-card shadow="never">
      <template #header>
        <div class="header">
          <span class="title">{{ title }}</span>
          <div>
            <el-button type="primary" v-permission="permPrefix + ':create'" @click="openAdd">新增</el-button>
            <el-button @click="load">刷新</el-button>
          </div>
        </div>
      </template>

      <el-table :data="rows" v-loading="loading" border stripe :max-height="tableMaxHeight">
        <el-table-column prop="name" label="名称" min-width="160" />
        <el-table-column prop="code" label="标识" width="200" />
        <el-table-column v-if="type === 4" prop="apiMethod" label="方法" width="90" />
        <el-table-column v-if="type === 4" prop="apiPath" label="接口路径" min-width="220" />
        <el-table-column prop="sort" label="排序" width="80" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'">{{ row.status === 1 ? '启用' : '禁用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" v-permission="permPrefix + ':update'" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" v-permission="permPrefix + ':delete'" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination background layout="total, sizes, prev, pager, next, jumper" :total="total"
          v-model:current-page="page" v-model:page-size="size" @current-change="load" @size-change="onSize" />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="(editing ? '编辑' : '新增') + title" width="520px" class="app-form-dialog">
      <el-form :model="form" label-width="110px">
        <el-form-item label="名称" required>
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="标识" required>
          <el-input v-model="form.code" placeholder="如 idm:user:import" />
        </el-form-item>
        <el-form-item label="上级资源ID">
          <el-input v-model="form.parentId" placeholder="0 或所属菜单资源 id" />
        </el-form-item>
        <template v-if="type === 4">
          <el-form-item label="接口方法">
            <el-select v-model="form.apiMethod" style="width:100%" clearable>
              <el-option v-for="m in ['GET','POST','PUT','DELETE','PATCH']" :key="m" :label="m" :value="m" />
            </el-select>
          </el-form-item>
          <el-form-item label="接口路径">
            <el-input v-model="form.apiPath" placeholder="/api/v1/xxx" />
          </el-form-item>
        </template>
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
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'

const tableMaxHeight = Math.max(window.innerHeight - 380, 300)
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import httpRequest from '@/request'

const route = useRoute()
const type = ref(Number(route.meta.resourceType ?? 3))
const title = computed(() => (({ 3: '按钮权限', 4: 'API权限', 5: '数据权限' }) as any)[type.value] ?? '资源')
const permPrefix = computed(() => type.value === 3 ? 'res:button' : type.value === 4 ? 'res:api' : 'res:data')

const rows = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const size = ref(20)
const loading = ref(false)
const dialogVisible = ref(false)
const saving = ref(false)
const editing = ref(false)
const editingId = ref('')

const emptyForm = () => ({ name: '', code: '', parentId: '0', apiMethod: '', apiPath: '', sort: 0, status: 1 })
const form = reactive(emptyForm())

const load = async () => {
  loading.value = true
  try {
    const res: any = await httpRequest({
      url: '/iam/api/v1/resources', method: 'get',
      params: { page: page.value, size: size.value, type: type.value },
    } as any)
    rows.value = res?.data?.list ?? []
    total.value = res?.data?.total ?? 0
  } finally {
    loading.value = false
  }
}
const onSize = () => { page.value = 1; load() }

const openAdd = () => {
  editing.value = false; editingId.value = ''
  Object.assign(form, emptyForm())
  dialogVisible.value = true
}
const openEdit = (row: any) => {
  editing.value = true; editingId.value = String(row.id)
  Object.assign(form, emptyForm(), {
    name: row.name ?? '', code: row.code ?? '',
    parentId: row.parentId != null ? String(row.parentId) : '0',
    apiMethod: row.apiMethod ?? '', apiPath: row.apiPath ?? '',
    sort: row.sort ?? 0, status: row.status ?? 1,
  })
  dialogVisible.value = true
}

const submit = async () => {
  if (!form.name) { ElMessage.warning('请填写名称'); return }
  if (!form.code) { ElMessage.warning('请填写标识'); return }
  saving.value = true
  try {
    const payload = {
      name: form.name, code: form.code,
      parentId: Number(form.parentId || 0),
      apiMethod: form.apiMethod || null, apiPath: form.apiPath || null,
      sort: Number(form.sort ?? 0), status: form.status, type: type.value,
    }
    if (editing.value) {
      await httpRequest({ url: '/iam/api/v1/resources/' + editingId.value, method: 'put', data: payload } as any)
      ElMessage.success('保存成功')
    } else {
      await httpRequest({ url: '/iam/api/v1/resources', method: 'post', data: payload } as any)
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
  try { await ElMessageBox.confirm('确认删除 ' + row.name + '？', '警告', { type: 'warning' }) } catch { return }
  try {
    await httpRequest({ url: '/iam/api/v1/resources/' + row.id, method: 'delete' } as any)
    ElMessage.success('删除成功')
    load()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '删除失败')
  }
}
onMounted(load);
const reload = () => {
  type.value = Number(route.meta.resourceType ?? 3);
  page.value = 1;
  load();
}
watch(() => route.path, reload)
</script>

<style scoped>
/* 内边距与 flex 链统一由全局 page.scss 的 .page-container / :has(.el-table) 提供，
   此处只保留本页特有的分页间距。 */
.pagination { padding: 12px 0 0; display: flex; justify-content: flex-end; flex-shrink: 0; }
</style>
