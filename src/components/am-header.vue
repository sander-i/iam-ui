<script lang="ts" setup>

import { Setting } from "@element-plus/icons-vue";

type headerProps = {
  user_name: string
}

defineProps<headerProps>();

const emit = defineEmits<{
  (e: 'logout'): void;
}>();

</script>

<template>
  <el-row style="height: 100%;text-align: center;align-items: center;">
    <el-col :offset="0" :span="3">
      <div style="cursor: pointer;" @click="$router.push('/')">
        <el-icon>
          <img style="width: 30px" src="../assets/logo.svg" alt="Element logo" />
        </el-icon>
        <span style="font-size: 15px">
          用户管理平台
        </span>
      </div>
    </el-col>
    <el-col :offset="18" :span="3">
      <el-dropdown>
        <span class="el-dropdown-link">
          <el-text style="font-size: 15px">{{ user_name }}</el-text>
          <el-icon style="margin-top: 2px;margin-left: 3px; font-size: 18px">
            <setting />
          </el-icon>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item>后台管理</el-dropdown-item>
            <el-dropdown-item>个人中心</el-dropdown-item>
            <el-dropdown-item @click="emit('logout')">登出</el-dropdown-item>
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
}

.el-dropdown-link:focus {
  outline: 0;
}

.el-dropdown-link {
  outline: 0;
}
</style>