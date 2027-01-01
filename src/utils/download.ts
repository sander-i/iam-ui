// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { usePlatformStore } from '@/store/platform'

/**
 * 带平台头与登录 Cookie 的文件下载（导出 CSV / 接入包等）。
 * 直接 fetch 而非 httpRequest：响应是二进制/文本附件，不走 JSON 拦截器。
 */
export async function downloadFile(url: string, filename: string, platformId?: string): Promise<void> {
  const store = usePlatformStore()
  const pid = platformId ?? store.currentPlatformId
  // 「全部平台」视图已下线：没有具体平台时直接失败，不发 ALL
  if (!pid || pid === 'ALL') {
    throw new Error('平台未就绪或未选择平台')
  }
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'X-Platform-Id': pid },
  })
  if (!res.ok) {
    throw new Error('下载失败：HTTP ' + res.status)
  }
  const blob = await res.blob()
  const href = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(href)
}
