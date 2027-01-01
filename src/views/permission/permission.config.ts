// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { ref, reactive } from 'vue';
import type { Ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';

import type { ViewMode, PaginationConfig, BatchActionConfig } from '@/types/field-config.types'
import { PermissionService } from '@/services/permissionService';
import type { BasePermission, PermissionForm, BaseSearchParams, SearchParams } from '@/types/permission.models';
import { parseParentId } from '@/views/menu/menu.config';

/** 提交后端的权限载荷：parentId 后端是 Long，须为数字 */
type PermissionSubmitPayload = Omit<PermissionForm, 'parentId'> & { parentId: number }

export const usePermissionState = () => {
    const isAdvanced = ref(false);
    const loading = ref(false);
    const showEditDialog = ref(false);
    const showDetailDialog = ref(false);
    const editMode = ref<ViewMode>('add') as Ref<ViewMode>;

    const tableData = ref<BasePermission[]>([]);
    const currentEditData = ref<PermissionForm>()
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
        code: null,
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
    return ['keyword', 'name', 'code', 'status'].includes(key)
}

export const usePermissionActions = (state: ReturnType<typeof usePermissionState>) => {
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

            const response = await PermissionService.page(state.searchParams);

            state.tableData.value = (response.data?.list || []).map((item: any) => ({
                id: String(item.id),
                type: item.type,
                name: item.name ?? '',
                code: item.code ?? '',
                parentId: item.parentId != null ? String(item.parentId) : '',
                apiMethod: item.apiMethod ?? '',
                apiPath: item.apiPath ?? '',
                status: item.status,
                createTime: item.createTime,
                updateTime: item.updateTime,
            } as BasePermission));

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
        state.currentEditData.value = <PermissionForm>{};
        state.editMode.value = 'add'
        state.showEditDialog.value = true
    };

    const handleEdit = async (row: BasePermission) => {
        state.currentEditData.value = { ...row }
        state.editMode.value = 'edit'
        state.showEditDialog.value = true
    }

    const handleView = async (row: BasePermission) => {
        state.currentDetailData.value = { ...row }
        state.showDetailDialog.value = true
    }

    const handleDelete = async (id: string) => {
        try {
            await ElMessageBox.confirm('确认删除该记录？', '警告', { type: 'warning' })
            await PermissionService.delete(id)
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
        // parentId 后端是 Long，表单里是字符串（'' 表示根）；直接提交会让 Jackson 反序列化失败
        const form = formData as PermissionForm
        const parentId = parseParentId(form.parentId)
        if (parentId === null) {
            ElMessage.error('上级ID必须为数字')
            return
        }
        const payload: PermissionSubmitPayload = { ...form, parentId }
        try {
            if (state.editMode.value === 'add') {
                await PermissionService.add(payload as unknown as PermissionForm)
            } else {
                await PermissionService.edit(payload as unknown as PermissionForm)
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
            for (const id of selectedIds) {
                await PermissionService.delete(id)
            }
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
    const batchActions: BatchActionConfig<BasePermission>[] = [
        {
            actionId: 'batch-delete',
            label: '批量删除',
            actionType: 'danger',
            permission: 'res:resource:delete',
            handler: rows => handleBatchDelete(rows.map(r => String(r.id))),
        },
    ]

    return {
        handleSearch, handleReset, fetchData, handleAdd, handleEdit, handleView,
        handleDelete, handlePageChange, handleFormSubmit, handleBatchDelete, handleSelectionChange,
        batchActions
    };
};
