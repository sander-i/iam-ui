<template>
    <div class="table-card">
        <el-card>
            <!-- 工具栏 -->
            <div class="toolbar">
                <el-button type="primary" v-permission="props.permissions?.add" @click="handleAdd">新增</el-button>
                <template v-if="props.showBatchActions?.visible">
                    <!-- danger 类批量操作（删除）用 plain，不与「新增」实心主操作同权；
                         DESIGN.md §6：破坏性操作不与主操作同权。 -->
                    <el-button v-for="(action, index) in batchActions" :key="action.actionId || index"
                        :type="action.actionType || 'default'" v-permission="action.permission"
                        :plain="action.actionType === 'danger'"
                        :disabled="action.disabled ? action.disabled(selectedRows) : selectedRows.length === 0"
                        @click="handleBatchAction(action)">
                        {{ batchActionLabel(action) }}
                    </el-button>
                </template>
            </div>
            <!-- 数据表格：高度由 flex 容器自适应，max-height=100% 让表格内部滚动（表头固定），避免撑破容器裁掉分页 -->
            <el-table class="table-card-table" max-height="100%" @selection-change="handleSelectionChange" :data="data"
                v-loading="loading" stripe border>
                <el-table-column type="selection" width="55" :selectable="checkSelectable" fixed="left" />

                <el-table-column label="序号" width="80" :resizable="false" fixed="left">
                    <template #default="{ $index }">
                        {{ pagination.pageSize * (pagination.pageIndex - 1) + $index + 1 }}
                    </template>
                </el-table-column>
                <!-- 动态列 -->
                <template v-for="col in filteredFields" :key="col.prop">
                    <el-table-column v-if="col.dataType === 'status'" :prop="col.prop" :label="col.label"
                        :width="col.width">
                        <template #default="{ row }">
                            <el-tag :type="getStatusType(row[col.prop], col)">
                                {{ getStatusLabel(row[col.prop], col) }}
                            </el-tag>
                        </template>
                    </el-table-column>
                    <el-table-column v-else-if="col.dataType === 'pwd'" :prop="col.prop" :label="col.label"
                        :width="col.width" :formatter="(row) => passwordFormatter(row, col)">
                    </el-table-column>
                    <el-table-column v-else :prop="col.prop" :label="col.label" :width="col.width"
                        :formatter="(row) => advancedFormatter(row, col)" show-overflow-tooltip>
                    </el-table-column>
                </template>
                <el-table-column label="操作" :width="actionColumnWidth" fixed="right">
                    <template #default="{ row }">
                        <!-- 窄屏（<900）：保留查看/编辑为一级，其余收进「更多」，
                             把操作列从 200px 压到约 120px，让状态列进入默认视口。 -->
                        <template v-if="isCompactActions">
                            <el-button v-if="getActionVisibility(props.fixedActionColumn?.view, row)" size="small" link type="info"
                                v-permission="props.permissions?.view" @click="emit('view', row)">
                                查看
                            </el-button>
                            <el-button v-if="getActionVisibility(props.fixedActionColumn?.edit, row)" size="small" link
                                type="primary" v-permission="props.permissions?.edit" @click="emit('edit', row)">
                                编辑
                            </el-button>
                            <el-dropdown v-if="compactMenuItems(row).length > 0" trigger="click"
                                @command="(cmd) => handleCompactCommand(cmd, row)" class="compact-more">
                                <el-button size="small" link type="primary">
                                    更多<el-icon class="el-icon--right"><ArrowDown /></el-icon>
                                </el-button>
                                <template #dropdown>
                                    <el-dropdown-menu>
                                        <el-dropdown-item v-for="item in compactMenuItems(row)" :key="item.key"
                                            :command="item.key" :disabled="item.disabled">
                                            {{ item.label }}
                                        </el-dropdown-item>
                                    </el-dropdown-menu>
                                </template>
                            </el-dropdown>
                        </template>

                        <!-- 宽屏：全部操作平铺 -->
                        <template v-else>
                            <template v-for="(action, ai) in (customActionColumn || [])" :key="ai">
                                <el-button v-if="customActionVisible(action, row)"
                                    size="small" link :type="action.actionType || 'default'"
                                    v-permission="action.permission" @click="handleCustomAction(action, row)">
                                    {{ customActionLabel(action, row) }}
                                </el-button>
                            </template>
                            <el-button v-if="getActionVisibility(props.fixedActionColumn?.view, row)" size="small" link type="info"
                                v-permission="props.permissions?.view" @click="emit('view', row)">
                                查看
                            </el-button>
                            <el-button v-if="getActionVisibility(props.fixedActionColumn?.edit, row)" size="small" link
                                type="primary" v-permission="props.permissions?.edit" @click="emit('edit', row)">
                                编辑
                            </el-button>
                            <el-popconfirm v-if="getActionVisibility(props.fixedActionColumn?.delete, row)" title="确认删除这条记录吗？"
                                @confirm="emit('delete', row.id)">
                                <template #reference>
                                    <el-button size="small" link type="danger" v-permission="props.permissions?.delete">删除</el-button>
                                </template>
                            </el-popconfirm>
                        </template>
                    </template>
                </el-table-column>
            </el-table>
            <!-- 分页组件 -->
            <div class="pagination">
                <el-pagination
                    v-model:current-page="pagination.pageIndex"
                    v-model:page-size="pagination.pageSize"
                    :page-sizes="[10, 20, 50, 100]"
                    background
                    layout="total, sizes, prev, pager, next, jumper"
                    :total="pagination.total ?? pagination.navigatePages"
                    @size-change="size => emit('page-change', 1, size)"
                    @current-change="emit('page-change', $event, 0)"
                    />
            </div>
        </el-card>
    </div>
</template>
<script setup lang='ts'>
import { computed, defineProps, defineEmits, onMounted, onUnmounted, ref } from 'vue'
import { ArrowDown } from '@element-plus/icons-vue'
import type { DataTableProps } from '@/types/field-config.types';
import { getStatusLabel, getStatusType, getActionVisibility } from '@/utils/field-utils'
import { useDataTable } from './data-table.composables'

const props = defineProps<DataTableProps>()

const emit = defineEmits<{
    (e: 'add'): void;
    (e: 'delete', id: string): void;
    (e: 'edit', row: any): void;
    (e: 'view', row: any): void;
    (e: 'page-change', current: number, size: number): void;
    (e: 'selection-change', selections: any[]): void;
    (e: 'batch-delete', ids: string[]): void;
}>();

const {
    filteredFields,
    defaultFormatter,
    advancedFormatter,
    passwordFormatter,
    handleSelectionChange,
    checkSelectable,
    handlePageChange,
    handleAdd,
    handleBatchDelete,
    selectedRows,
    handleBatchAction,
} = useDataTable(props, emit)

// 工具栏批量操作
const batchActions = computed(() => props.showBatchActions?.actions || [])
const batchActionLabel = (action: any) => {
    const base = typeof action.label === 'function' ? action.label(selectedRows.value) : action.label
    // 破坏性批量操作带上已选数量：删除类按钮不带数量时，用户无法在点击前确认影响范围
    if (action.actionType === 'danger' && selectedRows.value.length) return `${base}（${selectedRows.value.length}）`
    return base
}

// 操作列宽度按实际渲染的链接数量估算，避免固定 300px 遮挡右侧数据列。
// 实测（1440 视口，4 链接：分配平台/查看/编辑/删除）：
//   2 字链接 30px，4 字链接 54px；配合下方样式把链接间距压到 8px、单元格 padding 压到 8px，
//   合计 54+8+30+8+30+8+30 = 168，加 padding 16 = 184px 不折行。
// 按每链接 40px 估（含 2 字宽度与间距余量），4 链接 → 16+160+24 = 200。
const isCompactActions = ref(false)
const updateCompactActions = () => { isCompactActions.value = window.innerWidth <= 900 }
onMounted(() => {
    updateCompactActions()
    window.addEventListener('resize', updateCompactActions)
})
onUnmounted(() => window.removeEventListener('resize', updateCompactActions))

const actionColumnWidth = computed(() => {
    // 窄屏折叠态：查看 + 编辑 + 更多 = 3 个 2 字链接
    // 实测 3 个 2 字链接 + 8px 间距 + 16px padding = 114px，留余量取 150px
    if (isCompactActions.value) return 150
    const custom = (props.customActionColumn || []).length
    const fixedCount = [
        props.fixedActionColumn?.view,
        props.fixedActionColumn?.edit,
        props.fixedActionColumn?.delete,
    ].filter(v => v !== false && v !== undefined).length
    const total = custom + fixedCount
    if (total === 0) return 80
    const estimated = 16 + total * 40 + (total - 1) * 8
    return Math.min(220, Math.max(90, estimated))
})

// 折叠态下「更多」菜单的条目：自定义操作 + 删除
const compactMenuItems = (row: any) => {
    const items: Array<{ key: string; label: string; disabled?: boolean }> = []
    ;(props.customActionColumn || []).forEach((action, i) => {
        if (!customActionVisible(action, row)) return
        items.push({ key: `custom:${i}`, label: customActionLabel(action, row) })
    })
    if (getActionVisibility(props.fixedActionColumn?.delete, row)) {
        items.push({ key: 'delete', label: '删除' })
    }
    return items
}

const customActionColumn = computed(() => props.customActionColumn || [])

const customActionVisible = (action: any, row: any) => {
    if (!action) return false
    return typeof action.visible === 'function' ? action.visible(row) : (action.visible !== false)
}
const customActionLabel = (action: any, row: any) => {
    if (!action) return ''
    return typeof action.label === 'function' ? action.label([row]) : action.label
}
const handleCustomAction = (action: any, row: any) => action.handler?.(row)

const handleCompactCommand = (cmd: string, row: any) => {
    if (cmd === 'delete') {
        emit('delete', row.id)
        return
    }
    const idx = Number(cmd.split(':')[1])
    const action = (props.customActionColumn || [])[idx]
    if (action) handleCustomAction(action, row)
}
</script>
<!-- <style scoped src="@/assets/styles/components/layout/data-table.scss"></style> -->
<style scoped>
/* 表格卡：占满 .page-container 剩余高度，不再用 100vh 硬减固定像素。
   原 max-height: calc(100vh - 500px) 在 900 高视口只剩 400px，
   叠加 min-height: 320px 后表格主体被压到 89px，第三行被裁且下方空 381px。 */
.table-card {
  position: relative;
  flex: 1;
  min-height: 320px;
  overflow: hidden; /* 内容截断在容器内 */
  display: flex;
  flex-direction: column;
}

/* 打通 el-card / el-card__body 的 flex 链，表格才能收缩并把剩余高度交给自身滚动 */
.table-card :deep(.el-card) {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.table-card :deep(.el-card__body) {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

/* 操作列：链接不换行，收紧单元格内边距，让 4 个链接压进更窄的列宽。
   实测 .cell 默认 padding 0 12px，链接 margin-left 12px；
   改为 padding 0 8px、链接 margin-left 8px，4 链接占 180+8=188 → 列宽 200 即可不折行。 */
.table-card-table :deep(.el-table__cell:last-child .cell) {
  padding: 0 8px;
  white-space: nowrap;
}

.table-card-table :deep(.el-table__cell:last-child .el-button + .el-button) {
  margin-left: 8px;
}

/* 表格容器自适应：高度交给 flex，配合 el-table 的 max-height="100%" 内部滚动 */
.table-card-table {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

/* 选中行背景。
 * EP 的 --el-table-current-row-bg-color 只作用于 current-row（单选高亮），
 * 多选 checkbox 勾中的行不会自动着色 —— 实测勾选后 td 仍是纯白，
 * 与未勾选行无法区分，违反 DESIGN.md §6「选中行需有行级背景反馈」。
 * 用 :has 命中含选中复选框的行；取 accent 16%，比 hover 档（8%）深一档，
 * 两者可区分。 */
.table-card-table :deep(.el-table__body tr:has(.el-checkbox.is-checked) > td.el-table__cell) {
  background-color: color-mix(in srgb, var(--ds-color-accent) 16%, var(--ds-color-surface));
}

/* 横向滚动条常显：Element Plus 用 v-show（内联 display:none）隐藏覆盖式滚动条，
   列超宽时用户看不到「还有内容可滚」的提示，被固定操作列遮住的数据列就等于不存在。
   内联样式只能用 !important 覆盖。 */
.table-card-table :deep(.el-table__body-wrapper .el-scrollbar__bar.is-horizontal) {
  display: block !important;
  opacity: 1 !important;
  height: 8px;
}

.table-card-table :deep(.el-table__body-wrapper .el-scrollbar__thumb) {
  background-color: var(--el-border-color-darker);
  opacity: 0.6;
}

/* 表头与表体的横向滚动必须同步，否则表头和数据错位 */
.table-card-table :deep(.el-table__header-wrapper .el-scrollbar__bar.is-horizontal) {
  display: none;
}

/* 分页定位优化 */
.pagination {
  padding: 16px 10px; /* 降高，保证分页在视口内 */
  display: flex;
  justify-content: flex-end;
  flex-shrink: 0;
  background: var(--ds-color-surface);
  position: relative;
  z-index: 10;
  border-top: 1px solid var(--ds-color-divider); /* 添加顶部边框分隔 */
}

/* 工具栏：新增按钮与表格拉开间距 */
.toolbar {
  display: flex;
  margin-bottom: 12px;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .table-card {
    min-height: 300px;
    max-height: 80vh;
  }

  .pagination {
    justify-content: center;
    padding: 25px 10px;
  }
}
</style>
