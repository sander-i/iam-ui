// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { ref, reactive } from 'vue';
import type { Ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';

import type { ViewMode, PaginationConfig } from '@/types/field-config.types'
import { AccountService } from '@/services/accountService';
import type { BaseAccount, AccountForm, BaseSearchParams, SearchParams } from '@/types/account.models';

// 状态管理
export const useAccountState = () => {
    const isAdvanced = ref(false);
    const loading = ref(false);
    const showEditDialog = ref(false);
    const showDetailDialog = ref(false);
    const editMode = ref<ViewMode>('add') as Ref<ViewMode>;

    const tableData = ref<BaseAccount[]>([]);

    const currentEditData = ref<AccountForm>()

    const currentDetailData = ref({});

    const pagination = reactive(<PaginationConfig>({
        pageIndex: 1,
        pageSize: 20,
        total: 0,
        navigatePages: 0,
    }));

    const searchParams = reactive<SearchParams>({
        keyword: null,
        accountName: null,
        status: null,
        pageIndex: 1,
        pageSize: 20
    });

    return {
        isAdvanced,
        loading,
        showEditDialog,
        showDetailDialog,
        editMode,
        tableData,
        currentEditData,
        currentDetailData,
        pagination,
        searchParams
    };
};

const isNullableField = (key: keyof SearchParams): key is keyof BaseSearchParams => {
    return ['keyword', 'accountName', 'status'].includes(key)
}

// 操作处理函数
export const useAccountActions = (state: ReturnType<typeof useAccountState>) => {
    const handleSearch = (params: any) => {
        Object.assign(state.searchParams, params)
        fetchData()
    };

    // 重置逻辑
    const handleReset = () => {
        // 重置搜索字段
        (Object.keys(state.searchParams) as (keyof BaseSearchParams)[]).forEach(key => {
            // 仅处理可空字段
            if (isNullableField(key)) {
                state.searchParams[key] = null
            }
        })

        // 重置分页参数
        state.pagination.pageIndex = 1
        state.pagination.pageSize = 20
        state.pagination.total = 0
        state.pagination.navigatePages = 0

        fetchData()
    };

    const fetchData = async () => {
        try {
            state.loading.value = true

            state.searchParams.pageIndex = state.pagination.pageIndex
            state.searchParams.pageSize = state.pagination.pageSize

            const response = await AccountService.page(state.searchParams);

            // 类型断言 + 数据转换
            state.tableData.value = (response.data?.list || []).map((item: any) => ({
                id: String(item.id),
                userId: item.userId != null ? String(item.userId) : '',
                userName: item.userName ?? '',
                accountName: item.accountName ?? '',
                status: item.status,
                lastLoginTime: item.lastLoginTime,
                lastLoginIp: item.lastLoginIp,
                createTime: item.createTime,
                updateTime: item.updateTime,
            } as BaseAccount));

            state.pagination.total = response.data?.total || 0;
            state.pagination.navigatePages = response.data?.navigatePages || 0
        } catch (error) {
            console.error('Data fetching failed:', error)
            throw error
        } finally {
            state.loading.value = false
        }
    };

    const handleAdd = async () => {
        state.currentEditData.value = <AccountForm>{};
        state.editMode.value = 'add'
        state.showEditDialog.value = true
    };

    const handleEdit = async (row: BaseAccount) => {
        state.currentEditData.value = { ...row }
        state.editMode.value = 'edit'
        state.showEditDialog.value = true
    }

    const handleView = async (row: BaseAccount) => {
        state.currentDetailData.value = { ...row }
        state.showDetailDialog.value = true
    }

    const handleDelete = async (id: string) => {
        try {
            await ElMessageBox.confirm('确认删除该记录？', '警告', { type: 'warning' })
            await AccountService.delete(id)
            ElMessage.success('删除成功')
            fetchData()
        } catch (e: any) {
            if (e !== 'cancel' && e !== 'close') ElMessage.error(e?.response?.data?.message || e?.message || '删除失败')
        }
    }

    const handlePageChange = async (pageIndex: number, pageSize: number) => {
        if (pageSize) {
            state.pagination.pageSize = pageSize
            state.pagination.pageIndex = 1 // 切换页码大小时回到第一页
        } else {
            state.pagination.pageIndex = pageIndex
        }
        fetchData()
    }

    const handleFormSubmit = async (formData: unknown) => {
        try {
            // TypeScript 已在编译时进行类型检查
            if (state.editMode.value === 'add') {
                await AccountService.add(formData as AccountForm)
            } else {
                await AccountService.edit(formData as AccountForm)
            }

            state.showEditDialog.value = false
            fetchData()
        } catch (error) {
            console.error('Form submission failed:', error)
            ElMessage.error('提交失败，请检查数据格式')
        }
    }

    const handleBatchDelete = async (selectedIds: string[]) => {
        try {
            await ElMessageBox.confirm(
                `确定要删除选中的 ${selectedIds.length} 条记录吗？`,
                '警告',
                { type: 'warning' }
            )
        } catch (error) {
            // 取消/关闭弹窗（X、ESC）不算失败
            if (error !== 'cancel' && error !== 'close') {
                console.error('删除失败:', error)
            }
            return
        }
        // 并发删除并隔离单条失败，避免一条失败中断其余记录
        const results = await Promise.allSettled(selectedIds.map(id => AccountService.delete(id)))
        const failedCount = results.filter(r => r.status === 'rejected').length
        fetchData()
        if (failedCount > 0) {
            ElMessage.error(`删除完成：成功 ${selectedIds.length - failedCount} 条，失败 ${failedCount} 条`)
        } else {
            ElMessage.success('删除成功')
        }
    }

    // 选中状态变化处理
    const handleSelectionChange = async (selection: any) => {
        console.log('当前选中:', selection)
    }

    // DataTable 批量按钮只从 showBatchActions.actions 渲染，必须在此声明
    const batchActions = [
        {
            actionId: 'batch-delete',
            label: '批量删除',
            actionType: 'danger' as const,
            permission: 'idm:account:delete',
            handler: (rows: any[]) => handleBatchDelete(rows.map(r => String(r.id))),
        },
    ]

    return {
        handleSearch,
        handleReset,
        fetchData,
        handleAdd,
        handleEdit,
        handleView,
        handleDelete,
        handlePageChange,
        handleFormSubmit,
        handleBatchDelete,
        handleSelectionChange,
        batchActions
    };
};