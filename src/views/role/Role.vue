<script setup lang="ts">
import SearchBox from '../../components/layout/SearchBox.vue';
import DataTable from '../../components/layout/DataTable.vue';
import EditDialog from '../../components/layout/EditDialog.vue';
import DetailDialog from '../../components/layout/DetailDialog.vue';

import { onMounted, ref, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import { getRoleOrgs, assignRoleOrgs } from '@/request/apis/role-api';
import httpRequest from '@/request';
import { searchFields, formFields, customColumns, fixedActionColumn, dialogProps } from './role.init';
import { useRoleState, useRoleActions } from './role.config';

// 状态管理
const state = useRoleState();

const {
    handleSearch,
    handleReset,
    fetchData,
    handleAdd,
    handleEdit,
    handleView,
    handleDelete,
    handlePageChange,
    handleFormSubmit,
    handleSelectionChange,
    batchActions
} = useRoleActions(state);

// ===== 自定义组织数据范围（data_scope=5） =====
const orgDialogVisible = ref(false);
const orgSaving = ref(false);
const orgRoleId = ref<string | number | null>(null);
const orgRoleName = ref('');
const orgTree = ref<any[]>([]);
const orgCheckedIds = ref<(string | number)[]>([]);
const orgTreeRef = ref();
// 组织树或已授权数据加载失败时禁止保存，避免全量替换把现有授权清空
const orgLoadFailed = ref(false);

const buildOrgTree = (list: any[]) => {
    const map: Record<string, any> = {};
    const roots: any[] = [];
    // 雪花 ID 以字符串返回（json-bigint storeAsString），Number() 会丢精度并让不同组织撞成同一 node-key
    list.forEach((o) => { map[String(o.id)] = { value: String(o.id), label: o.name, children: [] }; });
    list.forEach((o) => {
        const node = map[String(o.id)];
        const pid = String(o.parentId ?? 0);
        if (pid === '0' || !map[pid]) roots.push(node);
        else map[pid].children.push(node);
    });
    return roots;
};

const openOrgDialog = async (row: any) => {
    orgRoleId.value = row.id;
    orgRoleName.value = row.name;
    orgLoadFailed.value = false;
    try {
        const res: any = await httpRequest({ url: '/iam/api/v1/orgs', method: 'get' } as any);
        orgTree.value = buildOrgTree(Array.isArray(res?.data) ? res.data : []);
    } catch { orgTree.value = []; orgLoadFailed.value = true; }
    try {
        const r2: any = await getRoleOrgs(row.id);
        orgCheckedIds.value = Array.isArray(r2?.data) ? r2.data.map(String) : [];
    } catch { orgCheckedIds.value = []; orgLoadFailed.value = true; }
    orgDialogVisible.value = true;
    // 弹窗不销毁、树只初始化一次 default-checked-keys，切换角色时会残留上一个角色的勾选，
    // 因此打开后主动 setCheckedKeys 覆盖。
    await nextTick();
    orgTreeRef.value?.setCheckedKeys(orgCheckedIds.value);
};

const saveOrgAssign = async () => {
    if (!orgRoleId.value) return;
    // 组织树或已授权数据没加载成功时，树上的勾选不代表真实状态，
    // 全量替换会把角色现有授权全部撤销，必须阻断保存。
    if (orgLoadFailed.value || !orgTreeRef.value || (orgTree.value.length === 0 && orgCheckedIds.value.length > 0)) {
        ElMessage.error('组织数据加载失败，无法保存');
        return;
    }
    // assignRoleOrgs 是全量替换：直接以树当前勾选为准，不能再并入旧的 orgCheckedIds，
    // 否则用户取消勾选的组织会被悄悄加回去，永远无法撤销授权。
    const checked = orgTreeRef.value ? orgTreeRef.value.getCheckedKeys() : [];
    orgSaving.value = true;
    try {
        await assignRoleOrgs(orgRoleId.value, checked as (string | number)[]);
        ElMessage.success('保存成功');
        orgDialogVisible.value = false;
    } catch (e: any) {
        ElMessage.error(e?.response?.data?.message || '保存失败');
    } finally { orgSaving.value = false; }
};

onMounted(() => {
    fetchData()
})
</script>

<template>
    <div class="page-container">
        <SearchBox :initial-values="{ status: 1 }" :fields="searchFields" @search="handleSearch" @reset="handleReset"
            @toggle-advanced="state.isAdvanced.value = $event" />

        <DataTable :columns="customColumns" :fixedActionColumn="fixedActionColumn" :data="state.tableData.value" :permissions="{ add: 'auth:role:create', edit: 'auth:role:update', delete: 'auth:role:delete' }"
            :loading="state.loading.value" :showBatchActions="{ visible: true, actions: batchActions }" :pagination="state.pagination"
            @add="handleAdd" @edit="handleEdit" @view="handleView" @delete="handleDelete"
            :customActionColumn="[{ label: '自定义组织', visible: (row) => row.dataScope === 5, actionType: 'primary', permission: 'auth:role:update', handler: openOrgDialog }]"
            @page-change="handlePageChange"
            @selection-change="handleSelectionChange" />

        <EditDialog v-model="state.showEditDialog.value" :fields="formFields" :form-data="state.currentEditData"
            :mode="state.editMode.value" @submit="handleFormSubmit"  v-bind="dialogProps" />

        <DetailDialog v-model="state.showDetailDialog.value" :fields="formFields"
            :detail-data="state.currentDetailData.value" />
        <!-- 自定义组织数据范围（data_scope=5） -->
        <el-dialog v-model="orgDialogVisible" :title="'自定义组织 - '+orgRoleName" width="520px" class="app-form-dialog">
            <el-tree ref="orgTreeRef" :data="orgTree" show-checkbox node-key="value" check-strictly
                :default-checked-keys="orgCheckedIds" :props="{ label: 'label', children: 'children' }"
                default-expand-all :style="{ maxHeight: '380px', overflow: 'auto' }" />
            <template #footer>
                <div class="dialog-footer">
                    <el-button @click="orgDialogVisible = false">取消</el-button>
                    <el-button type="primary" :loading="orgSaving" @click="saveOrgAssign">保存</el-button>
                </div>
            </template>
        </el-dialog>
    </div>
</template>

<style scoped src="@/assets/styles/role/role.scss"></style>