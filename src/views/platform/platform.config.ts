// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { ref, reactive, onUnmounted } from 'vue';
import type { Ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import httpRequest from '@/request';

import type { ViewMode, PaginationConfig, BatchActionConfig } from '@/types/field-config.types'
import { PlatformService } from '@/services/platformService';
import type { PlatForm, PlatFormForm, SearchParams } from '@/types/platform.models';

export const usePlatformState = () => {
    const isAdvanced = ref(false);
    const loading = ref(false);
    const showEditDialog = ref(false);
    const showDetailDialog = ref(false);
    const editMode = ref<ViewMode>('add') as Ref<ViewMode>;

    const tableData = ref<PlatForm[]>([]);
    const currentEditData = ref<PlatFormForm>()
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

const isNullableField = (key: keyof SearchParams): key is 'keyword' | 'name' | 'code' | 'status' => {
    return ['keyword', 'name', 'code', 'status'].includes(key)
}

export const usePlatformActions = (state: ReturnType<typeof usePlatformState>) => {
    let disposed = false
    onUnmounted(() => { disposed = true })

    const handleSearch = (params: any) => {
        Object.assign(state.searchParams, params)
        fetchData()
    };

    const handleReset = () => {
        (Object.keys(state.searchParams) as (keyof SearchParams)[]).forEach(key => {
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

            const response = await PlatformService.page(state.searchParams);

            if (disposed) return
            state.tableData.value = (response.data?.list || []).map((item: any) => ({
                id: String(item.id),
                code: item.code ?? '',
                name: item.name ?? '',
                type: item.type,
                syncMode: item.syncMode,
                status: item.status,
                remark: item.remark ?? '',
                createTime: item.createTime,
                updateTime: item.updateTime,
            } as PlatForm));

            state.pagination.total = response.data?.total || 0;
            state.pagination.navigatePages = response.data?.navigatePages || 0;
        } catch (error) {
            console.error('Data fetching failed:', error)
            throw error
        } finally {
            if (!disposed) state.loading.value = false
        }
    };

    const handleAdd = async () => {
        state.currentEditData.value = <PlatFormForm>{};
        state.editMode.value = 'add'
        state.showEditDialog.value = true
    };

    const handleEdit = async (row: PlatForm) => {
        state.currentEditData.value = { ...row }
        state.editMode.value = 'edit'
        state.showEditDialog.value = true
    }

    const handleView = async (row: PlatForm) => {
        state.currentDetailData.value = { ...row }
        state.showDetailDialog.value = true
    }

    const handleDelete = async (id: string) => {
        try {
            await ElMessageBox.confirm('确认删除该记录？', '警告', { type: 'warning' })
            await PlatformService.delete(id)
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
                const created: any = await PlatformService.create(formData as PlatFormForm)
                const newPlatformId = created?.data?.id ?? null
                // 新建「被管平台」后自动同步控制台资源（目录/菜单/按钮/API/数据权限），
                // 避免切换到新平台时左侧菜单为空。控制台平台(type=1)无需同步。
                if (newPlatformId != null && (formData as PlatFormForm).type !== 1) {
                    try {
                        await httpRequest({
                            url: '/iam/api/v1/platform/resource/sync',
                            method: 'post',
                            headers: { 'X-Platform-Id': String(newPlatformId) },
                        } as any)
                        ElMessage.success('平台创建成功，已自动同步菜单/权限资源')
                    } catch (syncErr: any) {
                        console.error('Resource sync after platform create failed:', syncErr)
                        ElMessage.warning('平台已创建，但资源同步失败，请前往「平台资源同步」手动同步')
                    }
                }
            } else {
                await PlatformService.update((formData as PlatFormForm).id!, formData as PlatFormForm)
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
        } catch {
            // 用户取消
            return
        }
        // 并行删除，单条失败不影响其余记录
        const results = await Promise.allSettled(selectedIds.map(id => PlatformService.delete(id)))
        const failed = results.filter(r => r.status === 'rejected').length
        if (failed === 0) {
            ElMessage.success('删除成功')
        } else {
            ElMessage.error(`删除完成：成功 ${selectedIds.length - failed} 条，失败 ${failed} 条`)
        }
        fetchData()
    }

    const handleSelectionChange = async (selection: any) => {
        console.log('当前选中:', selection)
    }

    // DataTable 批量按钮只从 showBatchActions.actions 渲染，必须在此声明
    const batchActions: BatchActionConfig<PlatForm>[] = [
        {
            actionId: 'batch-delete',
            label: '批量删除',
            actionType: 'danger',
            permission: 'plat:platform:delete',
            handler: rows => handleBatchDelete(rows.map(r => String(r.id))),
        },
    ]

    return {
        handleSearch, handleReset, fetchData, handleAdd, handleEdit, handleView,
        handleDelete, handlePageChange, handleFormSubmit, handleBatchDelete, handleSelectionChange,
        batchActions
    };
};
