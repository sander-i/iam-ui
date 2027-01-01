<template>
  <div class="unauthorized-container">
    <!-- 核心提示区 -->
    <div class="warning-card">
      <el-icon class="warning-icon" :size="60" color="#E6A23C">
        <WarningFilled />
      </el-icon>
      <h1 class="warning-title">{{ $t('unauthorized.title') }}</h1>
      
      <!-- 动态错误信息 -->
      <div class="error-detail">
        <p>{{ $t('unauthorized.reason') }}：{{ errorMessage }}</p>
        <p v-if="lastVisitedPath" class="last-path">
          {{ $t('unauthorized.lastPath') }}: {{ lastVisitedPath }}
        </p>
      </div>
      <!-- 操作按钮组 -->
      <div class="action-buttons">
        <el-button 
          type="primary" 
          @click="handleBackToHome"
          icon="House">
          {{ $t('unauthorized.backHome') }}
        </el-button>
        
        <el-button 
          type="warning" 
          @click="handleRecheckPermissions"
          :loading="recheckLoading"
          icon="Refresh">
          {{ $t('unauthorized.recheck') }}
        </el-button>
        
        <el-button 
          type="info" 
          @click="handleContactSupport"
          icon="Phone">
          {{ $t('unauthorized.contact') }}
        </el-button>

        <!-- 退出登录：避免「无权限且退不出登录」的死局 -->
        <el-button 
          type="danger" 
          @click="handleLogout"
          :loading="logoutLoading"
          icon="SwitchButton">
          {{ $t('unauthorized.logout') }}
        </el-button>
      </div>
      <!-- 自动跳转提示 -->
      <div class="countdown-hint">
        <el-countdown 
          v-if="autoRedirect" 
          :value="redirectTime" 
          :format="countdownFormat"
          @finish="handleRedirect">
          <template #title>
            <span>{{ $t('unauthorized.autoRedirect') }}</span>
          </template>
        </el-countdown>
      </div>
    </div>
    <!-- 权限状态卡片 -->
    <div class="permission-status">
      <h3>{{ $t('unauthorized.currentStatus') }}</h3>
      <div class="status-item">
        <span class="label">{{ $t('unauthorized.account') }}:</span>
        <el-tag type="info">{{ currentUser }}</el-tag>
      </div>
      <div class="status-item">
        <span class="label">{{ $t('unauthorized.requiredRole') }}:</span>
        <el-tag v-for="role in requiredRoles" :key="role">
          {{ role }}
        </el-tag>
      </div>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { WarningFilled } from '@element-plus/icons-vue'
import { authManager } from '@/auth/auth-manager'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

// 状态管理
const recheckLoading = ref(false)
const redirectTime = ref(Date.now() + 1000 * 60 * 5) // 5分钟后自动跳转

// 用户信息（示例数据，需对接实际接口）
const currentUser = computed(() => localStorage.getItem('username') || 'Anonymous')
const requiredRoles = ref(['admin', 'supervisor'])
const lastVisitedPath = ref(route.query.from as string)

// 错误信息处理
const errorMessage = computed(() => {
  return route.query.error === 'expired' 
    ? t('unauthorized.errors.expired') 
    : t('unauthorized.errors.denied')
})

// 自动跳转控制
const autoRedirect = ref(true)
const countdownFormat = computed(() => 
  route.query.error === 'expired' ? 'HH:mm:ss' : 'mm:ss'
)

// 操作处理
const logoutLoading = ref(false)

/** 退出登录：清理本地会话并走 SSO 全局登出（避免无权限时退不出登录） */
const handleLogout = async () => {
  if (logoutLoading.value) return
  logoutLoading.value = true
  try {
    await authManager.logout()
  } catch (e) {
    console.error('退出登录失败', e)
    // 兜底：清本地会话后回登录入口
    authManager.clearSession()
    window.location.href = '/'
  } finally {
    logoutLoading.value = false
  }
}

const handleBackToHome = () => router.push('/')
const handleContactSupport = () => window.open('mailto:support@example.com')

const handleRecheckPermissions = async () => {
  try {
    recheckLoading.value = true
    // 实际对接权限校验接口
    await new Promise(resolve => setTimeout(resolve, 1000))
    router.replace({ path: route.query.from as string || '/' })
  } finally {
    recheckLoading.value = false
  }
}

const handleRedirect = () => {
  autoRedirect.value = false
  handleBackToHome()
}

onMounted(() => {
  if (route.query.error === 'expired') {
    localStorage.removeItem('sso_token')
  }
})
</script>
<style scoped>
.unauthorized-container {
  max-width: 800px;
  margin: 2rem auto;
  padding: 2rem;
}

.warning-card {
  background: #fef6eb;
  border-radius: 12px;
  padding: 2rem;
  text-align: center;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
}

.warning-icon {
  margin-bottom: 1rem;
}

.warning-title {
  color: #E6A23C;
  margin-bottom: 1.5rem;
}

.error-detail {
  background: #fff;
  border-radius: 8px;
  padding: 1rem;
  margin: 1.5rem 0;
  text-align: left;
}

.last-path {
  color: #666;
  font-size: 0.9em;
  margin-top: 0.5rem;
}

.action-buttons {
  display: flex;
  gap: 1rem;
  justify-content: center;
  margin: 2rem 0;
}

.countdown-hint {
  margin-top: 1.5rem;
  color: #666;
}

.permission-status {
  margin-top: 2rem;
  padding: 1.5rem;
  background: #f8f9fa;
  border-radius: 8px;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin: 1rem 0;
}

.label {
  color: #666;
  min-width: 120px;
  text-align: right;
}
</style>