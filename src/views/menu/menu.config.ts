// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { ref, reactive } from 'vue';
import type { Ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';

import type { ViewMode, PaginationConfig, BatchActionConfig } from '@/types/field-config.types'
import { MenuService } from '@/services/menuService';
import type { BaseMenu, MenuForm, BaseSearchParams, SearchParams } from '@/types/menu.models';

/**
 * 把表单里的「上级ID」文本转换为后端 Long 需要的整数。
 * ''/null/undefined 视为根节点 0；非整数返回 null，由调用方提示并中止提交。
 */
export const parseParentId = (raw: unknown): number | null => {
    if (raw === null || raw === undefined || raw === '') return 0
    if (typeof raw === 'string' && raw.trim() === '') return 0
    const num = Number(raw)
    return Number.isInteger(num) ? num : null
}

/** 提交后端的菜单载荷：parentId 后端是 Long，须为数字 */
export type MenuSubmitPayload = Omit<MenuForm, 'parentId'> & { parentId: number }

export const useMenuState = () => {
    const isAdvanced = ref(false);
    const loading = ref(false);
    const showEditDialog = ref(false);
    const showDetailDialog = ref(false);
    const editMode = ref<ViewMode>('add') as Ref<ViewMode>;

    const tableData = ref<BaseMenu[]>([]);
    const selectedRows = ref<BaseMenu[]>([]);
    const currentEditData = ref<MenuForm>()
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
        tableData, selectedRows, currentEditData, currentDetailData, pagination, searchParams
    };
};

const isNullableField = (key: keyof SearchParams): key is keyof BaseSearchParams => {
    return ['keyword', 'name', 'status'].includes(key)
}

export const useMenuActions = (state: ReturnType<typeof useMenuState>) => {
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

            const response = await MenuService.list(state.searchParams);

            state.tableData.value = (response.data?.list || response.data || []).map((item: any) => ({
                id: String(item.id),
                parentId: item.parentId != null ? String(item.parentId) : '',
                type: item.type,
                name: item.name ?? '',
                code: item.code ?? '',
                path: item.path ?? '',
                component: item.component ?? '',
                icon: item.icon ?? '',
                sort: item.sort,
                visible: item.visible,
                status: item.status,
                createTime: item.createTime,
                updateTime: item.updateTime,
            } as BaseMenu));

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
        state.currentEditData.value = <MenuForm>{};
        state.editMode.value = 'add'
        state.showEditDialog.value = true
    };

    const handleEdit = async (row: BaseMenu) => {
        state.currentEditData.value = { ...row }
        state.editMode.value = 'edit'
        state.showEditDialog.value = true
    }

    const handleView = async (row: BaseMenu) => {
        state.currentDetailData.value = { ...row }
        state.showDetailDialog.value = true
    }

    const handleDelete = async (id: string) => {
        try {
            await ElMessageBox.confirm('确认删除该记录？', '警告', { type: 'warning' })
            await MenuService.delete(id)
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
        const form = formData as MenuForm
        const parentId = parseParentId(form.parentId)
        if (parentId === null) {
            ElMessage.error('上级ID必须为数字')
            return
        }
        const payload: MenuSubmitPayload = { ...form, parentId }
        try {
            if (state.editMode.value === 'add') {
                await MenuService.add(payload as unknown as MenuForm)
            } else {
                await MenuService.edit(payload as unknown as MenuForm)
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
                await MenuService.delete(id)
            }
            ElMessage.success('删除成功')
            fetchData()
        } catch (error) {
            if (error !== 'cancel') {
                console.error('删除失败:', error)
            }
        }
    }

    const handleSelectionChange = async (selection: BaseMenu[]) => {
        state.selectedRows.value = selection
    }

    const handleToggleStatus = async (row: BaseMenu) => {
        const nextStatus = row.status === 1 ? 0 : 1
        try {
            await MenuService.updateStatus(row.id, nextStatus)
            ElMessage.success(nextStatus === 1 ? '启用成功' : '禁用成功')
            fetchData()
        } catch (error: any) {
            ElMessage.error(error?.response?.data?.message ||'操作失败')
        }
    }

    const handleBatchStatus = async (status: number, rows: BaseMenu[]) => {
        try {
            for (const row of rows) {
                await MenuService.updateStatus(row.id, status)
            }
            ElMessage.success(`${status === 1 ? '已启用' : '已禁用'} ${rows.length} 条记录`)
            state.selectedRows.value = []
            fetchData()
        } catch (error: any) {
            ElMessage.error(error?.response?.data?.message ||'操作失败')
        }
    }

    const batchActions: BatchActionConfig<BaseMenu>[] = [
        {
            actionId: 'batch-enable',
            label: '批量启用',
            actionType: 'success',
            permission: 'res:menu:update',
            confirm: rows => `确认启用选中的 ${rows.length} 个菜单？`,
            handler: rows => handleBatchStatus(1, rows),
        },
        {
            actionId: 'batch-disable',
            label: '批量禁用',
            actionType: 'warning',
            permission: 'res:menu:update',
            confirm: rows => `确认禁用选中的 ${rows.length} 个菜单？`,
            handler: rows => handleBatchStatus(0, rows),
        },
    ]

    return {
        handleSearch, handleReset, fetchData, handleAdd, handleEdit, handleView,
        handleDelete, handlePageChange, handleFormSubmit, handleBatchDelete, handleSelectionChange,
        handleToggleStatus, batchActions
    };
};
