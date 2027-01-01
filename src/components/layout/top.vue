<script lang="ts" setup>
import { Setting } from "@element-plus/icons-vue";
import PlatformSwitcher from '@/components/PlatformSwitcher.vue'

type headerProps = {
  user_name: string
}

defineProps<headerProps>();

const emit = defineEmits<{
  (e: 'logout'): void;
}>();

/** el-dropdown 必须用 command 机制：el-dropdown-item 的原生 @click 不触发 */
const handleCommand = (command: string) => {
  if (command === 'logout') {
    emit('logout')
  }
};
</script>

<template>
  <el-row style="height: 100%;text-align: center;align-items: center;">
    <el-col :offset="0" :span="2">
      <div class="logo-zone" style="cursor: pointer;" @click="$router.push('/')">
        <el-icon>
          <img style="width: 30px" src="@/assets/logo.svg" alt="Element logo" />
        </el-icon>
        <span class="logo-title">
          IAM 控制台
        </span>
      </div>
    </el-col>

    <!-- 平台切换器 -->
    <el-col :span="4">
      <PlatformSwitcher />
    </el-col>

    <el-col :offset="14" :span="3">
      <el-dropdown @command="handleCommand">
        <span class="el-dropdown-link">
          <el-text style="font-size: 15px">{{ user_name }}</el-text>
          <el-icon style="margin-top: 2px;margin-left: 3px; font-size: 18px">
            <setting />
          </el-icon>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="admin">后台管理</el-dropdown-item>
            <el-dropdown-item command="profile">个人中心</el-dropdown-item>
            <el-dropdown-item command="logout" divided>登出</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </el-col>
  </el-row>
</template>

<style scoped>
.el-dropdown-link {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 4px 10px;
  border-radius: 6px;
  transition: background-color 0.15s ease;
}
.el-dropdown-link:hover {
  background: var(--el-fill-color-light);
}
.el-dropdown-link:focus {
  outline: 0;
}
.logo-zone {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.logo-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
</style>
