<template>
  <div class="page-section">
  <el-card shadow="never">
    <template #header>
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="card-title">平台接入</span>
        <el-button type="primary" v-permission="'plat:client:create'" @click="create">新建客户端</el-button>
      </div>
    </template>

    <el-table :data="rows" stripe v-loading="loading" border>
      <el-table-column prop="clientId" label="Client ID" width="220" show-overflow-tooltip />
      <el-table-column label="所属平台" width="150">
        <template #default="{ row }">{{ platformName(row.platformId) }}</template>
      </el-table-column>
      <el-table-column prop="name" label="名称" width="150" show-overflow-tooltip />
      <el-table-column prop="clientType" label="类型" width="100" />
      <el-table-column prop="scope" label="授权范围" min-width="140" show-overflow-tooltip />
      <el-table-column prop="redirectUris" label="回调白名单" min-width="190" show-overflow-tooltip />
      <el-table-column prop="logoutCallbackUrl" label="登出回调" min-width="150" show-overflow-tooltip />
      <el-table-column prop="status" label="状态" width="80" :formatter="statusFmt" />
      <el-table-column prop="remark" label="备注" min-width="110" show-overflow-tooltip />
      <el-table-column prop="createTime" label="创建时间" width="170" />
      <el-table-column label="操作" width="340" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openCopy(row)">复制</el-button>
          <el-button link type="primary" v-permission="'plat:client:update'" @click="edit(row)">编辑</el-button>
          <el-button link type="primary" v-permission="'plat:client:guide'" @click="openGuide(row)">接入指南</el-button>
          <el-button link type="primary" v-permission="'plat:client:download'" @click="downloadPkg(row)">接入包</el-button>
          <el-button link type="warning" v-permission="'plat:client:secret'" @click="resetSecret(row)">重置密钥</el-button>
          <el-button link type="danger" v-permission="'plat:client:delete'" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination">
      <el-pagination background layout="total, sizes, prev, pager, next, jumper" :total="total"
        v-model:current-page="page" v-model:page-size="size" @current-change="load" @size-change="onSize" />
    </div>
  </el-card>
  </div>

  <!-- 复制客户端：预填源配置 + 原链接/替换链接一键替换 -->
  <el-dialog v-model="copyVisible" title="复制客户端" width="620px" class="app-form-dialog">
    <el-alert type="info" :closable="false" show-icon
      :title="copyAlertTitle"
      style="margin-bottom:12px" />
    <el-form :model="copyForm" label-width="130px">
      <el-form-item label="客户端名称" required>
        <el-input v-model="copyForm.name" />
      </el-form-item>
      <el-form-item label="回调白名单">
        <el-input v-model="copyForm.redirectUris" type="textarea" :rows="2" />
      </el-form-item>
      <el-form-item label="登出回跳白名单">
        <el-input v-model="copyForm.postLogoutRedirectUris" type="textarea" :rows="2" />
      </el-form-item>
      <el-form-item label="登出异步通知">
        <el-input v-model="copyForm.logoutCallbackUrl" />
      </el-form-item>
      <el-form-item label="原链接">
        <el-input v-model="copyForm.fromUrl" placeholder="配置中要被替换的链接，如 http://old-app.cn" />
      </el-form-item>
      <el-form-item label="替换链接">
        <el-input v-model="copyForm.toUrl" placeholder="替换后的新链接，如 http://new-app.cn" />
      </el-form-item>
      <el-form-item label=" ">
        <el-button type="warning" plain :disabled="!copyForm.fromUrl || !copyForm.toUrl" @click="applyReplace">一键替换</el-button>
      </el-form-item>
      <el-form-item label="替换结果预览">
        <div class="replace-preview">
          <div v-for="pv in replacePreview" :key="pv.field" class="replace-line">
            <span class="field">{{ pv.field }}</span>
            <span v-if="pv.changed" class="old">{{ pv.before }} → {{ pv.after }}</span>
            <span v-else class="same">{{ pv.after || '（空）' }}</span>
          </div>
        </div>
      </el-form-item>
      <el-form-item label="重复链接">
        <LinkPlaceholderHelper ref="copyPh" :fields="copyPhFields" :scan-key="copyScanKey" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="copyVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitCopy">创建副本</el-button>
      </div>
    </template>
  </el-dialog>
  <!-- 定制化 v2：结构化表单 + 高级 JSON + 实时预览 -->
  <el-dialog v-model="custVisible" title="登录页定制化" width="1080px" top="4vh" class="app-form-dialog cust-dialog">
    <div class="cust-layout">
      <div class="cust-form">
        <CustomizationForm
          ref="custFormRef"
          v-model="custJson"
          :loading="custBusy"
          @validate="onValidateCustomization"
        />
      </div>
      <div class="cust-preview">
        <div class="cust-preview-head">
          <span>实时预览</span>
          <el-select v-model="previewAt" size="small" style="width:170px" @change="refreshPreview">
            <el-option label="当前时刻" value="" />
            <el-option label="白天 10:00" value="10:00" />
            <el-option label="夜间 21:00" value="21:00" />
          </el-select>
        </div>
        <iframe
          v-if="previewSrc"
          :key="previewSrc"
          :src="previewSrc"
          class="cust-preview-frame"
          title="登录页预览"
        />
        <div v-else class="cust-preview-empty">
          {{ previewHint || '保存后可用预览（需 client_id）' }}
        </div>
      </div>
    </div>
    <template #footer>
      <div class="dialog-footer">
        <span v-if="custWarnings.length" class="cust-warn">校验警告 {{ custWarnings.length }} 条（非法条目将被丢弃）</span>
        <span v-if="!custLoadOk" class="cust-warn">配置未成功读取，禁止保存</span>
        <el-button @click="custVisible = false">取消</el-button>
        <el-button :loading="custBusy" @click="onValidateCustomization(custJson)">仅校验</el-button>
        <el-button type="danger" plain :loading="custBusy" :disabled="!custLoadOk" @click="clearCustomization">清除配置</el-button>
        <el-button type="primary" :loading="custBusy" :disabled="!custLoadOk" @click="saveCustomization">保存</el-button>
      </div>
    </template>
  </el-dialog>

  <el-dialog v-model="dialogVisible" :title="editing ? '编辑客户端' : '新建客户端'" width="620px" class="app-form-dialog">
    <el-form :model="form" label-width="130px">
      <el-form-item label="客户端名称" required>
        <el-input v-model="form.name" placeholder="如：订单系统 Web 端" />
      </el-form-item>
      <el-form-item label="客户端类型" required>
        <el-select v-model="form.clientType" style="width:100%">
          <el-option v-for="t in clientTypes" :key="t" :label="t" :value="t" />
        </el-select>
      </el-form-item>
      <el-form-item label="回调白名单">
        <el-input v-model="form.redirectUris" type="textarea" :rows="2" placeholder='JSON 数组，如 ["http://app.cn/cb"]' />
      </el-form-item>
      <el-form-item label="登出回跳白名单">
        <el-input v-model="form.postLogoutRedirectUris" type="textarea" :rows="2" placeholder='JSON 数组，如 ["http://app.cn/"]' />
      </el-form-item>
      <el-form-item label="登出异步通知">
        <el-input v-model="form.logoutCallbackUrl" placeholder="http://app.cn/logout-notify" />
      </el-form-item>
      <el-form-item label="重复链接">
        <LinkPlaceholderHelper ref="editPh" :fields="editPhFields" :scan-key="editScanKey" />
      </el-form-item>
      <el-form-item label="授权范围">
        <el-input v-model="form.scope" type="textarea" :rows="2" placeholder='JSON 数组，如 ["openid","profile"]' />
      </el-form-item>
      <el-form-item label="登录页定制化">
        <div class="customization-cell">
          <el-button size="small" :disabled="!editing" @click="openCustomization">
            {{ editing ? '编辑定制化配置' : '保存后编辑定制化' }}
          </el-button>
          <span class="customization-hint">
            {{ hasCustomization(form.loginCustomization) ? '已配置 ' + form.loginCustomization.length + ' 字符' : '未配置' }}
          </span>
        </div>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="form.status" style="width:100%">
          <el-option label="启用" :value="1" />
          <el-option label="停用" :value="0" />
        </el-select>
      </el-form-item>
      <el-form-item label="备注">
        <el-input v-model="form.remark" type="textarea" :rows="2" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit">提交</el-button>
      </div>
    </template>
  </el-dialog>

  <el-dialog v-model="guideVisible" title="接入指南" width="1100px" top="4vh" class="app-form-dialog guide-dialog">
    <template v-if="guide">
      <!-- 富版：SSO 代理返回，含 pom/yml/前后端/nginx -->
      <el-tabs v-if="isRichGuide">
        <el-tab-pane label="概览">
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="Client ID" :span="2">{{ guide.clientId }}</el-descriptions-item>
            <el-descriptions-item label="名称">{{ guide.name }}</el-descriptions-item>
            <el-descriptions-item label="类型">{{ guide.clientType }}</el-descriptions-item>
            <el-descriptions-item label="SDK 版本">{{ guide.sdkVersion }}</el-descriptions-item>
            <el-descriptions-item label="接入包">{{ guide.packagePath || "（下载接入包获取）" }}</el-descriptions-item>
          </el-descriptions>
          <h4>依赖安装说明</h4>
          <CodeBlock :code="guide.installNote || '（无）'" />
        </el-tab-pane>
        <el-tab-pane label="Maven 依赖">
          <CodeBlock :code="guide.pomXml || '（无）'" />
        </el-tab-pane>
        <el-tab-pane label="配置">
          <el-alert type="warning" :closable="false" show-icon title="配置中含真实密钥，请勿泄露到公开仓库" style="margin-bottom:8px" />
          <CodeBlock :code="guide.ymlConf || '（无）'" />
        </el-tab-pane>
        <el-tab-pane label="后端接入">
          <CodeBlock :code="guide.backendGuide || '（无）'" />
        </el-tab-pane>
        <el-tab-pane label="前端接入">
          <CodeBlock :code="guide.frontendGuide || '（无）'" />
        </el-tab-pane>
        <el-tab-pane label="Nginx">
          <CodeBlock :code="guide.nginxConf || '（无）'" />
        </el-tab-pane>
      </el-tabs>

      <!-- 简版：SSO 不可达时的本地降级 -->
      <template v-else>
        <el-descriptions :column="1" border>
          <el-descriptions-item label="Client ID">{{ guide.clientId }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ guide.clientType }}</el-descriptions-item>
          <el-descriptions-item label="回调白名单">{{ guide.redirectUris }}</el-descriptions-item>
          <el-descriptions-item label="授权范围">{{ guide.scope }}</el-descriptions-item>
        </el-descriptions>
        <el-alert type="info" :closable="false" show-icon title="当前为简版指南（SSO 服务未连通），详细配置请启动 SSO 服务后重试" style="margin:10px 0" />
        <h4>OIDC 端点</h4>
        <el-table :data="endpointRows" border size="small">
          <el-table-column prop="name" label="用途" width="120" />
          <el-table-column prop="path" label="路径" />
        </el-table>
        <h4>接入步骤</h4>
        <ol class="steps">
          <li v-for="(s, i) in guide.steps" :key="i">{{ s }}</li>
        </ol>
      </template>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import httpRequest from '@/request'
import { downloadFile } from '@/utils/download'
import CodeBlock from '@/components/CodeBlock.vue'
import LinkPlaceholderHelper from '@/components/LinkPlaceholderHelper.vue'
import CustomizationForm from '@/components/CustomizationForm.vue'
import { normalizeLoadedCustomization, hasCustomization } from '@/utils/customization-response'
import { usePlatformStore, ensurePlatformReady } from '@/store/platform'
import { runtimePath } from '@/config/runtime'

const platformStore = usePlatformStore()
const platformName = (id: any) => platformStore.platforms.find((p: any) => String(p.id) === String(id))?.name ?? String(id ?? '-')

const rows = ref<any[]>([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const size = ref(20)
const dialogVisible = ref(false)
const saving = ref(false)
const editing = ref(false)
const editingClientId = ref('')
const guideVisible = ref(false)
const guide = ref<any>(null)
const clientTypes = ['web-bff', 'web-spa', 'android', 'ios', 'macos']

const isRichGuide = computed(() => !!guide.value?.pomXml)

const endpointRows = computed(() => {
  const e = guide.value?.endpoints ?? {}
  return Object.keys(e).map(k => ({ name: k, path: e[k] }))
})

const editPh = ref<InstanceType<typeof LinkPlaceholderHelper>>()
const editPhFields = computed(() => [
  { get: () => form.redirectUris, set: (v: string) => { form.redirectUris = v } },
  { get: () => form.postLogoutRedirectUris, set: (v: string) => { form.postLogoutRedirectUris = v } },
  { get: () => form.logoutCallbackUrl, set: (v: string) => { form.logoutCallbackUrl = v } },
])
const editScanKey = computed(() => JSON.stringify([form.redirectUris, form.postLogoutRedirectUris, form.logoutCallbackUrl, dialogVisible.value]))
const emptyForm = () => ({
  name: '', clientType: 'web-bff', redirectUris: '',
  postLogoutRedirectUris: '', logoutCallbackUrl: '', scope: '',
  loginCustomization: '', status: 1, remark: ''
})
const form = reactive(emptyForm())

const statusFmt = (_r: any, _c: any, v: any) => (v === 1 ? '启用' : '停用')

const load = async () => {
  await ensurePlatformReady()
  loading.value = true
  try {
    const res: any = await httpRequest({ url: '/iam/api/v1/platform/clients', method: 'get', params: { page: page.value, size: size.value } } as any)
    rows.value = res?.data?.list ?? res?.data ?? []
    total.value = res?.data?.total ?? rows.value.length
  } finally {
    loading.value = false
  }
}
const onSize = () => { page.value = 1; load() }

const create = () => {
  editing.value = false; editingClientId.value = ''
  Object.assign(form, emptyForm())
  dialogVisible.value = true
}

const copyVisible = ref(false)
const copyAlertTitle = computed(() =>
  '正在复制 "' + (copySource.value?.name ?? '') + '"（' + (copySource.value?.clientId ?? '') + '），提交后生成新客户端')
const copySource = ref<any>(null)
const copyForm = reactive({ name: '', redirectUris: '', postLogoutRedirectUris: '', logoutCallbackUrl: '', fromUrl: '', toUrl: '' })

const openCopy = (row: any) => {
  copySource.value = row
  Object.assign(copyForm, {
    name: (row.name ?? '') + '-副本',
    redirectUris: row.redirectUris ?? '',
    postLogoutRedirectUris: row.postLogoutRedirectUris ?? '',
    logoutCallbackUrl: row.logoutCallbackUrl ?? '',
    fromUrl: '', toUrl: '',
  })
  copyVisible.value = true
}

/** 把所有链接字段中的原链接串替换为替换链接 */
const applyReplace = () => {
  const from = copyForm.fromUrl.trim()
  const to = copyForm.toUrl.trim()
  if (!from || !to) return
  const rep = (v: string) => (v ? v.split(from).join(to) : v)
  copyForm.redirectUris = rep(copyForm.redirectUris)
  copyForm.postLogoutRedirectUris = rep(copyForm.postLogoutRedirectUris)
  copyForm.logoutCallbackUrl = rep(copyForm.logoutCallbackUrl)
  ElMessage.success('替换完成')
}

const copyPh = ref<InstanceType<typeof LinkPlaceholderHelper>>()
const copyPhFields = computed(() => [
  { get: () => copyForm.redirectUris, set: (v: string) => { copyForm.redirectUris = v } },
  { get: () => copyForm.postLogoutRedirectUris, set: (v: string) => { copyForm.postLogoutRedirectUris = v } },
  { get: () => copyForm.logoutCallbackUrl, set: (v: string) => { copyForm.logoutCallbackUrl = v } },
])
const copyScanKey = computed(() => JSON.stringify([copyForm.redirectUris, copyForm.postLogoutRedirectUris, copyForm.logoutCallbackUrl]))
const replacePreview = computed(() => {
  const from = copyForm.fromUrl.trim()
  const to = copyForm.toUrl.trim()
  const rep = (v: string) => (v ? v.split(from).join(to) : v)
  return [
    { field: '回调白名单', value: copyForm.redirectUris },
    { field: '登出回跳白名单', value: copyForm.postLogoutRedirectUris },
    { field: '登出异步通知', value: copyForm.logoutCallbackUrl },
  ].map((it) => ({
    field: it.field,
    before: it.value,
    after: from && to ? rep(it.value) : it.value,
    changed: !!(from && to) && rep(it.value) !== it.value,
  }))
})

const submitCopy = async () => {
  if (!copyForm.name) { ElMessage.warning('请填写客户端名称'); return }
  saving.value = true
  try {
    const res: any = await httpRequest({ url: '/iam/api/v1/platform/clients', method: 'post', data: {
      name: copyForm.name, clientType: copySource.value?.clientType ?? 'web-bff',
      redirectUris: copyForm.redirectUris || null, postLogoutRedirectUris: copyForm.postLogoutRedirectUris || null,
      logoutCallbackUrl: copyForm.logoutCallbackUrl || null, scope: copySource.value?.scope ?? null,
      status: copySource.value?.status ?? 1, remark: (copySource.value?.remark ?? '') ? (copySource.value.remark + '（复制自 ' + copySource.value.clientId + '）') : '',
    } } as any)
    if (res && res.success === false) { ElMessage.error(res.message || '复制失败'); return }
    ElMessage.success('副本创建成功')
    copyVisible.value = false
    load()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '复制失败')
  } finally {
    saving.value = false
  }
}
const edit = (row: any) => {
  editing.value = true; editingClientId.value = row.clientId
  Object.assign(form, emptyForm(), {
    name: row.name ?? '', clientType: row.clientType ?? 'web-bff',
    redirectUris: row.redirectUris ?? '', postLogoutRedirectUris: row.postLogoutRedirectUris ?? '',
    logoutCallbackUrl: row.logoutCallbackUrl ?? '', scope: row.scope ?? '',
    loginCustomization: row.loginCustomization ?? '', status: row.status ?? 1, remark: row.remark ?? '',
  })
  dialogVisible.value = true
}

const submit = async () => {
  if (!form.name) { ElMessage.warning('请填写客户端名称'); return }
  saving.value = true
  try {
    // 后端已忽略此字段（定制化改由 /customization 专用接口负责），不要提交，避免误清
    const payload = {
      name: form.name, clientType: form.clientType,
      redirectUris: form.redirectUris || null, postLogoutRedirectUris: form.postLogoutRedirectUris || null,
      logoutCallbackUrl: form.logoutCallbackUrl || null, scope: form.scope || null,
      status: form.status, remark: form.remark,
    }
    if (editing.value) {
      const res: any = await httpRequest({ url: '/iam/api/v1/platform/clients/' + editingClientId.value, method: 'put', data: payload } as any)
      // 后端业务失败走 HTTP 200 + success:false
      if (res && res.success === false) { ElMessage.error(res.message || '保存失败'); return }
      ElMessage.success('保存成功')
    } else {
      const res: any = await httpRequest({ url: '/iam/api/v1/platform/clients', method: 'post', data: payload } as any)
      if (res && res.success === false) { ElMessage.error(res.message || '创建失败'); return }
      ElMessage.success('创建成功，Client ID: ' + (res?.data?.client?.clientId ?? '') + ' / Secret（仅显示一次）: ' + (res?.data?.clientSecret ?? ''))
    }
    dialogVisible.value = false
    load()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '提交失败')
  } finally {
    saving.value = false
  }
}

const openGuide = async (row: any) => {
  try {
    const res: any = await httpRequest({ url: '/iam/api/v1/platform/clients/' + row.clientId + '/guide', method: 'get' } as any)
    guide.value = res?.data ?? null
    guideVisible.value = true
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '获取接入指南失败')
  }
}

const downloadPkg = async (row: any) => {
  try {
    await downloadFile('/iam/api/v1/platform/clients/' + row.clientId + '/package', 'sso-client-' + row.clientId + '.zip')
  } catch (e: any) {
    ElMessage.error(e?.message || '下载失败')
  }
}

const resetSecret = async (row: any) => {
  try { await ElMessageBox.confirm('重置后旧密钥立即失效，确定继续？', '警告', { type: 'warning' }) } catch { return }
  try {
    const res: any = await httpRequest({ url: '/iam/api/v1/platform/clients/' + row.clientId + '/secret', method: 'post' } as any)
    ElMessageBox.alert('新 Client Secret（仅显示一次，请立即保存）：' + (res?.data ?? ''), '重置成功')
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '重置失败')
  }
}

// ---------------- 定制化 v2 对话框 ----------------
const custVisible = ref(false)
const custBusy = ref(false)
const custJson = ref('')
/** 本次打开时定制化是否成功从后端读取；false 时禁止保存，避免空 body 把库中配置清空 */
const custLoadOk = ref(true)
const custWarnings = ref<string[]>([])
const custFormRef = ref<InstanceType<typeof CustomizationForm>>()
const previewAt = ref('')
/** 预览地址基址：/app-config.js 的 ssoPreviewUrl > VITE_SSO_PREVIEW_URL；都未配置时给出显式提示 */
const ssoPreviewBase = runtimePath(
  'ssoPreviewUrl',
  import.meta.env.VITE_SSO_PREVIEW_URL as string | undefined,
  ''
)
const previewConfigured = !!ssoPreviewBase

/** 预览地址：sso-ui /preview/web?client_id=…&at=…（at 按平台时区解释） */
const previewSrc = computed(() => {
  if (!editingClientId.value || !previewConfigured) return ''
  const base = ssoPreviewBase.replace(/\/$/, '')
  const params = new URLSearchParams({ client_id: editingClientId.value })
  if (previewAt.value) {
    const today = new Date().toISOString().slice(0, 10)
    params.set('at', `${today}T${previewAt.value}`)
  }
  // 背景模式/纯色参与 URL，使 iframe 的 :key 变化而重建
  let cust: any = null
  try { cust = JSON.parse(custJson.value || '{}') } catch { cust = null }
  const mode = typeof cust?.backgroundMode === 'string' ? cust.backgroundMode : ''
  const color = typeof cust?.backgroundColor === 'string' ? cust.backgroundColor : ''
  if (mode) params.set('bg', mode)
  if (color) params.set('bgc', color)
  return `${base}/preview/web?${params.toString()}`
})

const previewHint = computed(() =>
  previewConfigured ? '' : '未配置 VITE_SSO_PREVIEW_URL，预览不可用')

function refreshPreview(): void {
  // iframe 的 :key 绑定 previewSrc，变更即重建
}

/**
 * 打开定制化对话框：先从 AM 取**归一化后的 v2**（v1 存量在服务端升级），
 * 表单永远只面对 v2；取不到时退回列表行里的原始值，并提示。
 */
async function openCustomization(): Promise<void> {
  if (!editingClientId.value) {
    ElMessage.warning('请先保存客户端，再配置登录页定制化')
    return
  }
  custWarnings.value = []
  custBusy.value = true
  custLoadOk.value = false
  try {
    const res: any = await httpRequest({
      url: '/iam/api/v1/platform/clients/' + editingClientId.value + '/customization',
      method: 'get',
    } as any)
    // 后端业务失败走 HTTP 200 + success:false，拦截器不会 reject
    if (res && res.success === false) {
      throw new Error(res.message || '读取定制化失败')
    }
    const loaded = normalizeLoadedCustomization(res?.data)
    custJson.value = loaded.json
    custLoadOk.value = true
    if (loaded.abnormal) {
      ElMessage.warning('原配置异常，已按空配置载入')
    }
  } catch (e: any) {
    const msg = e?.response?.data?.message || e?.message || '读取定制化失败'
    ElMessage.error(msg + '（已回退为列表中的原始配置，且禁止保存）')
    custJson.value = hasCustomization(form.loginCustomization) ? form.loginCustomization : ''
  } finally {
    custBusy.value = false
  }
  custVisible.value = true
}

/**
 * 调用校验接口。
 *
 * @param json   待校验 JSON
 * @param opts   silent=true 时不在成功路径弹提示（保存前的静默校验）
 * @returns 是否通过（结构非法或请求失败均为 false）
 */
async function validateOnly(json: string, opts: { silent?: boolean } = {}): Promise<{ ok: boolean; customization: any }> {
  if (!editingClientId.value || !json.trim()) return { ok: true, customization: null }
  try {
    const res: any = await httpRequest({
      url: '/iam/api/v1/platform/clients/' + editingClientId.value + '/customization/validate',
      method: 'post',
      data: json,
      headers: { 'Content-Type': 'application/json' },
    } as any)
    // 后端业务失败以 200 + success:false 返回，拦截器不会 reject，必须显式判断
    if (res && res.success === false) {
      throw new Error(res.message || '校验失败')
    }
    const warnings: string[] = res?.data?.warnings ?? []
    // customization 是对象（SSO 归一化结果），不是字符串，不需要再 parse
    const customization = res?.data?.customization ?? null
    custWarnings.value = warnings
    if (warnings.length && !opts.silent) {
      ElMessageBox.alert(warnings.join('\n'), '校验通过，但以下条目会被丢弃', { type: 'warning' })
    } else if (!opts.silent) {
      ElMessage.success('校验通过')
    }
    return { ok: true, customization }
  } catch (e: any) {
    custWarnings.value = []
    const msg = e?.response?.data?.message || e?.message || '校验失败'
    if (!opts.silent) {
      ElMessage.error(msg)
    } else {
      console.warn('[customization] 保存前校验失败：', msg)
    }
    return { ok: false, customization: null }
  }
}

async function onValidateCustomization(json: string): Promise<void> {
  if (!editingClientId.value) {
    ElMessage.warning('请先保存客户端')
    return
  }
  if (!json || !json.trim()) {
    custWarnings.value = []
    ElMessage.info('配置为空，保存将清除定制化')
    return
  }
  custBusy.value = true
  try {
    await validateOnly(json)
  } finally {
    custBusy.value = false
  }
}

/**
 * 显式清除定制化：PUT 空 body，后端会把该客户端的登录页定制化清成 NULL。
 * 有二次确认，且只在成功读取过配置时可用（避免读取失败时误清）。
 */
async function clearCustomization(): Promise<void> {
  if (!editingClientId.value) return
  if (!custLoadOk.value) {
    ElMessage.error('定制化配置未成功读取，请重新打开对话框后再操作')
    return
  }
  try {
    await ElMessageBox.confirm(
      '将清除该客户端的登录页定制化配置，清除后需重新配置，确定继续？',
      '确认清除定制化',
      { type: 'warning' },
    )
  } catch {
    return
  }
  custBusy.value = true
  try {
    const res: any = await httpRequest({
      url: '/iam/api/v1/platform/clients/' + editingClientId.value + '/customization',
      method: 'put',
      // 必须真正空 body：本实例默认 Content-Type 是 application/json，
      // axios 会把 data:'' 序列化成两个字面量 `""`，后端按「非法 JSON 对象」拒绝（实测 B0001）。
      // 传 undefined 才会发出空 body，后端才会把配置清成 NULL。
      data: undefined,
      headers: { 'Content-Type': 'application/json' },
    } as any)
    if (res && res.success === false) {
      throw new Error(res.message || '清除失败')
    }
    custJson.value = ''
    custWarnings.value = []
    form.loginCustomization = ''
    ElMessage.success('定制化已清除')
    custVisible.value = false
    load()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '清除失败')
  } finally {
    custBusy.value = false
  }
}

/**
 * 保存定制化：**必须先校验**，校验通过才落库。
 * 校验失败（结构非法/SSO 不可达）直接中止，不允许把脏配置写进库。
 * 空配置会清空库中定制化，必须二次确认（后端对空 body 返回 success:true）。
 * 落库的是 SSO 归一化结果，因此保存后用 customization 覆盖界面显示。
 */
async function saveCustomization(): Promise<void> {
  if (!editingClientId.value) return
  if (!custLoadOk.value) {
    ElMessage.error('定制化配置未成功读取，请重新打开对话框后再保存')
    return
  }
  const json = custJson.value || ''
  let customization: any = null
  if (json.trim()) {
    const r = await validateOnly(json, { silent: true })
    if (!r.ok) {
      ElMessage.error('配置未通过校验，已阻止保存')
      return
    }
    customization = r.customization
  } else {
    try {
      await ElMessageBox.confirm(
        '当前配置为空，保存将清除该客户端的登录页定制化，确定继续？',
        '确认清空定制化',
        { type: 'warning' },
      )
    } catch {
      return
    }
  }
  custBusy.value = true
  try {
    const res: any = await httpRequest({
      url: '/iam/api/v1/platform/clients/' + editingClientId.value + '/customization',
      method: 'put',
      data: json,
      headers: { 'Content-Type': 'application/json' },
    } as any)
    if (res && res.success === false) {
      throw new Error(res.message || '保存失败')
    }
    // 后端存的是 SSO 归一化结果：用 customization 覆盖界面，避免显示与库不一致
    const stored = customization && typeof customization === 'object'
      ? JSON.stringify(customization, null, 2)
      : (json.trim() ? json : '')
    custJson.value = stored
    form.loginCustomization = stored
    ElMessage.success('定制化已保存')
    custVisible.value = false
    load()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '保存失败')
  } finally {
    custBusy.value = false
  }
}

const remove = async (row: any) => {  try { await ElMessageBox.confirm('确认删除客户端 ' + row.name + '？', '警告', { type: 'warning' }) } catch { return }
  try {
    await httpRequest({ url: '/iam/api/v1/platform/clients/' + row.clientId, method: 'delete' } as any)
    ElMessage.success('删除成功')
    load()
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || e?.message || '删除失败')
  }
}
onMounted(load)
</script>

<style scoped>
.guide-dialog :deep(.el-dialog__body) { max-height: calc(100vh - 140px); overflow: auto; }
.replace-preview { width: 100%; font-size: 12px; line-height: 1.8; }
.replace-line .field { display: inline-block; min-width: 110px; color: var(--el-text-color-secondary); }
.replace-line .old { color: var(--el-color-warning); font-family: Consolas, monospace; word-break: break-all; }
.replace-line .same { color: var(--el-text-color-regular); font-family: Consolas, monospace; word-break: break-all; }
.pagination { padding: 16px 0; display: flex; justify-content: flex-end; }
.steps { padding-left: 20px; line-height: 1.9; font-size: 13px; color: #606266; }
.customization-cell { display: flex; align-items: center; gap: 10px; }
.customization-hint { font-size: 12px; color: var(--el-text-color-secondary); }
.cust-dialog :deep(.el-dialog__body) { max-height: calc(100vh - 160px); overflow: auto; }
.cust-layout { display: flex; gap: 16px; align-items: stretch; }
.cust-form { flex: 1 1 60%; min-width: 0; }
.cust-preview { flex: 0 0 38%; display: flex; flex-direction: column; min-width: 0; }
.cust-preview-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 13px; color: var(--el-text-color-secondary); }
.cust-preview-frame { flex: 1; width: 100%; min-height: 520px; border: 1px solid var(--el-border-color-lighter); border-radius: 6px; background: #fff; }
.cust-preview-empty { flex: 1; min-height: 520px; display: flex; align-items: center; justify-content: center; border: 1px dashed var(--el-border-color); border-radius: 6px; color: var(--el-text-color-secondary); font-size: 13px; }
.cust-warn { margin-right: auto; font-size: 12px; color: var(--el-color-warning); }
</style>
