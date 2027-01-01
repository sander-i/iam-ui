<template>
    <el-dropdown @command="changeLanguage">
      <el-button type="text">
        {{ currentLang }}
        <el-icon class="el-icon--right"><arrow-down /></el-icon>
      </el-button>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item command="en">English</el-dropdown-item>
          <el-dropdown-item command="zh">中文</el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </template>
  <script setup>
  import { useI18n } from 'vue-i18n'
  import { computed } from 'vue'
  
  const { locale } = useI18n()
  const currentLang = computed(() => locale.value.toUpperCase())
  
  const changeLanguage = (lang) => {
    locale.value = lang
    localStorage.setItem('lang', lang)
  }
  </script>