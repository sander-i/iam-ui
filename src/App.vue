<template>
  <div id="app">
    <el-watermark :font="fontConfig" number="15" :content="currentUser">
      <Home />
    </el-watermark>
  </div>
</template>
<script setup lang="ts">
import { inject, onMounted, onUnmounted, ref } from "vue"
import { useAppConfig } from "@/app.config";

import Home from "@/views/home.vue";

const { fontConfig, currentUser } = useAppConfig();

// const verifyCookieId = ref<number | null>(null);

// onMounted(() => {
//   authManager.localVerifyLogin();
//   verifyCookieId.value = window.setInterval(authManager.localVerifyLogin(), 10000);
// })

// onUnmounted(() => {
//   if (verifyCookieId.value) {
//     window.clearInterval(verifyCookieId.value);
//   }
// })
</script>
<style scoped src="@/assets/styles/app.scss"></style>
