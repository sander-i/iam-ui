// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * 登录页定制化 v2 表单模型（纯函数，无 Vue 依赖）。
 *
 * 字段与枚举严格对齐 sso-ui `src/customization/types.ts` 与
 * `docs/examples/*.json`：policy / allowed / allowHoliday / autoSwitch.dayStart / spring-festival。
 * 组件 `CustomizationForm.vue` 只负责渲染，读写走这里，便于单测。
 */

export const SKINS = ['default', 'national-day', 'mid-autumn', 'spring-festival']
export const HOLIDAY_SKINS = [...SKINS, 'brand']
export const LAYOUTS = ['split', 'centered', 'minimal', 'fullscreen']
export const BACKGROUND_MODES = ['photo', 'gradient', 'solid'] as const
export const BASES = ['light', 'dark']
export const POLICIES = ['inherit', 'fixed', 'selectable']
export const TOKEN_KEYS = [
  'accent', 'accent2', 'accentSoft',
  'bg', 'surface', 'surfaceDark',
  'text', 'textMuted',
  'radius', 'fontSans',
] as const

export interface HolidayDraft {
  id: string
  name: string
  dates: string[]
  annual: string[]
  skin: string
  supportsBase: boolean
  defaultBase: 'light' | 'dark'
  priority: number
  tokens: { accent: string; accent2: string }
  assets: { lightBackground: string; darkBackground: string }
}

export interface CustomizationModel {
  version: 2
  brand: { logo: string; title: string; footer: string; favicon: string }
  /** '' 表示未配置（输出时省略；渲染时兜底 split） */
  layout: string
  /** '' 表示未配置（输出时省略；前端按 photo 渲染） */
  backgroundMode: string
  /** solid 模式纯色；'' 表示未配置 */
  backgroundColor: string
  assets: { lightBackground: string; darkBackground: string; leftImage: string; leftImageDark: string }
  tokens: Record<string, string>
  theme: {
    policy: string
    fixed: { base: string; skin: string }
    allowed: string[]
    allowHoliday: boolean
    timezone: string
    autoSwitch: { enabled: boolean; dayStart: string; dayEnd: string; timezone: string }
  }
  skin: string
  holidays: HolidayDraft[]
  features: { allowRegister: boolean; heartbeatIntervalSeconds: number }
}

/**
 * 表单不管理的顶层字段（v1 的 `style` / `web` / `android`、`clientId` 等）。
 * 原样保留并随保存回写，避免编辑 v1 老配置时丢失 `opacities` / `align` / `background`
 * 这类没有 v2 等价物的数据。
 */
export type Extras = Record<string, unknown>

/** 表单管理的顶层键 */
const MANAGED_KEYS = new Set([
  'version', 'brand', 'layout', 'backgroundMode', 'backgroundColor',
  'assets', 'tokens', 'theme', 'skin', 'holidays', 'features',
])

/** 渲染用布局：未配置时兜底 split */
export function displayLayout(model: CustomizationModel): string {
  return LAYOUTS.includes(model.layout) ? model.layout : 'split'
}

export function isDict(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback
}

function num(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback
}

function strList(v: unknown, allowed?: readonly string[]): string[] {
  if (!Array.isArray(v)) return []
  const out = v.filter((x): x is string => typeof x === 'string')
  return allowed ? out.filter(x => allowed.includes(x)) : out
}

function strMap(v: unknown, allowed: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {}
  if (!isDict(v)) return out
  for (const key of allowed) {
    const value = v[key]
    if (typeof value === 'string' && value.trim()) out[key] = value
  }
  return out
}

export function emptyHoliday(index: number): HolidayDraft {
  return {
    id: `holiday-${index + 1}`,
    name: '',
    dates: [],
    annual: [],
    skin: 'brand',
    supportsBase: true,
    defaultBase: 'light',
    priority: 100,
    tokens: { accent: '', accent2: '' },
    assets: { lightBackground: '', darkBackground: '' },
  }
}

export function emptyModel(): CustomizationModel {
  return {
    version: 2,
    brand: { logo: '', title: '', footer: '', favicon: '' },
    layout: '',
    backgroundMode: '',
    backgroundColor: '',
    assets: { lightBackground: '', darkBackground: '', leftImage: '', leftImageDark: '' },
    tokens: {},
    theme: {
      policy: 'inherit',
      fixed: { base: 'light', skin: 'default' },
      allowed: ['light', 'dark'],
      allowHoliday: true,
      timezone: '',
      autoSwitch: { enabled: true, dayStart: '06:00', dayEnd: '18:00', timezone: '' },
    },
    skin: '',
    holidays: [],
    features: { allowRegister: true, heartbeatIntervalSeconds: 5 },
  }
}

function toDraft(raw: unknown, index: number): HolidayDraft {
  const h = isDict(raw) ? raw : {}
  const tokens = isDict(h.tokens) ? h.tokens : {}
  const assets = isDict(h.assets) ? h.assets : {}
  return {
    id: str(h.id, `holiday-${index + 1}`),
    name: str(h.name),
    dates: strList(h.dates),
    annual: strList(h.annual),
    skin: HOLIDAY_SKINS.includes(str(h.skin)) ? str(h.skin) : 'brand',
    supportsBase: bool(h.supportsBase, true),
    defaultBase: str(h.defaultBase) === 'dark' ? 'dark' : 'light',
    priority: num(h.priority, 100),
    tokens: { accent: str(tokens.accent), accent2: str(tokens.accent2) },
    assets: {
      lightBackground: str(assets.lightBackground),
      darkBackground: str(assets.darkBackground),
    },
  }
}

/**
 * JSON 字符串 → 表单模型。
 *
 * @returns `{ model, error }`；`error` 非空表示无法解析（此时 model 为上一次的值）
 */
export function parseModel(
  raw: string,
  current?: CustomizationModel,
): { model: CustomizationModel; error: string; extras: Extras } {
  if (!raw || !raw.trim()) {
    return { model: emptyModel(), error: '', extras: {} }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (e: any) {
    return {
      model: current ?? emptyModel(),
      error: '当前 JSON 无法解析：' + (e?.message ?? '格式错误'),
      extras: {},
    }
  }
  if (!isDict(parsed)) {
    return { model: current ?? emptyModel(), error: '定制化配置必须是 JSON 对象', extras: {} }
  }
  const extras: Extras = {}
  for (const [key, value] of Object.entries(parsed)) {
    if (!MANAGED_KEYS.has(key)) extras[key] = value
  }
  const theme = isDict(parsed.theme) ? parsed.theme : {}
  const fixed = isDict(theme.fixed) ? theme.fixed : {}
  const auto = isDict(theme.autoSwitch) ? theme.autoSwitch : {}
  const brand = isDict(parsed.brand) ? parsed.brand : {}
  const assets = isDict(parsed.assets) ? parsed.assets : {}
  const features = isDict(parsed.features) ? parsed.features : {}
  const holidays = Array.isArray(parsed.holidays) ? parsed.holidays : []
  const allowed = strList(theme.allowed, BASES)

  return {
    error: '',
    extras,
    model: {
      version: 2,
      brand: {
        logo: str(brand.logo),
        title: str(brand.title),
        footer: str(brand.footer),
        favicon: str(brand.favicon),
      },
      // 未配置就是空串，渲染时用 displayLayout() 兜底，避免把 'split' 写进库
      layout: LAYOUTS.includes(str(parsed.layout)) ? str(parsed.layout) : '',
      // 未配置就是空串，渲染时按 photo 兜底
      backgroundMode: BACKGROUND_MODES.includes(str(parsed.backgroundMode) as any)
        ? str(parsed.backgroundMode)
        : '',
      backgroundColor: str(parsed.backgroundColor),
      assets: {
        lightBackground: str(assets.lightBackground),
        darkBackground: str(assets.darkBackground),
        leftImage: str(assets.leftImage),
        leftImageDark: str(assets.leftImageDark),
      },
      tokens: strMap(parsed.tokens, TOKEN_KEYS),
      theme: {
        policy: POLICIES.includes(str(theme.policy)) ? str(theme.policy) : 'inherit',
        fixed: {
          base: BASES.includes(str(fixed.base)) ? str(fixed.base) : 'light',
          skin: SKINS.includes(str(fixed.skin)) ? str(fixed.skin) : 'default',
        },
        allowed: allowed.length ? allowed : ['light', 'dark'],
        allowHoliday: bool(theme.allowHoliday, true),
        timezone: str(theme.timezone),
        autoSwitch: {
          enabled: bool(auto.enabled, true),
          dayStart: str(auto.dayStart, '06:00'),
          dayEnd: str(auto.dayEnd, '18:00'),
          timezone: str(auto.timezone),
        },
      },
      skin: SKINS.includes(str(parsed.skin)) ? str(parsed.skin) : '',
      holidays: holidays.map((h, i) => toDraft(h, i)),
      features: {
        allowRegister: bool(features.allowRegister, true),
        heartbeatIntervalSeconds: num(features.heartbeatIntervalSeconds, 5),
      },
    },
  }
}

function compact(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) {
    if (v === '' || v === undefined || v === null) continue
    if (Array.isArray(v) && v.length === 0) continue
    if (isDict(v) && Object.keys(v).length === 0) continue
    out[k] = v
  }
  return out
}

/** 默认 autoSwitch：与之一致时不必写入 JSON，避免“只打开表单就改动配置” */
const DEFAULT_AUTO = { enabled: true, dayStart: '06:00', dayEnd: '18:00', timezone: '' }

function isDefaultAuto(auto: CustomizationModel['theme']['autoSwitch']): boolean {
  return auto.enabled === DEFAULT_AUTO.enabled
    && auto.dayStart === DEFAULT_AUTO.dayStart
    && auto.dayEnd === DEFAULT_AUTO.dayEnd
    && auto.timezone === DEFAULT_AUTO.timezone
}

/** 表单模型 → JSON 字符串（省略空值与默认值；extras 原样回写，保留 v1 legacy 段） */
export function modelToJson(model: CustomizationModel, extras: Extras = {}): string {
  const holidays = model.holidays.map((h, i) => {
    const tokens = compact(h.tokens)
    const assets = compact(h.assets)
    return compact({
      id: h.id || `holiday-${i + 1}`,
      name: h.name || h.id,
      dates: h.dates,
      annual: h.annual,
      skin: h.skin,
      supportsBase: h.supportsBase,
      defaultBase: h.defaultBase,
      priority: h.priority,
      tokens: Object.keys(tokens).length ? tokens : undefined,
      assets: Object.keys(assets).length ? assets : undefined,
    })
  })
  const auto = isDefaultAuto(model.theme.autoSwitch) ? {} : compact(model.theme.autoSwitch)
  const theme = compact({
    policy: model.theme.policy,
    fixed: model.theme.policy === 'fixed' ? model.theme.fixed : undefined,
    allowed: model.theme.policy === 'selectable' ? model.theme.allowed : undefined,
    allowHoliday: model.theme.allowHoliday,
    timezone: model.theme.timezone,
    autoSwitch: Object.keys(auto).length ? auto : undefined,
  })
  const payload: Record<string, unknown> = {
    // 先铺 extras（legacy style/web/android 等），表单字段随后覆盖同名键
    ...extras,
    ...compact({
      version: 2,
      brand: compact(model.brand),
      // 空串表示未配置：不写入，渲染时兜底 split
      layout: model.layout,
      backgroundMode: model.backgroundMode,
      // 仅 solid 模式写入纯色（compact 会省略空串）
      backgroundColor: model.backgroundMode === 'solid' ? model.backgroundColor : '',
      assets: compact(model.assets),
      tokens: model.tokens,
      theme,
      skin: model.skin,
      features: model.features,
    }),
  }
  // holidays 始终输出（空数组表示“无自定义节日”，与契约一致）
  payload.holidays = holidays
  return JSON.stringify(payload, null, 2)
}
