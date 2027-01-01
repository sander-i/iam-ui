<script lang="ts" setup>

import {reactive} from 'vue';
import Home from "@/views/home.vue";

const watermarkText = reactive([
]);

</script>

<template>
  <div class="watermark-container">
    <el-watermark
        :text="watermarkText"
        :angle="0"
        :width="'100%'"
        :height="'100%'"
        :alpha="0.3"
        :color="'#ccc'"
    />
    <Home/>
  </div>
</template>

<style>
.watermark-container {
  width: 100%;
  height: 100vh; /* 根据需要设置容器的大小 */
  position: relative;
}
</style>