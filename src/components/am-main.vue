<script lang="ts" setup>
import {inject, onMounted, ref, shallowRef} from 'vue'

const transfer = inject('transfer');

onMounted(() => {
  // 切换组件
  transfer.on('eventSwitchComponent', (comp: any) => {
    console.log("切换组件: {}", comp);
    dynamicBinding.value = comp;
  });
  // 刷新组件
  transfer.on('eventRefreshComponent', (comp: any) => {
    if (dynamicBinding.value == comp) {
      console.log("触发刷新组件缓存: {}", comp);
      compKey.value = Math.random();
    }
  });
});

const dynamicBinding = shallowRef<any>(undefined);
const compKey = ref(0);

</script>

<template>
  <keep-alive :key="compKey">
    <component :is="dynamicBinding"></component>
  </keep-alive>
</template>

<style scoped>

</style>