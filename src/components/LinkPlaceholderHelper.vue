<template>
  <div class="ph-helper">
    <el-alert v-if="duplicates.length" type="warning" :closable="false" show-icon
      title="检测到重复链接，可用占位符统一管理，或忽略继续手填" style="margin-bottom:8px" />
    <div v-for="d in duplicates" :key="d.url" class="ph-row">
      <span class="ph-url">{{ d.url }}</span>
      <span class="ph-count">×{{ d.count }}</span>
      <el-input v-model="d.placeholder" size="small" style="width:120px" placeholder="占位符，如 {HOST}" />
      <el-button size="small" type="primary" plain :disabled="!validName(d.placeholder)"
        @click="apply(d)">替换为占位符</el-button>
      <el-button v-if="d.applied" size="small" type="success" plain @click="restore(d)">还原手填</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { replaceExact } from '@/utils/link-placeholder'

/**
 * 链接占位符助手。
 * fields: [getter 返回字符串字段, setter 回写]；重复出现 ≥2 次的链接（按整行/整值）可替换为占位符。
 * values 通过 get/set 闭包读写父组件 reactive 表单，避免 props 双向同步问题。
 */
const props = defineProps<{
  fields: { get: () => string; set: (v: string) => void }[]
  /** 触发重新扫描的表单快照（JSON 串即可） */
  scanKey: string
}>()

interface Dup { url: string; count: number; placeholder: string; applied: boolean; backups: { set: (v: string) => void; value: string }[] }

const duplicates = reactive<Dup[]>([])

const scan = () => {
  const counter = new Map<string, number>()
  for (const f of props.fields) {
    for (const line of splitValues(f.get())) {
      if (line) counter.set(line, (counter.get(line) ?? 0) + 1)
    }
  }
  const found: Dup[] = []
  for (const [url, count] of counter) {
    if (count >= 2) {
      const prev = duplicates.find((d) => d.url === url)
      found.push(prev ?? reactive({ url, count, placeholder: suggest(url), applied: false, backups: [] }))
    }
  }
  duplicates.splice(0, duplicates.length, ...found)
}

const splitValues = (v: string): string[] => {
  if (!v) return []
  // JSON 数组形态
  const t = v.trim()
  if (t.startsWith('[')) {
    try { return JSON.parse(t).map((x: any) => String(x)) } catch { /* 按行处理 */ }
  }
  return v.split('\n').map((x) => x.trim())
}

const suggest = (url: string) => {
  try {
    const u = new URL(url)
    const host = u.hostname.replace(/^www\./, '').split('.')[0] || 'HOST'
    return '{' + host.toUpperCase() + '}'
  } catch {
    return '{HOST}'
  }
}

const validName = (p: string) => /^\{[A-Za-z][A-Za-z0-9_-]*\}$/.test(p.trim())

const apply = (d: Dup) => {
  d.backups = []
  const placeholder = d.placeholder.trim()
  for (const f of props.fields) {
    const cur = f.get()
    if (!cur) continue
    const replaced = replaceExact(cur, d.url, placeholder)
    if (replaced !== cur) {
      d.backups.push({ set: f.set, value: cur })
      f.set(replaced)
    }
  }
  d.applied = true
}

const restore = (d: Dup) => {
  for (const b of d.backups) b.set(b.value)
  d.applied = false
}

watch(() => props.scanKey, scan, { immediate: true })

defineExpose({
  /** 提交前检查：返回仍在使用的占位符列表（空 = 全部已还原或未使用） */
  activePlaceholders: computed(() => duplicates.filter((d) => d.applied && validName(d.placeholder))),
})
</script>

<style scoped>
.ph-helper { width: 100%; }
.ph-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
  flex-wrap: wrap;
}
.ph-url {
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: Consolas, monospace;
  font-size: 12px;
  color: var(--el-text-color-regular);
}
.ph-count { color: var(--el-color-warning); font-size: 12px; }
</style>
