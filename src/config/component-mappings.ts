// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import {
    ElInput, ElSelect, ElDatePicker,
    ElCheckboxGroup, ElRadioGroup, ElInputNumber,
    ElCascader, ElSwitch, ElSlider
} from 'element-plus'
import type { Component } from 'vue'

export type ComponentType =
    | 'input' | 'select' | 'date' | 'daterange'
    | 'checkbox' | 'radio' | 'number' | 'textarea'
    | 'cascader' | 'switch' | 'slider' | 'index' | 'custom'

export const COMPONENT_MAPPINGS: Record<ComponentType | 'default', Component> = {
    input: ElInput,
    select: ElSelect,
    date: ElDatePicker,
    daterange: ElDatePicker,
    checkbox: ElCheckboxGroup,
    radio: ElRadioGroup,
    number: ElInputNumber,
    textarea: ElInput,
    cascader: ElCascader,
    switch: ElSwitch,
    slider: ElSlider,
    index: ElInput,
    custom: ElInput,
    default: ElInput
} as const