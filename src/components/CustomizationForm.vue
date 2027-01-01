<script setup lang="ts">
/**
 * 登录页定制化 v2 结构化表单（渲染层）。
 *
 * 模型读写逻辑在 `@/utils/customization-model`，字段与枚举严格对齐
 * sso-ui `src/customization/types.ts`：policy / allowed / allowHoliday /
 * autoSwitch.dayStart / spring-festival。
 */
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import {
  BASES, HOLIDAY_SKINS, LAYOUTS, SKINS, TOKEN_KEYS,
  displayLayout, emptyHoliday, emptyModel, modelToJson, parseModel,
  type CustomizationModel, type Extras, type HolidayDraft,
} from '@/utils/customization-model'

const props = withDefaults(defineProps<{
  /** 父组件持有的原始 JSON 字符串 */
  modelValue: string
  /** 正在校验/保存 */
  loading?: boolean
}>(), { loading: false })

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'validate', value: string): void
}>()

const model = reactive<CustomizationModel>(emptyModel())
/** 表单不管理的顶层字段（v1 legacy 段等），保存时原样回写 */
let extras: Extras = {}
const parseError = ref('')
const activeTab = ref('basic')

/** 只在外部值与上次输出不同时回读，避免打字过程被反复覆盖 */
let lastEmitted = ''
watch(() => props.modelValue, raw => {
  if (raw === lastEmitted) {
    // 与上次输出一致 → 必然可解析：清掉可能残留的解析错误。
    // 弹窗未 destroy-on-close，从上个不可解析的客户端切回本客户端时会走到这里。
    parseError.value = ''
    return
  }
  const { model: next, error, extras: nextExtras } = parseModel(raw, model)
  parseError.value = error
  if (error) {
    // 解析失败：不覆盖 model、不覆盖 extras，也不要回写父组件，
    // 否则会立刻用旧值冲掉用户手写的 JSON（或上一个客户端残留的配置）。
    // 唯一的恢复入口在「高级 JSON」页签，直接切过去引导用户重置。
    activeTab.value = 'json'
    return
  }
  extras = nextExtras
  Object.assign(model, next)
}, { immediate: true })

watch(model, () => {
  // 外部 JSON 尚不可解析时不回写，避免把手写内容或其它客户端的配置覆盖掉
  if (parseError.value) return
  const json = modelToJson(model, extras)
  lastEmitted = json
  emit('update:modelValue', json)
}, { deep: true })

const tokenRows = computed(() => TOKEN_KEYS.map(key => ({
  key,
  value: model.tokens[key] ?? '',
  set: (v: string) => {
    if (v.trim()) model.tokens[key] = v
    else delete model.tokens[key]
  },
})))

const jsonPreview = computed(() => modelToJson(model, extras))
/** 布局下拉的展示值：未配置时显示 split（但不会写进 JSON） */
const layoutValue = computed({
  get: () => displayLayout(model),
  set: (v: string) => { model.layout = v },
})

function addHoliday(): void {
  if (model.holidays.length >= 20) {
    ElMessage.warning('自定义节日最多 20 条')
    return
  }
  model.holidays.push(emptyHoliday(model.holidays.length))
}

function removeHoliday(index: number): void {
  model.holidays.splice(index, 1)
}

function moveHoliday(index: number, delta: number): void {
  const target = index + delta
  if (target < 0 || target >= model.holidays.length) return
  const [item] = model.holidays.splice(index, 1)
  model.holidays.splice(target, 0, item)
}

/** 内联日期输入框：每张节日卡片各维护一条待添加值（不再用 window.prompt） */
const dateDrafts = reactive<Record<string, { dates: string; annual: string }>>({})

function draftOf(key: string): { dates: string; annual: string } {
  if (!dateDrafts[key]) dateDrafts[key] = { dates: '', annual: '' }
  return dateDrafts[key]
}

/** YYYY-MM-DD 必须是真实存在的日期（与后端 isRealDate 同规则） */
function isRealDate(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) return false
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const date = new Date(Date.UTC(y, mo - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d
}

/** MM-DD 校验 */
function isMonthDay(value: string): boolean {
  const m = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.exec(value)
  return !!m
}

function addDate(holiday: HolidayDraft, kind: 'dates' | 'annual', key: string): void {
  const draft = draftOf(key)
  const raw = draft[kind]
  const value = raw.trim()
  if (!value) {
    ElMessage.warning(kind === 'dates' ? '请输入日期（YYYY-MM-DD）' : '请输入日期（MM-DD）')
    return
  }
  const ok = kind === 'dates' ? isRealDate(value) : isMonthDay(value)
  if (!ok) {
    ElMessage.warning(kind === 'dates'
      ? '日期格式应为 YYYY-MM-DD 且真实存在（如 2026-11-11）'
      : '日期格式应为 MM-DD（如 11-11）')
    return
  }
  if (!holiday[kind].includes(value)) {
    holiday[kind].push(value)
  }
  draft[kind] = ''
}

function removeDate(holiday: HolidayDraft, kind: 'dates' | 'annual', index: number): void {
  holiday[kind].splice(index, 1)
}

function toggleAllowed(base: string): void {
  const idx = model.theme.allowed.indexOf(base)
  if (idx >= 0) {
    if (model.theme.allowed.length <= 1) {
      ElMessage.warning('至少保留一种底色')
      return
    }
    model.theme.allowed.splice(idx, 1)
  } else {
    model.theme.allowed.push(base)
  }
}

function requestValidate(): void {
  if (parseError.value) {
    ElMessage.error('当前 JSON 无法解析，请重置为默认后再编辑')
    return
  }
  emit('validate', modelToJson(model, extras))
}

/** 解析失败时唯一的出口：放弃无法解析的原配置，重置为默认值并恢复回写 */
function resetToDefault(): void {
  parseError.value = ''
  extras = {}
  // 清空节日内联输入草稿，避免旧配置残留的无效日期出现在重置后新增的节日里
  for (const key of Object.keys(dateDrafts)) delete dateDrafts[key]
  Object.assign(model, emptyModel())
  const json = modelToJson(model, extras)
  lastEmitted = json
  emit('update:modelValue', json)
  ElMessage.success('已重置为默认配置，请重新编辑')
}

/**
 * 供父组件取当前表单 JSON。
 * 解析失败时返回 null（而不是 ''），避免与「清空定制化」的合法空值混淆。
 */
defineExpose({ toJson: (): string | null => (parseError.value ? null : modelToJson(model, extras)) })
</script>

<template>
  <div class="customization-form">
    <el-alert v-if="parseError" type="error" :closable="false" show-icon :title="parseError"
      description="表单已禁用：请在「高级 JSON」中点击「放弃原配置，重置为默认」后继续编辑。"
      style="margin-bottom:12px" />

    <el-tabs v-model="activeTab">
      <el-tab-pane label="品牌与布局" name="basic">
        <el-form label-width="120px" size="small" :disabled="!!parseError">
          <el-form-item label="Logo 地址">
            <el-input v-model="model.brand.logo" placeholder="/brand/logo.svg 或 https://…" />
          </el-form-item>
          <el-form-item label="标题">
            <el-input v-model="model.brand.title" placeholder="登录页标题" />
          </el-form-item>
          <el-form-item label="页脚">
            <el-input v-model="model.brand.footer" placeholder="© 2026 公司名" />
          </el-form-item>
          <el-form-item label="Favicon">
            <el-input v-model="model.brand.favicon" placeholder="https://…/favicon.ico" />
          </el-form-item>
          <el-form-item label="布局">
            <el-radio-group v-model="layoutValue">
              <el-radio-button v-for="l in LAYOUTS" :key="l" :value="l">{{ l }}</el-radio-button>
            </el-radio-group>
            <span class="hint" style="margin-left:8px">
              {{ model.layout ? '' : '未配置时按 split 渲染，保存不写入 layout' }}
            </span>
          </el-form-item>
          <el-form-item label="背景模式">
            <el-radio-group v-model="model.backgroundMode">
              <el-radio-button value="photo">照片</el-radio-button>
              <el-radio-button value="gradient">渐变</el-radio-button>
              <el-radio-button value="solid">纯色</el-radio-button>
            </el-radio-group>
            <span class="hint" style="margin-left:8px">{{ model.backgroundMode ? '' : '未配置时按照片渲染，保存不写入 backgroundMode' }}</span>
          </el-form-item>
          <el-form-item v-if="model.backgroundMode === 'solid'" label="纯色">
            <el-input v-model="model.backgroundColor" placeholder="#ffffff" />
          </el-form-item>
          <el-form-item label="浅色背景">
            <el-input v-model="model.assets.lightBackground" placeholder="/brand/bg-light.webp" />
          </el-form-item>
          <el-form-item label="深色背景">
            <el-input v-model="model.assets.darkBackground" placeholder="/brand/bg-dark.webp" />
          </el-form-item>
          <el-form-item label="浅色左图">
            <el-input v-model="model.assets.leftImage" placeholder="/brand/side-light.webp" />
          </el-form-item>
          <el-form-item label="深色左图">
            <el-input v-model="model.assets.leftImageDark" placeholder="/brand/side-dark.webp" />
          </el-form-item>
        </el-form>
      </el-tab-pane>

      <el-tab-pane label="主题策略" name="theme">
        <el-form label-width="120px" size="small" :disabled="!!parseError">
          <el-form-item label="策略">
            <el-radio-group v-model="model.theme.policy">
              <el-radio-button value="inherit">inherit</el-radio-button>
              <el-radio-button value="fixed">fixed</el-radio-button>
              <el-radio-button value="selectable">selectable</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <template v-if="model.theme.policy === 'fixed'">
            <el-form-item label="固定底色">
              <el-radio-group v-model="model.theme.fixed.base">
                <el-radio-button v-for="b in BASES" :key="b" :value="b">{{ b }}</el-radio-button>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="固定皮肤">
              <el-select v-model="model.theme.fixed.skin" style="width:100%">
                <el-option v-for="s in SKINS" :key="s" :label="s" :value="s" />
              </el-select>
            </el-form-item>
          </template>
          <el-form-item v-if="model.theme.policy === 'selectable'" label="允许底色">
            <el-checkbox-group :model-value="model.theme.allowed">
              <el-checkbox v-for="b in BASES" :key="b" :value="b" @change="toggleAllowed(b)">{{ b }}</el-checkbox>
            </el-checkbox-group>
          </el-form-item>
          <el-form-item label="允许节日">
            <el-switch v-model="model.theme.allowHoliday" />
          </el-form-item>
          <el-form-item label="平台时区">
            <el-input v-model="model.theme.timezone" placeholder="Asia/Shanghai" />
          </el-form-item>
          <el-divider content-position="left">自动切换</el-divider>
          <el-form-item label="启用自动">
            <el-switch v-model="model.theme.autoSwitch.enabled" />
          </el-form-item>
          <el-form-item label="白天开始">
            <el-time-select v-model="model.theme.autoSwitch.dayStart" start="00:00" step="00:30" end="23:30" style="width:140px" />
          </el-form-item>
          <el-form-item label="白天结束">
            <el-time-select v-model="model.theme.autoSwitch.dayEnd" start="00:00" step="00:30" end="23:30" style="width:140px" />
          </el-form-item>
          <el-form-item label="切换时区">
            <el-input v-model="model.theme.autoSwitch.timezone" placeholder="留空则用平台/用户时区" />
          </el-form-item>
          <el-form-item label="常驻皮肤">
            <el-select v-model="model.skin" clearable style="width:100%" placeholder="不设置">
              <el-option v-for="s in SKINS" :key="s" :label="s" :value="s" />
            </el-select>
          </el-form-item>
        </el-form>
      </el-tab-pane>

      <el-tab-pane label="色板令牌" name="tokens">
        <el-form label-width="120px" size="small" :disabled="!!parseError">
          <el-form-item v-for="row in tokenRows" :key="row.key" :label="row.key">
            <el-input :model-value="row.value" :placeholder="row.key === 'radius' ? '14px' : '#7c3aed'" @update:model-value="row.set" />
          </el-form-item>
          <el-alert type="info" :closable="false" show-icon
            title="仅白名单令牌生效；值含分号、花括号、url() 等会被后端丢弃" />
        </el-form>
      </el-tab-pane>

      <el-tab-pane :label="`自定义节日（${model.holidays.length}）`" name="holidays">
        <div class="holiday-toolbar">
          <el-button type="primary" size="small" :disabled="!!parseError" @click="addHoliday">新增节日</el-button>
          <span class="hint">最多 20 条；dates 为具体日期，annual 为每年重复</span>
        </div>
        <el-empty v-if="!model.holidays.length" description="暂无自定义节日" :image-size="70" />
        <el-card v-for="(h, i) in model.holidays" :key="i" shadow="never" class="holiday-card">
          <template #header>
            <div class="holiday-head">
              <span>#{{ i + 1 }} {{ h.name || h.id }}</span>
              <span class="ops">
                <el-button link size="small" :disabled="!!parseError || i === 0" @click="moveHoliday(i, -1)">上移</el-button>
                <el-button link size="small" :disabled="!!parseError || i === model.holidays.length - 1" @click="moveHoliday(i, 1)">下移</el-button>
                <el-button link type="danger" size="small" :disabled="!!parseError" @click="removeHoliday(i)">删除</el-button>
              </span>
            </div>
          </template>
          <el-form label-width="110px" size="small" :disabled="!!parseError">
            <el-form-item label="ID">
              <el-input v-model="h.id" placeholder="brand-day" />
            </el-form-item>
            <el-form-item label="名称">
              <el-input v-model="h.name" placeholder="品牌日" />
            </el-form-item>
            <el-form-item label="皮肤">
              <el-select v-model="h.skin" style="width:100%">
                <el-option v-for="s in HOLIDAY_SKINS" :key="s" :label="s" :value="s" />
              </el-select>
            </el-form-item>
            <el-form-item label="优先级">
              <el-input-number v-model="h.priority" :min="0" :max="1000" :step="10" />
              <span class="hint" style="margin-left:8px">默认 100</span>
            </el-form-item>
            <el-form-item label="随昼夜切换">
              <el-switch v-model="h.supportsBase" />
            </el-form-item>
            <el-form-item v-if="!h.supportsBase" label="固定底色">
              <el-radio-group v-model="h.defaultBase">
                <el-radio-button v-for="b in BASES" :key="b" :value="b">{{ b }}</el-radio-button>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="具体日期">
              <div class="tag-list">
                <el-tag v-for="(d, di) in h.dates" :key="d" closable size="small" @close="removeDate(h, 'dates', di)">{{ d }}</el-tag>
              </div>
              <div class="date-add">
                <el-input
                  v-model="draftOf(h.id + '-' + i).dates"
                  size="small"
                  placeholder="2026-11-11"
                  style="width:130px"
                  @keyup.enter="addDate(h, 'dates', h.id + '-' + i)"
                />
                <el-button size="small" @click="addDate(h, 'dates', h.id + '-' + i)">添加</el-button>
              </div>
            </el-form-item>
            <el-form-item label="每年重复">
              <div class="tag-list">
                <el-tag v-for="(d, di) in h.annual" :key="d" closable size="small" @close="removeDate(h, 'annual', di)">{{ d }}</el-tag>
              </div>
              <div class="date-add">
                <el-input
                  v-model="draftOf(h.id + '-' + i).annual"
                  size="small"
                  placeholder="11-11"
                  style="width:110px"
                  @keyup.enter="addDate(h, 'annual', h.id + '-' + i)"
                />
                <el-button size="small" @click="addDate(h, 'annual', h.id + '-' + i)">添加</el-button>
              </div>
            </el-form-item>
            <el-form-item label="强调色">
              <el-input v-model="h.tokens.accent" placeholder="#ff4d6d" />
            </el-form-item>
            <el-form-item label="辅助色">
              <el-input v-model="h.tokens.accent2" placeholder="#ffd166" />
            </el-form-item>
            <el-form-item label="浅色背景">
              <el-input v-model="h.assets.lightBackground" placeholder="/brand/brandday-light.webp" />
            </el-form-item>
            <el-form-item label="深色背景">
              <el-input v-model="h.assets.darkBackground" placeholder="/brand/brandday-dark.webp" />
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="功能" name="features">
        <el-form label-width="140px" size="small" :disabled="!!parseError">
          <el-form-item label="允许注册">
            <el-switch v-model="model.features.allowRegister" />
          </el-form-item>
          <el-form-item label="心跳间隔（秒）">
            <el-input-number v-model="model.features.heartbeatIntervalSeconds" :min="0" :max="60" />
          </el-form-item>
        </el-form>
      </el-tab-pane>

      <el-tab-pane label="高级 JSON" name="json">
        <el-input :model-value="jsonPreview" type="textarea" :rows="18" readonly />
        <div class="hint" style="margin-top:8px">表单实时生成的 JSON；保存时会经 SSO 校验并以归一化结果落库。</div>
        <div v-if="parseError" style="margin-top:8px">
          <el-button size="small" type="warning" plain @click="resetToDefault">放弃原配置，重置为默认</el-button>
          <span class="hint" style="margin-left:8px">当前 JSON 无法解析，表单已停止回写；如需保留原内容请关闭弹窗后直接改后端配置。</span>
        </div>
      </el-tab-pane>
    </el-tabs>

    <div class="form-actions">
      <el-button size="small" :loading="loading" @click="requestValidate">校验配置</el-button>
    </div>
  </div>
</template>

<style scoped>
.customization-form { width: 100%; }
.holiday-toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
.holiday-card { margin-bottom: 10px; }
.holiday-head { display: flex; justify-content: space-between; align-items: center; font-size: 13px; }
.tag-list { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.date-add { display: flex; gap: 6px; margin-top: 6px; align-items: center; }
.form-actions { margin-top: 8px; }
.hint { color: var(--el-text-color-secondary); font-size: 12px; }
</style>
