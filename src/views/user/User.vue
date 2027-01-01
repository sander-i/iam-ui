<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import httpRequest from '@/request';
import SearchBox from '../../components/layout/SearchBox.vue';
import DataTable from '../../components/layout/DataTable.vue';
import EditDialog from '../../components/layout/EditDialog.vue';
import DetailDialog from '../../components/layout/DetailDialog.vue';

import { searchFields, formFields, customColumns, fixedActionColumn, dialogProps } from './user.init';
import { useUserState, useUserActions } from './user.config';

// 状态管理
const state = useUserState();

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
} = useUserActions(state);

// ===== 组织选项（所属组织下拉） =====
const orgOptions = ref<{ label: string; value: string | number }[]>([]);
const loadOrgOptions = async () => {
    try {
        const res: any = await httpRequest({ url: '/iam/api/v1/orgs', method: 'get' } as any);
        // 雪花 ID 以字符串返回，Number() 会丢精度
        orgOptions.value = (Array.isArray(res?.data) ? res.data : []).map((o: any) => ({ label: o.name, value: String(o.id) }));
        const f: any = formFields.find((x: any) => x.prop === 'orgId');
        if (f) f.options = orgOptions.value;
    } catch { /* 组织接口失败不阻塞页面 */ }
};
loadOrgOptions();

// ===== 分配平台 =====
const platformDialogVisible = ref(false);
const platformList = ref<any[]>([]);
const selectedPlatformIds = ref<(string | number)[]>([]);
const platformAssignUserId = ref('');
const platformSaving = ref(false);

const loadPlatforms = async () => {
    const res: any = await httpRequest({ url: '/iam/api/v1/platforms', method: 'get', params: { page: 1, size: 200 } } as any);
    platformList.value = res?.data?.list ?? [];
};

const openPlatformAssign = async (row: any) => {
    platformAssignUserId.value = String(row.id);
    try {
        await loadPlatforms();
        const res: any = await httpRequest({ url: '/iam/api/v1/users/' + row.id + '/platforms', method: 'get' } as any);
        // 雪花 ID 以字符串返回，保持原样避免精度丢失
        selectedPlatformIds.value = Array.isArray(res?.data) ? res.data.map(String) : [];
    } catch (e: any) {
        ElMessage.error(e?.response?.data?.message || e?.message || '读取平台列表失败');
        return;
    }
    platformDialogVisible.value = true;
};

const savePlatformAssign = async () => {
    platformSaving.value = true;
    try {
        await httpRequest({ url: '/iam/api/v1/users/' + platformAssignUserId.value + '/platforms', method: 'post', data: selectedPlatformIds.value } as any);
        ElMessage.success('平台已更新');
        platformDialogVisible.value = false;
        fetchData();
    } catch (e: any) {
        ElMessage.error(e?.response?.data?.message || e?.message || '保存失败');
    } finally {
        platformSaving.value = false;
    }
};

const platformActions = [{
    label: '分配平台',
    actionType: 'primary',
    permission: 'idm:user:assign',
    handler: openPlatformAssign
}];

onMounted(() => {
    fetchData()
})
</script>

<template>
    <div class="page-container">
        <SearchBox :initial-values="{ status: 1 }" :fields="searchFields" @search="handleSearch" @reset="handleReset"
            @toggle-advanced="state.isAdvanced.value = $event" />

        <DataTable :columns="customColumns" :fixedActionColumn="fixedActionColumn" :customActionColumn="platformActions"
            :data="state.tableData.value" :permissions="{ add: 'idm:user:create', edit: 'idm:user:update', delete: 'idm:user:delete' }"
            :loading="state.loading.value" :showBatchActions="{ visible: true, actions: batchActions }" :pagination="state.pagination"
            @add="handleAdd" @edit="handleEdit" @view="handleView" @delete="handleDelete"
            @page-change="handlePageChange" @selection-change="handleSelectionChange" />

        <EditDialog v-model="state.showEditDialog.value" :fields="formFields" :form-data="state.currentEditData"
            :mode="state.editMode.value" @submit="handleFormSubmit"  v-bind="dialogProps" />

        <DetailDialog v-model="state.showDetailDialog.value" :fields="formFields"
            :detail-data="state.currentDetailData.value" />

        <!-- 分配平台 -->
        <el-dialog v-model="platformDialogVisible" title="分配平台" width="520px" class="app-form-dialog">
            <el-form label-width="80px">
              <el-form-item label="平台">
            <el-checkbox-group v-model="selectedPlatformIds">
                <el-checkbox v-for="p in platformList" :key="p.id" :value="String(p.id)" class="platform-checkbox">
                    {{ p.name }}（{{ p.code }}）{{ p.type === 1 ? ' · 控制台' : '' }}
                </el-checkbox>
            </el-checkbox-group>
              </el-form-item>
            </el-form>
            <template #footer>
                <div class="dialog-footer">
                    <el-button @click="platformDialogVisible = false">取消</el-button>
                    <el-button type="primary" :loading="platformSaving" @click="savePlatformAssign">保存</el-button>
                </div>
            </template>
        </el-dialog>
    </div>
</template>

<style scoped src="@/assets/styles/user/user.scss"></style>
