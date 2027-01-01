<script setup lang="ts">
import SearchBox from '../../components/layout/SearchBox.vue';
import DataTable from '../../components/layout/DataTable.vue';
import EditDialog from '../../components/layout/EditDialog.vue';
import DetailDialog from '../../components/layout/DetailDialog.vue';

import { computed, onMounted } from 'vue';
import { searchFields, formFields, customColumns, fixedActionColumn, dialogProps } from './menu.init';
import { useMenuState, useMenuActions } from './menu.config';

// 状态管理
const state = useMenuState();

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
    handleToggleStatus,
    batchActions
} = useMenuActions(state);

const customActionColumn = computed(() => [
    {
        actionId: 'toggle-status',
        label: (rows: any[]) => rows[0]?.status === 1 ? '禁用' : '启用',
        actionType: 'warning' as const,
        permission: 'res:menu:update',
        visible: true,
        handler: (row: any) => handleToggleStatus(row),
    },
])

onMounted(() => {
    fetchData()
})
</script>

<template>
    <div class="page-container">
        <SearchBox :initial-values="{ status: 1 }" :fields="searchFields" @search="handleSearch" @reset="handleReset"
            @toggle-advanced="state.isAdvanced.value = $event" />

        <DataTable :columns="customColumns" :fixedActionColumn="fixedActionColumn"
            :customActionColumn="customActionColumn" :data="state.tableData.value" :permissions="{ add: 'res:menu:create', edit: 'res:menu:update', delete: 'res:menu:delete' }"
            :loading="state.loading.value" :showBatchActions="{ visible: true, actions: batchActions }" :pagination="state.pagination"
            @add="handleAdd" @edit="handleEdit" @view="handleView" @delete="handleDelete"
            @page-change="handlePageChange"
            @selection-change="handleSelectionChange" />

        <EditDialog v-model="state.showEditDialog.value" :fields="formFields" :form-data="state.currentEditData"
            :mode="state.editMode.value" @submit="handleFormSubmit"  v-bind="dialogProps" />

        <DetailDialog v-model="state.showDetailDialog.value" :fields="formFields"
            :detail-data="state.currentDetailData.value" />
    </div>
</template>

<style scoped src="@/assets/styles/menu/menu.scss"></style>