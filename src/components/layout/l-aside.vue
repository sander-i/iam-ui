<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getMenuTree } from '../../request/apis/menu-api'

interface MenuVo {
  id: number;
  code?: string;
  name: string;
  path: string;
  icon?: string;
  children?: MenuVo[];
}

const menuTree = ref<MenuVo[]>([]);

// Element Plus 图标名全集（按需导入，避免 resolveComponent 告警）
import {
  Odometer, Platform, UserFilled, Lock, Document, DataBoard, Connection, TrendCharts,
  Histogram, Timer, Files, Link, Refresh, User, Postcard, OfficeBuilding, Avatar,
  Key, Grid, Menu, SwitchButton, Cpu, Coin, Tickets, EditPen, Bell, Folder as FolderIcon, List as ListIcon
} from '@element-plus/icons-vue'
const ICON_MAP: Record<string, any> = {
  Odometer, Platform, UserFilled, Lock, Document, DataBoard, Connection, TrendCharts,
  Histogram, Timer, Files, Link, Refresh, User, Postcard, OfficeBuilding, Avatar,
  Key, Grid, Menu, SwitchButton, Cpu, Coin, Tickets, EditPen, Bell,
  // code 前缀兜底
  dashboard: Odometer, plat: Platform, idm: UserFilled, auth: Lock, audit: Document,
}

// 二级菜单按完整路径精细映射（避免同组图标雷同）
const PATH_ICON: Record<string, any> = {
  '/dashboard/overview': DataBoard,
  '/dashboard/online': Connection,
  '/dashboard/login-trend': TrendCharts,
  '/dashboard/user-growth': Histogram,
  '/dashboard/session-duration': Timer,
  '/system/platform': Platform,
  '/platform/access': Link,
  '/system/platform-resource': Refresh,
  '/system/user': User,
  '/system/account': Postcard,
  '/system/org': OfficeBuilding,
  '/system/role': Avatar,
  '/system/authorize': Key,
  '/system/permission': Grid,
  '/system/button': SwitchButton,
  '/system/api': Cpu,
  '/system/data': Coin,
  '/system/menu': Menu,
  '/audit/login': Tickets,
  '/audit/oper': EditPen,
  '/audit/change': Bell,
}
const resolveIcon = (m: MenuVo): any => {
  const name = m.icon?.trim()
  if (name && ICON_MAP[name]) return ICON_MAP[name]
  if (m.path && PATH_ICON[m.path]) return PATH_ICON[m.path]
  const prefix = m.path?.split('/')[1]
  if (prefix && ICON_MAP[prefix]) return ICON_MAP[prefix]
  return Menu
}
const menuLoaded = ref(false);
const route = useRoute();
const router = useRouter();



onMounted(() => {
  queryMenuList();
});

const queryMenuList = () => {
  getMenuTree({}).then(res => {
    menuLoaded.value = true;
    if (res.data && res.data.length > 0) {
      // 递归过滤 name/path 为空的菜单（空 path 会导致 el-menu index=null 与点击失效）
      const clean = (menus: MenuVo[]): MenuVo[] =>
        (menus || [])
          .filter(m => m.name && m.path)
          .map(m => (m.children && m.children.length ? { ...m, children: clean(m.children) } : m));
      menuTree.value = clean(res.data) || [];
    } else {
      menuTree.value = [];
    }
  }).catch(err => {
    menuLoaded.value = true;
    menuTree.value = [];
    console.error('queryMenuList error:', err);
  });
};
</script>

<template>
  <el-scrollbar style="height: 100%">
    <el-menu
      v-if="menuTree.length"
      unique-opened
      router
      :default-active="route.path"

    >
      <template v-for="menu in menuTree" :key="menu.id">
        <!-- 带子菜单的目录 -->
        <el-sub-menu v-if="menu.children && menu.children.length > 0" :index="menu.path">
          <template #title>
            <el-icon><component :is="resolveIcon(menu)" /></el-icon>
            <span>{{ menu.name }}</span>
          </template>
          <template v-for="child in menu.children" :key="child.id">
            <el-sub-menu v-if="child.children && child.children.length > 0" :index="child.path">
              <template #title>
                <el-icon><component :is="resolveIcon(child)" /></el-icon>
                <span>{{ child.name }}</span>
              </template>
              <el-menu-item v-for="grandChild in child.children" :key="grandChild.id" :index="grandChild.path">
                <el-icon><component :is="resolveIcon(grandChild)" /></el-icon>
                <span>{{ grandChild.name }}</span>
              </el-menu-item>
            </el-sub-menu>
            <el-menu-item v-else :index="child.path">
              <el-icon><component :is="resolveIcon(child)" /></el-icon>
              <span>{{ child.name }}</span>
            </el-menu-item>
          </template>
        </el-sub-menu>
        <!-- 无子菜单的可点击菜单 -->
        <el-menu-item v-else :index="menu.path">
          <el-icon><component :is="resolveIcon(menu)" /></el-icon>
          <span>{{ menu.name }}</span>
        </el-menu-item>
      </template>
    </el-menu>
    <!-- 平台无菜单资源时的引导：切换新接入平台后避免侧边栏空白 -->
    <div v-else-if="menuLoaded" class="menu-empty">
      <p class="menu-empty-text">当前平台暂无菜单资源</p>
      <el-button link type="primary" @click="router.push('/system/platform-resource')">
        前往「平台资源同步」同步资源
      </el-button>
      <el-button link @click="queryMenuList">重新加载</el-button>
    </div>
  </el-scrollbar>
</template>

<style scoped>
.el-menu {
  border-right: none;
  padding: 6px 8px;
}
.el-menu :deep(.el-menu-item),
.el-menu :deep(.el-sub-menu__title) {
  border-radius: 6px;
  margin: 2px 0;
  height: 40px;
  line-height: 40px;
  transition: background-color 0.15s ease, color 0.15s ease;
}
.el-menu :deep(.el-menu-item:hover),
.el-menu :deep(.el-sub-menu__title:hover) {
  background: var(--el-color-primary-light-9);
}
.el-menu :deep(.el-menu-item.is-active) {
  background: var(--el-color-primary-light-8);
  font-weight: 600;
  /* 文字压回正文色。
   * Element Plus 默认给激活项用 --el-color-primary 作文字色，压在
   * primary-light-8 底上实测只有 3.98:1，低于 14px 文字的 4.5:1；
   * 强调交给底色与 600 字重，正文保持可读。 */
  color: var(--ds-color-text);
}
.el-menu :deep(.el-icon) {
  margin-right: 6px;
}
.menu-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 32px 12px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  text-align: center;
}
.menu-empty-text { margin: 0; }
</style>