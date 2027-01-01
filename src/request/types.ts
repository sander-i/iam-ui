// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import type { AxiosRequestConfig } from 'axios'

export interface StrictAxiosConfig extends AxiosRequestConfig {
  url: string
  method: 'get' | 'post' | 'put' | 'delete' | 'patch'
}
