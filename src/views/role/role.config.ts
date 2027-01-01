// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { ref, reactive } from 'vue';
import type { Ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';

import type { ViewMode, PaginationConfig, BatchActionConfig } from '@/types/field-config.types'
import { RoleService } from '@/services/roleService';
import type { BaseRole, RoleForm, BaseSearchParams, SearchParams } from '@/types/role.models';

export const useRoleState = () => {
    const isAdvanced = ref(false);
    const loading = ref(false);
    const showEditDialog = ref(false);
    const showDetailDialog = ref(false);
    const editMode = ref<ViewMode>('add') as Ref<ViewMode>;

    const tableData = ref<BaseRole[]>([]);
    const currentEditData = ref<RoleForm>()
    const currentDetailData = ref({});

    const pagination = reactive(<PaginationConfig>({
        pageIndex: 1,
        pageSize: 20,
        total: 0,
        navigatePages: 0,
    }));

    const searchParams = reactive<SearchParams>({
        keyword: null,
        name: null,
        status: null,
        pageIndex: 1,
        pageSize: 20
    });

    return {
        isAdvanced, loading, showEditDialog, showDetailDialog, editMode,
        tableData, currentEditData, currentDetailData, pagination, searchParams
    };
};

const isNullableField = (key: keyof SearchParams): key is keyof BaseSearchParams => {
    return ['keyword', 'name', 'status'].includes(key)
}

export const useRoleActions = (state: ReturnType<typeof useRoleState>) => {
    const handleSearch = (params: any) => {
        Object.assign(state.searchParams, params)
        fetchData()
    };

    const handleReset = () => {
        (Object.keys(state.searchParams) as (keyof BaseSearchParams)[]).forEach(key => {
            if (isNullableField(key)) {
                state.searchParams[key] = null
            }
        })
        state.pagination.pageIndex = 1
        state.pagination.pageSize = 20
        fetchData()
    };

    const fetchData = async () => {
        try {
            state.loading.value = true
            state.searchParams.pageIndex = state.pagination.pageIndex
            state.searchParams.pageSize = state.pagination.pageSize

            const response = await RoleService.list(state.searchParams);

            state.tableData.value = (response.data?.list || []).map((item: any) => ({
                id: String(item.id),
                name: item.name ?? '',
                code: item.code ?? '',
                dataScope: item.dataScope,
                isDefault: item.isDefault,
                status: item.status,
                memo: item.memo ?? '',
                createTime: item.createTime,
                updateTime: item.updateTime,
            } as BaseRole));

            state.pagination.total = response.data?.total || 0;
            state.pagination.navigatePages = response.data?.navigatePages || 0;
        } catch (error) {
            console.error('Data fetching failed:', error)
            throw error
        } finally {
            state.loading.value = false
        }
    };

    const handleAdd = async () => {
        state.currentEditData.value = <RoleForm>{};
        state.editMode.value = 'add'
        state.showEditDialog.value = true
    };

    const handleEdit = async (row: BaseRole) => {
        state.currentEditData.value = { ...row }
        state.editMode.value = 'edit'
        state.showEditDialog.value = true
    }

    const handleView = async (row: BaseRole) => {
        state.currentDetailData.value = { ...row }
        state.showDetailDialog.value = true
    }

    const handleDelete = async (id: string) => {
        try {
            await ElMessageBox.confirm('确认删除该记录？', '警告', { type: 'warning' })
            await RoleService.delete(id)
            ElMessage.success('删除成功')
            fetchData()
        } catch (e: any) {
            if (e !== 'cancel' && e !== 'close') ElMessage.error(e?.response?.data?.message || e?.message || '删除失败')
        }
    }

    const handlePageChange = async (pageIndex: number, pageSize: number) => {
        if (pageSize) {
            state.pagination.pageSize = pageSize
            state.pagination.pageIndex = 1
        } else {
            state.pagination.pageIndex = pageIndex
        }
        fetchData()
    }

    const handleFormSubmit = async (formData: unknown) => {
        try {
            if (state.editMode.value === 'add') {
                await RoleService.add(formData as RoleForm)
            } else {
                await RoleService.edit(formData as RoleForm)
            }
            state.showEditDialog.value = false
            fetchData()
        } catch (error: any) {
            console.error('Form submission failed:', error)
            ElMessage.error(error?.response?.data?.message ||'提交失败，请检查数据格式')
        }
    }

    const handleBatchDelete = async (selectedIds: string[]) => {
        try {
            await ElMessageBox.confirm(
                '确定要删除选中的 ' + selectedIds.length + ' 条记录吗？',
                '警告',
                { type: 'warning' }
            )
            await RoleService.batchDelete(selectedIds)
            ElMessage.success('删除成功')
            fetchData()
        } catch (error) {
            if (error !== 'cancel') {
                console.error('删除失败:', error)
            }
        }
    }

    const handleSelectionChange = async (selection: any) => {
        console.log('当前选中:', selection)
    }

    // DataTable 批量按钮只从 showBatchActions.actions 渲染，必须在此声明
    const batchActions: BatchActionConfig<BaseRole>[] = [
        {
            actionId: 'batch-delete',
            label: '批量删除',
            actionType: 'danger',
            permission: 'auth:role:delete',
            handler: (rows: BaseRole[]) => handleBatchDelete(rows.map(r => String(r.id))),
        },
    ]

    return {
        handleSearch, handleReset, fetchData, handleAdd, handleEdit, handleView,
        handleDelete, handlePageChange, handleFormSubmit, handleBatchDelete, handleSelectionChange,
        batchActions
    };
};
