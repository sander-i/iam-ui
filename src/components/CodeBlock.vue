<template>
  <div class="code-block">
    <el-button class="copy-btn" size="small" text @click="copy">
      {{ copied ? '已复制' : '复制' }}
    </el-button>
    <pre><code>{{ code }}</code></pre>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ code: string }>()
const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

const copy = async () => {
  try {
    await navigator.clipboard.writeText(props.code)
    copied.value = true
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => { copied.value = false }, 2000)
  } catch {
    // 剪贴板不可用（非 https / 无权限）时降级为选区复制
    const range = document.createRange()
    const el = document.querySelector('.code-block code')
    if (el) {
      range.selectNodeContents(el)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      document.execCommand('copy')
      sel?.removeAllRanges()
      copied.value = true
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => { copied.value = false }, 2000)
    }
  }
}
</script>

<style scoped>
.code-block { position: relative; }
.code-block pre {
  margin: 0;
  padding: 12px 14px;
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  overflow: auto;
  max-height: 320px;
  font-size: 12px;
  line-height: 1.7;
  font-family: 'JetBrains Mono', Consolas, Menlo, monospace;
  color: var(--el-text-color-regular);
  white-space: pre;
}
.code-block .copy-btn {
  position: absolute;
  top: 6px;
  right: 8px;
  z-index: 1;
}
</style>
