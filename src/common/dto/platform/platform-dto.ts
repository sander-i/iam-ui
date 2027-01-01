// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

export interface PlatformDTO {
  id?: number;
  code?: string;
  name?: string;
  type?: number;
  appId?: string;
  appSecret?: string;
  status?: number;
  memo?: string;
  deleted?: number;
  creator?: number;
  createdAt?: string;
  updater?: number;
  updatedAt?: string;
}