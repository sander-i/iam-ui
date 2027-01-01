// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { ref, reactive } from 'vue';
import type { Ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';

import type { ViewMode, PaginationConfig } from '@/types/field-config.types'
import { UserService } from '@/services/userService';
import type { BaseUser, UserForm, BaseSearchParams, SearchParams } from '@/types/user.models';

export const useUserState = () => {
    const isAdvanced = ref(false);
    const loading = ref(false);
    const showEditDialog = ref(false);
    const showDetailDialog = ref(false);
    const editMode = ref<ViewMode>('add') as Ref<ViewMode>;

    const tableData = ref<BaseUser[]>([]);
    const currentEditData = ref<UserForm>()
    const currentDetailData = ref({});

    const pagination = reactive(<PaginationConfig>({
        pageIndex: 1,
        pageSize: 20,
        total: 0,
        navigatePages: 0,
    }));

    const searchParams = reactive<SearchParams>({
        keyword: null,
        realName: null,
        status: null,
        page: 1,
        size: 20
    });

    return {
        isAdvanced, loading, showEditDialog, showDetailDialog, editMode,
        tableData, currentEditData, currentDetailData, pagination, searchParams
    };
};

const isNullableField = (key: keyof SearchParams): key is 'keyword' | 'realName' | 'status' => {
    return ['keyword', 'realName', 'status'].includes(key)
}

export const useUserActions = (state: ReturnType<typeof useUserState>) => {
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
            state.searchParams.page = state.pagination.pageIndex
            state.searchParams.size = state.pagination.pageSize

            const response = await UserService.list(state.searchParams);

            state.tableData.value = (response.data?.list || []).map((item: any) => ({
                id: String(item.id),
                userNo: item.userNo ?? '',
                realName: item.realName ?? '',
                mobile: item.mobile ?? '',
                email: item.email ?? '',
                avatar: item.avatar ?? '',
                status: item.status,
                orgId: item.orgId != null ? String(item.orgId) : null,
                createTime: item.createTime,
                updateTime: item.updateTime,
                deleted: item.deleted,
            } as BaseUser));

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
        state.currentEditData.value = <UserForm>{};
        state.editMode.value = 'add'
        state.showEditDialog.value = true
    };

    const handleEdit = async (row: BaseUser) => {
        state.currentEditData.value = { ...row }
        state.editMode.value = 'edit'
        state.showEditDialog.value = true
    }

    const handleView = async (row: BaseUser) => {
        state.currentDetailData.value = { ...row }
        state.showDetailDialog.value = true
    }

    const handleDelete = async (id: string) => {
        try {
            await ElMessageBox.confirm('确认删除该记录？', '警告', { type: 'warning' })
            await UserService.delete(id)
            ElMessage.success('删除成功')
            fetchData()
        } catch (e: any) {
            if (e !== 'cancel' && e !== 'close') ElMessage.error(e?.response?.data?.message || e?.message || '删除失败')
        }
    }

    const handlePageChange = async (page: number, size: number) => {
        if (size) {
            state.pagination.pageSize = size
            state.pagination.pageIndex = 1
        } else {
            state.pagination.pageIndex = page
        }
        fetchData()
    }

    const handleFormSubmit = async (formData: unknown) => {
        try {
            const payload: any = { ...(formData as any) };
            // orgId 是雪花 ID（后端 Long）。保留字符串形式传给 Jackson，
            // 转 Number() 会丢精度；空值统一为 null。
            payload.orgId = payload.orgId == null || payload.orgId === '' ? null : String(payload.orgId);
            if (state.editMode.value === 'add') {
                await UserService.add(payload)
            } else {
                await UserService.edit(payload)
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
            await UserService.batchDelete(selectedIds)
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

    // DataTable 的批量按钮只从 showBatchActions.actions 渲染，必须在这里声明
    const batchActions = [
        {
            actionId: 'batch-delete',
            label: '批量删除',
            actionType: 'danger' as const,
            permission: 'idm:user:delete',
            handler: (rows: BaseUser[]) => handleBatchDelete(rows.map(r => String(r.id))),
        },
    ]

    return {
        handleSearch, handleReset, fetchData, handleAdd, handleEdit, handleView,
        handleDelete, handlePageChange, handleFormSubmit, handleBatchDelete, handleSelectionChange,
        batchActions
    };
};
