<template>
  <el-dropdown trigger="click" @command="handleSwitch">
    <span class="platform-switcher">
      <span class="platform-name">{{ currentName }}</span>
      <el-icon><ArrowDown /></el-icon>
    </span>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item
          v-for="p in store.platforms"
          :key="p.id"
          :command="String(p.id)"
          :class="{ 'is-active': String(p.id) === store.currentPlatformId }"
        >
          {{ p.name }}{{ p.console ? '（控制台）' : '' }}
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePlatformStore, setCurrentPlatform, ensurePlatformReady } from '@/store/platform'
import { authManager } from '@/auth/auth-manager'
import { ArrowDown } from '@element-plus/icons-vue'

const store = usePlatformStore()
const route = useRoute()
const router = useRouter()

const currentName = computed(() => {
  const p = store.platforms.find(p => String(p.id) === store.currentPlatformId)
  return p ? p.name : '未选择平台'
})

async function handleSwitch(id: string) {
  if (String(id) === store.currentPlatformId) return

  // 平台切换只改变数据范围：
  //   · 菜单树固定来自 IAM_CONSOLE（后端 /menu/tree 不读 X-Platform-Id），不重建路由；
  //   · 业务页面通过 platform store 的 version 重挂载，按新平台重新拉数据；
  //   · 按钮权限按新平台重新拉取。
  setCurrentPlatform(id)
  try {
    await authManager.refreshPermissions()
  } catch (e) {
    console.warn('[platform] 切换后刷新权限失败', e)
  }

  // 新平台下当前路由无权限：跳权限不足页（与路由守卫口径一致；超管全放行）
  const required = route.meta.permissions as string[] | undefined
  if (!store.superAdmin && required?.length) {
    const allowed = required.some(perm => authManager.permissions.includes(perm))
    if (!allowed) {
      await router.replace('/unauthorized')
    }
  }
}

// 首次进入初始化（共享 initPromise，防重复）；失败不阻断渲染，业务请求会再次触发初始化
ensurePlatformReady().catch((err) => console.warn('[platform] 初始化失败，将在下次请求时重试', err))
</script>

<style scoped>
.platform-switcher {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  color: var(--el-text-color-primary);
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 14px;
}
.platform-switcher:hover { background: var(--el-fill-color-light); }
.is-active { color: var(--el-color-primary); }
</style>
