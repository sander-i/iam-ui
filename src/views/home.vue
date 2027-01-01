<script lang="ts" setup>
import { computed } from "vue"
import { useRoute } from 'vue-router'
import LAside from "@/components/layout/l-aside.vue";
import Top from "@/components/layout/top.vue";
import Bottom from "@/components/layout/bottom.vue";

import { authManager } from '@/auth/auth-manager'
import { authConfig } from '@/auth/auth-config'
import { usePlatformStore } from '@/store/platform'
const route = useRoute()
const platformStore = usePlatformStore()

// 独立页面（如登录页）：不渲染系统布局，直接全屏渲染 router-view
const isStandalone = computed(() => !!route.meta.standalone)

// 顶部用户名：am 模式取后端资料中的用户名，mock 模式显示模拟用户
const userName = computed(() => {
    const p: any = authManager.userProfileRef.value
    // am 模式后端返回扁平资料（realName/account），sso 模式是 user.name
    const name = p?.realName || p?.user?.name || p?.account
    if (name) return name
    return authConfig().authMode === 'mock' ? '模拟用户' : '未登录'
})

// const verifyCookieId = ref<number | null>(null);
// const renewalCookieId = ref<number | null>(null);

// onMounted(async () => {
//   // 四鲲秒检查一次cookie
//   verifyCookieId.value = window.setInterval(verifyLogin, 10000);
//   // 一鲲时刷新一次cookie
//   renewalCookieId.value = window.setInterval(renewalCookie, 9000000);
// });

// onUnmounted(() => {
//   if (verifyCookieId.value) {
//     window.clearInterval(verifyCookieId.value);
//   }
//   if (renewalCookieId.value) {
//     window.clearInterval(renewalCookieId.value);
//   }
// });

// const verifyLogin = async () => {
//   const isLoggedIn = await authManager.verifyLogin()
//   if (!isLoggedIn) {
//     router.push('/proxyLogin')
//   }
// }

// const renewalCookie = async () => {
//   console.log("自动续约当前用户cookie");
//   // putRenewal().then(res => {
//   //   // console.log("自动续约cookie：{}", res);
//   // }).catch(err => {
//   //   console.error(err);
//   // });
// }

// 清理数据的统一方法
const clearAuthData = async () => {
  await authManager.logout()
}

</script>

<template>
  <!-- 独立页面：全屏渲染，不带系统布局 -->
  <div v-if="isStandalone" class="standalone-page">
    <router-view />
  </div>

  <!-- 系统布局 -->
  <el-container v-else class="layout-container-demo">
    <el-header>
      <top :user_name="userName" @logout="clearAuthData" />
    </el-header>

    <el-container>
      <el-aside width="200px">
        <l-aside />
      </el-aside>
      <el-main>
        <!-- 平台切换仅重挂载业务页（重新拉取当前平台数据），侧边菜单与路由不变 -->
        <router-view :key="platformStore.version" />
      </el-main>
    </el-container>
    <el-footer height="36px">
      <bottom />
    </el-footer>
  </el-container>
</template>

<style scoped src="@/assets/styles/home.scss"></style>
