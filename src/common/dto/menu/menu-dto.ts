// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

export interface MenuDTO {
  id?: number;
  pid?: number;
  type?: number;
  name?: string;
  icon?: string;
  path?: string;
  component?: string;
  sort?: number;
  status?: number;
  isCache?: number;
  isVisible?: number;
  memo?: string;
  deleted?: number;
  creator?: number;
  createdAt?: string;
  updater?: number;
  updatedAt?: string;
}