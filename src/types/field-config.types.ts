// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { Component, VNode, PropType } from 'vue'

export type ComponentType =
    | 'input' | 'select' | 'date' | 'daterange' | 'checkbox' | 'radio'
    | 'number' | 'textarea' | 'cascader' | 'switch' | 'slider' | 'index'
    | 'currency' | 'percentage' | 'custom' | 'button' | 'dropdown' | 'divider';

export type DataType = 'mobile' | 'email' | 'idCard' | 'url' | 'number'
    | 'pwd' | 'status' | 'action';

export type ViewMode = 'view' | 'add' | 'edit' | 'list';

export type SceneMode = 'table' | 'search' | 'form' | 'dialog' | 'redirect' | 'inline' | 'drawer';

export type ValueProcessor = (
    value: any,
    field: UnifiedFieldConfig
) => string | number | Date | Record<string, unknown>;

export type SubmitHandler = (
    formData: Record<string, any>
) => boolean | Record<string, any>;

/**
 *
========== 组合校验 ==========

// 手机号+必填校验
const mobileRule: ValidationRule = {
  type: 'mobile',
  required: true,
  message: '请输入11位手机号',
  trigger: ['blur', 'change']
};

========== 异步校验 ==========

// 异步检查用户名是否存在
const checkUsername = async (value: string) => {
  const res = await api.checkUsername(value);
  return res.available;
  };

const asyncRule: ValidationRule = {
  validator: checkUsername,
  message: '用户名已被注册'
};

========== 复合校验 ==========

// 密码强度校验
const passwordRule: ValidationRule = {
  pattern: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/,
  message: '至少8位，包含字母和数字',
  validateFirst: true
};
 */
export interface ValidationRule {
    // ========== 基础校验 ==========
    required?: boolean;
    message?: string | ((label?: string) => string);
    trigger?: 'blur' | 'change' | ('blur' | 'change')[];

    // ========== 类型校验 ==========
    /**
     * 支持 async-validator 的所有类型：
     * string | number | boolean | method | regexp | integer | float | array | object | enum | date | url | hex | email
     */
    type?:
    | 'string' | 'number' | 'boolean'
    | 'integer' | 'float' | 'array'
    | 'object' | 'email' | 'url'
    | 'date' | 'hex' | 'mobile';

    // ========== 范围校验 ==========
    len?: number;    // 字符串/数组长度
    min?: number;    // 最小数值/日期/长度
    max?: number;    // 最大数值/日期/长度

    // ========== 高级校验 ==========
    /**
     * 枚举校验（需配合 type: 'enum'）
     * 示例：{ type: 'enum', enum: ['admin', 'user'] }
     */
    enum?: any[];

    /**
     * 正则校验（当 type 未指定时自动识别为 regexp 类型）
     */
    pattern?: RegExp;

    /**
     * 值转换函数（校验前预处理）
     * 示例：value => value.trim()
     */
    transform?: (value: any) => any;

    /**
     * 禁止纯空格（字符串类型专用）
     */
    whitespace?: boolean;

    // ========== 校验器 ==========
    /**
     * 支持三种校验模式：
     * 1. 同步校验：validator: (value) => boolean
     * 2. 异步校验：validator: (value) => Promise<boolean>
     * 3. 传统回调：validator: (rule, value, callback) => void
     */
    validator?:
    | ((value: any) => boolean | Promise<boolean>)
    | ((
        rule: this,
        value: any,
        callback: (error?: Error | string) => void
    ) => void | Promise<void>);

    // ========== 错误处理 ==========
    /**
     * 多规则场景的错误触发顺序：
     * first：遇到第一个错误停止（默认）
     * sequential：按规则顺序执行
     */
    validateFirst?: boolean;
}

/**
 * 通用表单/表格/搜索字段配置类型
 * 整合表格列、搜索项、表单字段的公共属性
 */
export interface UnifiedFieldConfig {
    // ========== 核心标识属性 ==========
    /**
     * 字段唯一标识符（必填）
     * - 对应数据对象的属性名，如：'username'
     */
    prop: string;

    /**
     * 嵌套数据键路径（支持对象深层取值）
     * - 当字段值需要从嵌套对象中获取时使用
     * - 示例：user.address.city -> nestedKey: 'address.city'
     * - 优先级高于 prop（当同时存在时）
     */
    nestedKey?: string;

    /**
     * 显示标签文本（必填）
     * - 用于表头、表单标签、搜索项标题
     */
    label: string;

    /**
     * 组件类型
     * - 决定渲染的组件类型，如：'input' | 'select' | 'date'
     */
    type?: ComponentType;

    /**
     * 数据类型
     * - 决定渲染的组件数据类型，如：'mobile' | 'email' | 'idCard'
     */
    dataType?: DataType;

    // ========== 数据相关属性 ==========
    /**
     * 默认值
     * - 表格列的默认显示值
     * - 表单/搜索项的初始化值
     */
    defaultValue?: any;

    /**
     * 静态选项列表（下拉类组件使用）
     * - 示例：[{label:'男', value:1}, {label:'女', value:2}]
     */
    options?: Array<{ label: string; value: any }>;

    /**
     * 动态选项配置（表格场景）
     * - 示例：{ 1: '启用', 0: '禁用' }
     */
    dynamicOptions?: Record<string, any> | {
        api: string;
        labelField: string;
        valueField: string
    };

    /**
     * 异步数据加载配置（支持搜索/表单）
     * - url: 接口地址（支持动态参数）
     * - paramsKey: 参数映射函数（formData => params）
     */
    asyncOptions?: {
        url: string;
        paramsKey?: (formData: any) => Record<string, any>;
        transform?: (response: any) => Array<{ label: string; value: any }>;
    };

    // ========== 校验系统属性 ==========
    /**
     * 校验规则数组
     * - 支持 async-validator 规范
     */
    rules?: ValidationRule[];

    /**
     * 自定义校验函数
     * - 参数：(value, callback) => callback(errorMessage)
     */
    validator?: (
        value: any,
        callback?: (error?: Error) => void
    ) => boolean | Promise<void> | void;

    /**
     * 校验触发时机
     * - 默认：'blur'（失焦时触发）
     */
    validateTrigger?: 'blur' | 'change';

    // ========== 布局相关属性 ==========
    /**
     * 栅格布局占位格数（搜索/表单场景）
     * - 取值 1-24，默认按组件类型自动计算
     */
    span?: number;

    /**
     * 列宽度（表格场景）
     * - 支持数字(px)或字符串：'200px' | '20%'
     */
    width?: number | string;

    // ========== 交互控制属性 ==========
    /**
     * 必填场景配置（专业增强版）
     * - 支持三种配置模式：
     *   1. boolean: 全局必填（兼容历史配置）
     *   2. 场景数组: 在指定场景下必填（即使字段隐藏）
     *   3. 条件函数: 动态判断是否需要必填
     * - 优先级：condition > scenarios > boolean
     */
    required?: boolean | ViewMode[] | {
        /**
         * 强制必填场景列表
         * - 示例：['add', 'edit'] 在新增和编辑模式必填
         */
        scenarios?: ViewMode[];
        /**
         * 动态判断函数
         * @param context 包含当前模式、表单数据等上下文
         */
        condition?: (context: {
            mode: ViewMode;
            formData: Record<string, any>;
            isHidden: boolean;
        }) => boolean;
    };

    /**
     * 静默必填配置（企业级方案）
     * - 当字段隐藏时仍保持必填验证
     * - 需要与 hiddenIn/visibleIn/showWhen 配合使用
     */
    silentRequired?: {
        /** 生效的场景模式 */
        modes: ViewMode[];
        /** 未提供值时的默认值（用于自动填充） */
        defaultValue?: any;
        /** 自定义校验规则（可选） */
        validator?: (value: any) => string | undefined;
    };

    /**
     * 是否显示标签（搜索场景）
     * - 默认 true，设为 false 隐藏标签文本
     */
    showLabel?: boolean;

    /**
     * 是否作为高级选项（搜索场景）
     * - 默认 false，设为 true 初始隐藏
     */
    advanced?: boolean;

    /**
     * 是否可清空（输入类组件）
     * - 默认 false，设为 true 显示清除按钮
     */
    clearable?: boolean;

    /**
     * 输入框占位符（通用）
     * - 适用于 input/select/date 等输入类组件
     * - 示例：'请输入手机号' | '请选择日期'
     */
    placeholder?: string;

    /**
     * 是否在编辑时禁用（表单场景）
     * - 默认：false（未定义时视为不禁用），设为 true 时编辑模式禁用
     */
    disabledWhenEdit?: boolean;

    /**
     * 是否在编辑时只读（表单场景）
     * - 默认：false（未定义时视为非只读），设为 true 时编辑模式只读
     */
    readonlyWhenEdit?: boolean;

    /**
     * 显示视图模式
     * - 默认：所有模式可见
     * - 示例：['view', 'edit'] 只在查看和编辑模式显示
     */
    visibleIn?: ViewMode[];

    // ========== 表格增强属性 ==========
    /**
     * 排序配置
     * - 布尔值：true 启用本地排序
     * - 对象：{ remote: true } 启用服务端排序
     */
    sortable?: boolean | {
        remote?: boolean;
        sorter?: (a: any, b: any) => number
    };

    /**
     * 数据格式化处理器
     * - 对原始值进行格式化显示（不影响实际值）
     * - 示例：value => `${value}%` / value => dayjs(value).format('YYYY-MM-DD')
     * - 适用场景：表格列显示、表单查看模式
     */
    formatter?: (value: any, record?: Record<string, any>) => string | VNode;

    /**
     * 自定义列渲染函数
     * - 参数：{ value, record, index }
     */
    customRender?: (ctx: {
        value: any;
        record: Record<string, any>;
        index: number;
    }) => VNode | string;

    // ========== 复杂组件属性 ==========
    /**
     * 开始时间占位符（日期范围组件）
     * - 示例：'开始日期'
     */
    startPlaceholder?: string;

    /**
     * 结束时间占位符（日期范围组件）
     * - 示例：'结束日期'
     */
    endPlaceholder?: string;

    /**
     * 透传给组件的属性
     * - 示例：{ maxLength: 20 }
     */
    componentProps?: Record<string, any>;

    /**
     * 自定义插槽名称（高级扩展）
     * - 指定用于渲染该字段的具名插槽
     * - 示例：slot: 'custom-status' -> <template #custom-status="{ value, field }">
     * - 优先级：slot > customRender > 默认组件
     */
    slot?: string;

    /**
     * 编辑模式扩展属性
     * - 覆盖 componentProps 的配置
     */
    editProps?: Record<string, any>;

    // ========== 高级控制属性 ==========
    /**
     * 显隐控制逻辑（支持函数/表达式）
     * - 示例：form => form.type === 1
     */
    showWhen?: | ((formData: Record<string, any>) => boolean) | string;

    /**
     * 字段级权限控制
     * - 示例：{ roles: ['admin'] }
     */
    accessControl?: {
        roles?: string[];
        permissions?: string[];
    };

    /**
     * 强制隐藏视图模式
     * - 优先级高于visibleIn
     * - 示例：['add'] 新增时强制隐藏
     */
    hiddenIn?: ViewMode[];

    /**
     * 跨场景模式配置
     * - 示例：{ table: { width: 150 } }
     */
    // modeConfig?: {
    //     search?: Partial<UnifiedFieldConfig>;
    //     table?: Partial<UnifiedFieldConfig>;
    //     form?: Partial<UnifiedFieldConfig>;
    // };
    modeConfig?: Partial<Record<SceneMode, Partial<UnifiedFieldConfig>>>;

    /**
     * 联动更新处理器
     * - 示例：value => setFieldsValue({ city: null })
     */
    onFieldChange?: (value: any, context: {
        formData: Record<string, any>;
        setFieldsValue: (values: Record<string, any>) => void
    }) => void;
}

/**
 * 查询组件组件属性配置
 * 用于定义搜索框组件的可配置属性和行为，通常应用于数据筛选、查询等场景
 */
export interface SearchBoxProps {
    /**
     * 外部传入的即时搜索参数（受控模式）
     * - 与组件内部参数自动合并
     * - 优先级低于initialValues初始化参数
     * - 示例：{ name: 'abc', status: 1 }
     */
    params?: Record<string, any>;

    /**
     * 搜索表单初始化值（非受控模式）
     * - 组件挂载时生效
     * - 重置操作时会恢复到此值
     * - 示例：{ createTime: ['2023-01-01', '2023-12-31'] }
     */
    initialValues?: Record<string, any>;

    /**
     * 搜索字段配置（核心配置项）
     * - 控制搜索项类型/布局/校验/交互等行为
     * - 支持动态显隐控制（showWhen）
     * - 示例：[{prop:'name', label:'名称', type:'input'}, ...]
     */
    fields: UnifiedFieldConfig[];

    /**
     * 是否开启防抖模式（适用于频繁搜索场景）
     * - 默认：false
     * - 设为 true 时，输入类组件触发搜索延迟300ms
     * - 可配合validateTrigger: 'change' 使用
     */
    debounce?: boolean;

    /**
     * 标签对齐模式
     * - 默认：'right'（右对齐）
     * - 可选：'left' | 'top'
     * - 影响所有表单项目的标签位置
     */
    labelPosition?: 'left' | 'right' | 'top';

    /**
     * 是否自动处理空格（字符串类输入）
     * - 默认：true
     * - 自动对输入值执行 trim() 操作
     * - 特例：当字段包含whitespace:true校验规则时跳过
     */
    autoTrim?: boolean;

    /**
     * 高级搜索展开阈值
     * - 默认：3
     * - 当基础搜索项超过该数量时自动折叠高级搜索
     */
    advancedThreshold?: number;
}

/** 字段处理器上下文 */
export interface ProcessorContext {
    /** 当前对话框模式 */
    mode: ViewMode;
    /** 完整的原始数据 */
    rawData: Record<string, any>;
    /** 字段配置树 */
    fieldConfig: UnifiedFieldConfig[];
}

/** 基础对话框公共属性 */
export interface BaseDialogProps {
    /** 双向绑定显示状态 */
    modelValue: boolean;
    /** 字段配置（统一结构） */
    fields: UnifiedFieldConfig[];
    /** 标题配置策略 */
    title?: string;
    /** 模式标识 */
    mode?: ViewMode;
    /** 布局模式（公共部分） */
    layoutMode?: 'simple' | 'dual' | 'vertical' | 'horizontal';
    /** 数据缓存策略 */
    keepAlive?: boolean;
    /** 容器尺寸控制 */
    dialogWidth?: string | number;
    /** 弹窗表单 label 宽度 */
    labelWidth?: string;
    /**
     * 加载状态控制
     * @default false
     * @example true // 显示加载状态
     */
    loading?: boolean;
}

/** 详情对话框专属属性 */
export interface DetailDialogProps extends BaseDialogProps {
    /** 详情数据（只读） */
    detailData: Record<string, any> | null;
    /** 展示模式特定属性 */
    showToolbar?: boolean;
    /** 空数据显示策略 */
    emptyPlaceholder?: string | VNode;
    /** 展示数据处理管道 */
    valueProcessor?: ValueProcessor;
}

/** 编辑对话框专属属性 */
export interface EditDialogProps extends BaseDialogProps {
    /** 表单数据（可编辑） */
    formData: Record<string, any>;
    /** 表单行为控制 */
    validateTrigger?: 'blur' | 'change';
    /** 提交策略相关 */
    beforeSubmit?: SubmitHandler;
    /** 操作确认配置 */
    cancelConfirm?: string | { title: string; content: string };
}

interface BaseEntity {
    id: number | string; // 强制要求ID字段存在
}

/**
 * 数据表格核心配置属性
 */
export interface DataTableProps<T extends BaseEntity = any> {
    /**
     * 表格列配置数组（支持嵌套数据）
     * @default []
     * @example
     * [{
     *   prop: 'name',
     *   label: '姓名',
     *   sortable: true,
     *   formatter: (v) => v.toUpperCase()
     * }]
     */
    columns: Array<UnifiedFieldConfig>;

    /**
     * 固定操作列配置（查看/编辑/删除统一配置体系）
     * @default { view: true, edit: { visible: true }, delete: { visible: true } }
     * @example
     * {
     *   view: row => row.status !== 'disabled',
     *   edit: {
     *     visible: true,
     *     mode: 'dialog',
     *     formConfig: { fields: [...] }
     *   },
     *   delete: {
     *     visible: true,
     *     confirm: selected => `确认删除${selected.length}项？`
     *   }
     * }
     */
    fixedActionColumn?: FixedActionConfig<T>;

    /**
     * 操作列按钮级权限码（配合 v-permission 指令）。
     * 缺省某键 = 该按钮不做权限拦截（保持现状）；提供则无权限时移除按钮。
     * @example { add: 'idm:user:create', edit: 'idm:user:update', delete: 'idm:user:delete' }
     */
    permissions?: Partial<Record<'add' | 'edit' | 'delete' | 'view', string>>;

    /**
     * 自定义操作列配置（支持完全动态生成）
     * @default []
     * @example
     * [{
     *   label: '审核',
     *   type: 'button',
     *   visible: row => row.status === 'pending',
     *   actionType: 'primary',
     *   handler: (row) => handleAudit(row),
     *   dropdownActions: [  // 支持下拉菜单模式
     *     { label: '通过', handler: ... },
     *     { label: '驳回', handler: ... }
     *   ]
     * }]
     */
    customActionColumn?: Array<CustomAction<T>>;

    /**
     * 表格数据源（支持分页加载）
     * PaginatedData<T>
     * @default []
     * @example
     * { list: [], total: 0 } // 分页数据格式
     */
    data: T[] | undefined;

    /**
     * 加载状态配置（支持骨架屏）
     * @default false
     * @example
     * { loading: true, type: 'skeleton' }
     */
    loading: boolean;

    /**
     * 分页器配置（服务端分页）
     * @default { current:1, pageSize:10 }
     */
    pagination: PaginationConfig;

    /**
     * 批量操作配置（支持自定义按钮、位置、选中数量等）
     * @default { visible: false }
     * @example
     * {
     *   visible: true,
     *   actions: [{
     *     label: '导出',
     *     handler: (selected) => export(selected),
     *     confirm: '确认导出选中的${selected.length}项？',
     *     disabled: selected => !selected.length,
     *     icon: <ExportOutlined />
     *   }],
     *   position: 'top',
     *   showSelectedCount: true
     * }
     */
    showBatchActions?: BatchActionsConfig<T>;

    /**
     * 行选择器配置（增强跨页/最大选择数支持）
     * @default { enabled: false }
     * @example
     * {
     *   enabled: true,
     *   crossPageSelect: true,
     *   maxSelected: 5,
     *   getCheckboxProps: row => ({ disabled: !row.enabled })
     * }
     */
    rowSelection?: {
        enabled: boolean;
        selectedRowKeys?: any[];
        getCheckboxProps?: (row: T) => Record<string, any>;
        /** 是否跨分页保留已选（需配合分页数据） */
        crossPageSelect?: boolean;
        /** 最多可选数量，0为不限 */
        maxSelected?: number;
        /** 全选/全不选回调 */
        onSelectAll?: (checked: boolean, selectedRows: T[], keys: any[]) => void;
    };

    // ------------------ 增强属性 ------------------
    /**
     * 空状态配置
     * @default '暂无数据'
     */
    emptyText?: string | VNode;

    /**
     * 斑马纹显示
     * @default false
     */
    striped?: boolean;

    /**
     * 自动高度适应
     * @default false
     */
    autoHeight?: boolean;

    /**
     * 行唯一标识键名
     * @default 'id'
     */
    rowKey?: string;
}

/** 分页配置 */
export interface PaginationConfig {
    /** 页码 */
    pageIndex: number;
    /** 每页大小 */
    pageSize: number;
    /** 总数 */
    total?: number;
    /** 导航总数 */
    navigatePages?: number;
    pageSizeOptions?: number[];
    showQuickJumper?: boolean;
}

/** 表格工具栏批量操作配置 */
export interface BatchActionConfig<T = any> {
    /** 操作唯一标识符 */
    actionId?: string;
    /** 按钮级权限码（v-permission） */
    permission?: string;
    /** 按钮文本，可携带选中数量 */
    label: string | ((selectedRows: T[]) => string);
    /** 按钮样式类型 */
    actionType?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
    /** 二次确认内容；提供则点击后先确认 */
    confirm?: string | ((selectedRows: T[]) => string);
    /** 禁用条件，默认未选中时禁用 */
    disabled?: (selectedRows: T[]) => boolean;
    /** 执行处理器，入参为当前选中行 */
    handler: (selectedRows: T[]) => void | Promise<void>;
}

export interface BatchActionsConfig<T = any> {
    /** 是否显示批量操作区 */
    visible?: boolean;
    /** 批量操作按钮 */
    actions?: Array<BatchActionConfig<T>>;
}

export interface CustomAction<T = any> {
    /** 操作唯一标识符 */
    actionId?: string;
    /** 按钮级权限码（v-permission） */
    permission?: string;
    /** 显示文本 */
    label: string | VNode | ((selectedRows: T[]) => string);
    /** 操作类型：按钮/下拉菜单/分割线等 */
    type?: ComponentType;
    /** 按钮样式类型 */
    actionType?: 'primary' | 'danger' | 'warning';
    /** 动态显示条件（支持行级/全局） */
    visible?: boolean | ((row: T | T[]) => boolean);
    /** 禁用状态控制 */
    disabled?: boolean | ((row: T | T[]) => boolean);
    /** 点击处理器（单行模式自动注入当前行） */
    handler?: (row?: T, selectedRows?: T[]) => void;
    /** 图标配置 */
    icon?: VNode | { selected: VNode; default: VNode };
    /** 二次确认配置 */
    confirm?: {
        title?: string | ((selected: T[]) => string);
        content: string | ((selected: T[]) => string);
        okType?: 'danger' | 'primary';
    };
    /** 下拉菜单子操作（type=dropdown时生效） */
    dropdownActions?: Array<Omit<this, 'dropdownActions'>>;
    /** 自定义渲染（覆盖默认渲染逻辑） */
    render?: (ctx: {
        row?: T;
        selectedRows: T[];
        defaultRender: () => VNode;
    }) => VNode;
}

export interface ViewerConfig {
    /** 查看模式布局 */
    layout?: 'vertical' | 'horizontal';
    /** 字段显示配置 */
    fields?: UnifiedFieldConfig[];
    /** 自定义渲染函数 */
    render?: (data: any) => VNode;
}

export interface FormConfig<T = any> {
    /** 表单字段配置 */
    fields: UnifiedFieldConfig[];
    /** 值转换器 */
    transformer?: (values: any) => T;
    /** 验证配置 */
    validation?: ValidationRule;
}

/** 表单配置 */
export interface FormConfig {
    layout?: 'horizontal' | 'vertical';
    items: FormItem[];
}

/** 表单项配置 */
interface FormItem {
    label: string;
    field: string;
    required?: boolean;
    component: VNode;
}

// 表单操作配置
export interface ActionConfig {
    /** 提交按钮配置 */
    submit?: {
        visible?: boolean;
        icon?: Component;
        text?: string;
        validate?: boolean; // 是否执行校验
    };
    /** 重置按钮配置 */
    reset?: {
        visible?: boolean;
        icon?: Component;
        text?: string;
    };
}

// 数据转换管道配置
export interface TransformPipeline {
    preProcessors?: ValueProcessor[]; // 预处理管道
    postProcessors?: ValueProcessor[]; // 后处理管道
}

/** 分页数据结构 */
export interface PaginatedData<T = any> {
    /** 数据列表 */
    list: T[]
    /** 数据总数 */
    total: number
    /** 其他分页信息 */
    [key: string]: any
}

export interface DeleteActionConfig {
    visible?: boolean
    confirmText?: string
    disabled?: (row: any) => boolean
}

export interface LoadingConfig {
    type?: 'spinner' | 'skeleton'
    rows?: number
}

export interface SelectableConfig {
    visible?: boolean
    selectable?: (row: any, index: number) => boolean
}

export interface EmptyStateConfig {
    text?: string
    image?: string
    slotName?: string
}

export interface ActionButton {
    label: string
    icon?: string
    type?: 'primary' | 'success' | 'warning' | 'danger'
    show?: (row: any) => boolean
}

export interface FixedActionConfig<T = any> {
    /** 查看操作配置（支持行级显隐） */
    view?: FixedViewConfig;

    /** 编辑操作增强配置 */
    edit?: ActionConfig<T>;

    /** 删除操作增强配置 */
    delete?: ActionConfig<T>;
}

export type FixedViewConfig<T = any> =
    | boolean
    | ((row: T) => boolean)
    | { visible?: boolean | ((row: T) => boolean) } & Omit<ActionConfig<T>, 'visible'>;

export interface ActionConfig<T = any> {
    visible: boolean | ((row: T) => boolean);
    /** 查看模式：弹窗/页面跳转 */
    mode?: SceneMode;
    /** 查看器配置 */
    viewerConfig?: ViewerConfig;
    /** 表单配置（当需要独立表单时使用） */
    formConfig?: FormConfig<T>;
    /** 行内编辑提交处理器 */
    onSave?: (newData: T, oldData: T) => Promise<boolean>;
    /** 支持批量确认模板 */
    confirm?: string | ((selectedRows: T[]) => string) | (() => Promise<boolean>);
    /** 批量删除最大限制 */
    maxBatch?: number;
    /** 删除后刷新策略 */
    refreshStrategy?: 'current' | 'all';
}
