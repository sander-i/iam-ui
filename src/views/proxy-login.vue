<script lang="ts" setup>

import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

onMounted(() => {
    // 直接跳转到首页，由 HTTP 拦截器处理 401 错误
    console.log("代理登录页面，准备跳转到首页")
    router.replace('/')
})

</script>

<template>
    <div class="proxy-login-loading">
        <el-icon class="is-loading" :size="30">
            <Loading />
        </el-icon>
        <p>正在验证登录...</p>
    </div>
</template>

<style scoped>
.proxy-login-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100vh;
    gap: 16px;
}
</style>