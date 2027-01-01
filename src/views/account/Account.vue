<script setup lang="ts">
import SearchBox from '../../components/layout/SearchBox.vue';
import DataTable from '../../components/layout/DataTable.vue';
import EditDialog from '../../components/layout/EditDialog.vue';
import DetailDialog from '../../components/layout/DetailDialog.vue';

import { onMounted } from 'vue';
import { searchFields, formFields, customColumns, fixedActionColumn, dialogProps } from './account.init';
import { useAccountState, useAccountActions } from './account.config';

// 状态管理
const state = useAccountState();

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
} = useAccountActions(state);

onMounted(() => {
    fetchData()
})
</script>

<template>
    <div class="page-container">
        <SearchBox :initial-values="{ status: 1 }" :fields="searchFields" @search="handleSearch" @reset="handleReset"
            @toggle-advanced="state.isAdvanced.value = $event" />

        <DataTable :columns="customColumns" :fixedActionColumn="fixedActionColumn" :data="state.tableData.value" :permissions="{ add: 'idm:account:create', edit: 'idm:account:update', delete: 'idm:account:delete' }"
            :loading="state.loading.value" :showBatchActions="{ visible: true, actions: batchActions }" :pagination="state.pagination"
            @add="handleAdd" @edit="handleEdit" @view="handleView" @delete="handleDelete"
            @page-change="handlePageChange" @selection-change="handleSelectionChange" />

        <EditDialog v-model="state.showEditDialog.value" :fields="formFields" :form-data="state.currentEditData"
            :mode="state.editMode.value" @submit="handleFormSubmit"  v-bind="dialogProps" />

        <DetailDialog v-model="state.showDetailDialog.value" :fields="formFields"
            :detail-data="state.currentDetailData.value" />
    </div>
</template>

<style scoped>
/* 内边距统一由全局 page.scss 的 .page-container 提供（15px），
   此处不再覆写——覆写会让本页与其他列表页差 5px，卡片底边对不齐。 */
</style>