// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import httpRequest from '@/request'

export function getOverview() {
  return httpRequest<any>({ url: '/iam/api/v1/dashboard/overview', method: 'get' })
}
export function getOnline() {
  return httpRequest<any>({ url: '/iam/api/v1/dashboard/online', method: 'get' })
}
export function getLoginTrend(params?: { from?: string; to?: string }) {
  return httpRequest<any>({ url: '/iam/api/v1/dashboard/login-trend', method: 'get', params })
}
export function getUserGrowth(params?: { from?: string; to?: string }) {
  return httpRequest<any>({ url: '/iam/api/v1/dashboard/user-growth', method: 'get', params })
}
export function getSessionDuration(params?: { from?: string; to?: string }) {
  return httpRequest<any>({ url: '/iam/api/v1/dashboard/session-duration', method: 'get', params })
}
