// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type {
    ComponentType,
    UnifiedFieldConfig,
    ValidationRule,
    ViewMode,
    SceneMode,
    BaseDialogProps,
    EditDialogProps,
    DetailDialogProps,
    FixedActionConfig,
    FixedViewConfig,
    ActionConfig
} from '@/types/field-config.types'
import { COMPONENT_MAPPINGS } from '@/config/component-mappings'

/**
 * 字符串拼接
 * @param args 字符串
 * @returns 字符串
 */
export const concat = (
    ...args: string[]
) => {
    let result = ''
    args.forEach((arg) => {
        result += arg;
    })
    return result
}

export const shouldDisable = (
    field: UnifiedFieldConfig,
    isEditMode: boolean
): boolean => {
    return isEditMode && (field.disabledWhenEdit ?? false)
}

export const isPromise = (
    p: any
): p is Promise<unknown> => {
    return !!p && (typeof p === 'object'
        || typeof p === 'function')
        && typeof p.then === 'function'
}

export const getPlaceholder = (
    field: UnifiedFieldConfig
) => {
    if (field.type === 'daterange') {
        return {
            start: field.startPlaceholder || '开始时间',
            end: field.endPlaceholder || '结束时间'
        }
    }
    return field.placeholder || `请输入${field.label}`
}

export const isValidComponentType = (
    type?: string
): type is ComponentType => {
    return !!type && Object.keys(COMPONENT_MAPPINGS).includes(type)
}

// 类型守卫
export const isComponentType = (
    type?: string
): type is Exclude<keyof typeof COMPONENT_MAPPINGS, 'default'> => {
    const validKeys = Object.keys(COMPONENT_MAPPINGS)
        .filter(k => k !== 'default') as Array<ComponentType>
    return !!type && validKeys.includes(type as ComponentType)
}

export const getComponentType = (
    type?: ComponentType
) => {
    return isComponentType(type)
        ? COMPONENT_MAPPINGS[type]
        : COMPONENT_MAPPINGS.default
}

export const shouldRenderComponent = (
    field: UnifiedFieldConfig
) => {
    return isComponentType(field.type) || field.type === undefined
}

export const shouldBeReadonly = (
    field: UnifiedFieldConfig,
    mode?: ViewMode,
) => {
    if (!mode) {
        return false;
    }
    return mode === 'edit' && field.readonlyWhenEdit
}

export const shouldBeDisabled = (
    field: UnifiedFieldConfig,
    mode?: ViewMode
) => {
    if (!mode) {
        return false;
    }
    return mode === 'edit' && field.disabledWhenEdit
}

// 显隐控制核心逻辑（支持多级嵌套配置）
export const shouldShow = (
    field: UnifiedFieldConfig | undefined,
    context: {
        // 当前视图模式
        currentMode?: ViewMode;
        // 完整的表单数据（用于条件判断）
        formData: Record<string, any>;
        // 当前所在场景（table/search/form）
        sceneMode?: SceneMode;
    }
): boolean => {
    if (context?.currentMode === undefined || field === undefined) {
        return true;
    }

    // 优先级1：强制隐藏配置（最高优先级）
    if (field.hiddenIn?.includes(context.currentMode)) { return false };

    // 优先级2：模式专属配置处理
    const sceneConfig = context.sceneMode && field.modeConfig?.[context.sceneMode as keyof typeof field.modeConfig];
    if (sceneConfig?.hiddenIn?.includes(context.currentMode)) return false;

    // 优先级3：可见范围白名单
    const visibleIn = sceneConfig?.visibleIn || field.visibleIn;
    if (visibleIn && !visibleIn.includes(context.currentMode)) return false;

    // 优先级4：动态条件判断（showWhen）
    if (field.showWhen) {
        const conditionResult = evaluateCondition(
            field.showWhen,
            context.formData,
            field
        );
        if (!conditionResult) return false;
    }

    // 优先级5：场景专属可见性
    if (sceneConfig?.showWhen) {
        const sceneCondition = evaluateCondition(
            sceneConfig.showWhen,
            context.formData,
            field
        );
        if (!sceneCondition) return false;
    }

    return true;
};

/** 条件求值器（支持函数和表达式） */
export const evaluateCondition = (
    condition: UnifiedFieldConfig['showWhen'],
    formData: Record<string, any>,
    field: UnifiedFieldConfig
): boolean => {
    try {
        if (typeof condition === 'function') {
            return condition(formData);
        }

        if (typeof condition === 'string') {
            // 安全表达式解析（示例实现）
            return evaluateExpression(condition, { formData, field });
        }

        return true;
    } catch (e) {
        console.error(`[Field Visibility Error] 字段 ${field.prop} 条件判断异常:`, e);
        return true; // 降级处理
    }
};

/** 安全表达式求值（使用 Function 避免作用域污染） */
export const evaluateExpression = (
    expr: string,
    context: { formData: any; field: UnifiedFieldConfig }
): boolean => {
    try {
        const func = new Function(
            'ctx',
            `with(ctx) { try { return ${expr} } catch(e) { return false } }`
        );
        return func(context) !== false;
    } catch (e) {
        console.error(`[Expression Error] 表达式解析失败: ${expr}`, e);
        return false;
    }
};

export const mergeProps = (props: BaseDialogProps) => {
    if ('formData' in props) {
        return { ...props, mode: props.mode || 'add' } as EditDialogProps
    }
    return { ...props, emptyPlaceholder: '--' } as DetailDialogProps
}

export const getStatusLabel = (value: any, col: any) => {
    // 优先从 options 数组匹配
    const option = col.options?.find((opt: any) => opt.value === (value ?? col.defaultValue));

    return option?.label
        || (value ?? col.defaultValue !== undefined ? '启用' : '禁用')  // 兼容旧逻辑
        || '未知状态';
}

export const getStatusType = (value: any, col: any) => {
    return value ? 'success' : 'danger';  // 保持原有类型逻辑
}

export const buildValidationRules = (field: UnifiedFieldConfig, context: {
    currentMode: ViewMode;
    formData: any;
    isFieldHidden: boolean;
}) => {
    const rules: ValidationRule[] = [];

    // 处理 required 配置
    if (typeof field.required === 'boolean') {
        if (field.required) rules.push({ required: true });
    } else if (Array.isArray(field.required)) {
        if (field.required.includes(context.currentMode)) {
            rules.push({ required: true });
        }
    } else if (field.required?.scenarios) {
        if (field.required.scenarios.includes(context.currentMode)) {
            rules.push({ required: true });
        }
    } else if (field.required?.condition) {
        if (field.required.condition({
            mode: context.currentMode,
            formData: context.formData,
            isHidden: context.isFieldHidden
        })) {
            rules.push({ required: true });
        }
    }

    // 处理 silentRequired 配置
    if (field.silentRequired?.modes.includes(context.currentMode)) {
        rules.push({
            required: true,
            validator: (_, value, callback) => {
                // 自定义校验逻辑
                if (field.silentRequired?.validator) {
                    const err = field.silentRequired.validator(value);
                    return err ? callback(err) : callback();
                }
                // 默认校验逻辑
                if (value == null || value === '') {
                    return callback(`隐藏字段 ${field.label} 为必填项`);
                }
                callback();
            }
        });

        // 自动填充默认值
        if (context.isFieldHidden &&
            context.formData[field.prop] == null &&
            field.silentRequired.defaultValue !== undefined) {
            context.formData[field.prop] = field.silentRequired.defaultValue;
        }
    }

    return rules;
}

// 字段可见性判断函数
export const isFieldHidden = (field: UnifiedFieldConfig, context: {
    currentMode: ViewMode;
    formData: any;
    isFieldHidden: boolean;
}): boolean => {
    return (
        (field.hiddenIn?.includes(context.currentMode)) ||
        (field.visibleIn && !field.visibleIn.includes(context.currentMode)) ||
        (typeof field.showWhen === 'function' && !field.showWhen(context.formData))
    );
}

// 自动值注入中间件
export const silentRequiredMiddleware = (formData: any, fields: UnifiedFieldConfig[], mode: ViewMode) => {
    fields.forEach(field => {
        if (field.silentRequired?.modes.includes(mode)) {
            const isHidden = isFieldHidden(field, {
                currentMode: mode,
                formData: formData,
                isFieldHidden: false
            });
            if (isHidden && formData[field.prop] == null) {
                formData[field.prop] = typeof field.silentRequired.defaultValue === 'function'
                    ? field.silentRequired.defaultValue()
                    : field.silentRequired.defaultValue;
            }
        }
    });
}

// 类型守卫函数
const isViewConfigObject = (
    config: FixedViewConfig
): config is { visible?: boolean | ((row: any) => boolean) } => {
    return typeof config === 'object' && !Array.isArray(config)
}

export const isActionConfigObject = <T>(config: ActionConfig<T>): config is { visible: boolean | ((row: T) => boolean) } => {
    return typeof config === 'object' && 'visible' in config && 'mode' in config;
};

// 组件内解析方法
export const getActionVisibility = <T>(
    config: FixedViewConfig | undefined,
    row: T
): boolean => {
    if (!config === undefined) {
        return true
    }

    if (typeof config === 'function') {
        return config(row)
    }

    if (typeof config === 'boolean') {
        return config
    }

    if (config && typeof config === 'object') {
        if (isViewConfigObject(config)) {
            const visible = config.visible ?? true;
            return typeof visible === 'function' ? visible(row) : visible;
        }
    }

    return Boolean(config);
};