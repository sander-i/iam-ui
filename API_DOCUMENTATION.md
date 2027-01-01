# IAM 平台授权管理系统 - API 文档

**版本**: v1.4  
**最后更新**: 2026-05-05  
**Base URL**: `http://localhost:8080`

---

## 📋 目录

- [认证授权模块](#认证授权模块)
- [账号管理模块](#账号管理模块) ⭐ **新增**
- [用户管理模块](#用户管理模块)
- [角色管理模块](#角色管理模块)
- [菜单管理模块](#菜单管理模块)
- [权限管理模块](#权限管理模块)
- [平台管理模块](#平台管理模块)
- [平台资源管理模块](#平台资源管理模块)
- [通用说明](#通用说明)

---

## 🔐 认证授权模块

### 1. 用户登录

**接口**: `POST /api/v1/auth/validate-credentials`

**描述**: 验证用户账号密码，返回用户资料和 Token

**请求参数**:
```json
{
  "account": "admin",
  "password": "admin"
}
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| account | String | 是 | 账号 |
| password | String | 是 | 密码 |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "userId": 1,
    "name": "admin",
    "email": "admin@example.com",
    "roles": [
      {
        "id": 1,
        "code": "ADMIN",
        "name": "超级管理员"
      }
    ],
    "account": {
      "id": 1,
      "account": "admin"
    }
  }
}
```

**错误响应**:
```json
{
  "code": 401,
  "message": "鉴权失败",
  "data": null
}
```

---

### 2. 获取用户已授权平台列表

**接口**: `GET /api/v1/auth/platforms`

**描述**: 获取当前登录用户已授权访问的平台列表

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": [1, 2, 3]
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| data | Array<Long> | 平台ID列表 |

---

### 3. 获取用户在指定平台的菜单

**接口**: `GET /api/v1/auth/platform/{platformId}/menus`

**描述**: 获取用户在指定平台的可见菜单树（平台维度权限隔离）

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 1,
      "pid": null,
      "name": "仪表盘",
      "path": "/dashboard",
      "component": "@/views/dashboard/index.vue",
      "icon": "Dashboard",
      "type": 0,
      "sort": 1
    },
    {
      "id": 2,
      "pid": null,
      "name": "系统管理",
      "path": "/system",
      "component": null,
      "icon": "System",
      "type": 0,
      "sort": 2,
      "children": [
        {
          "id": 3,
          "pid": 2,
          "name": "用户管理",
          "path": "/system/user",
          "component": "@/views/system/user/index.vue",
          "icon": "User",
          "type": 1,
          "sort": 1
        }
      ]
    }
  ]
}
```

**错误响应**:
```json
{
  "code": 403,
  "message": "未授权访问该平台",
  "data": null
}
```

---

### 4. 获取用户在指定平台的权限

**接口**: `GET /api/v1/auth/platform/{platformId}/permissions`

**描述**: 获取用户在指定平台的操作权限列表（平台维度权限隔离）

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": [
    "user:view",
    "user:create",
    "user:update",
    "user:delete",
    "role:view",
    "role:create",
    "menu:view",
    "platform:view"
  ]
}
```

**权限标识符说明**:
- `user:view` - 查看用户
- `user:create` - 创建用户
- `user:update` - 更新用户
- `user:delete` - 删除用户
- `role:*` - 角色相关权限
- `menu:*` - 菜单相关权限
- `permission:*` - 权限相关权限
- `platform:*` - 平台相关权限

---

## 👤 账号管理模块

### 1. 账号登录验证

**接口**: `POST /accounts/loginVerify`

**描述**: 验证账号密码，返回账号ID（无需Token）

**请求参数**:
```json
{
  "account": "admin",
  "password": "admin"
}
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| account | String | 是 | 账号 |
| password | String | 是 | 密码 |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": 1
}
```

**错误响应**:
```json
{
  "code": 401,
  "message": "账号或密码错误",
  "data": null
}
```

---

### 2. 分页查询账号列表

**接口**: `POST /accounts/page`

**描述**: 分页查询账号列表

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
{
  "pageIndex": 1,
  "pageSize": 10,
  "account": "admin"
}
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| pageIndex | Integer | 否 | 页码（默认1） |
| pageSize | Integer | 否 | 每页数量（默认10） |
| account | String | 否 | 账号（模糊查询） |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 50,
    "list": [
      {
        "id": 1,
        "account": "admin",
        "status": 1,
        "createdAt": "2026-05-04 10:00:00"
      }
    ],
    "pageIndex": 1,
    "pageSize": 10
  }
}
```

---

### 3. 创建账号

**接口**: `POST /accounts`

**描述**: 创建新账号

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
{
  "account": "zhangsan",
  "password": "<password>",
  "status": 1
}
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| account | String | 是 | 账号（唯一） |
| password | String | 是 | 密码 |
| status | Integer | 是 | 状态（1启用 0禁用） |

**响应示例**:
```json
{
  "code": 200,
  "message": "账号创建成功",
  "data": null
}
```

---

### 4. 修改账号信息

**接口**: `PUT /accounts`

**描述**: 修改账号信息

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
{
  "id": 1,
  "status": 1
}
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| id | Long | 是 | 账号ID |
| status | Integer | 否 | 状态 |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

### 5. 删除账号

**接口**: `DELETE /accounts/{accountId}`

**描述**: 逻辑删除账号

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| accountId | Long | 是 | 账号ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "账号删除成功",
  "data": null
}
```

---

### 6. 重置密码

**接口**: `POST /accounts/{accountId}/reset-password`

**描述**: 将账号密码重置为默认值

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| accountId | Long | 是 | 账号ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "密码已重置为默认值",
  "data": null
}
```

---

### 7. 修改密码

**接口**: `PUT /accounts/changePassword`

**描述**: 修改当前登录用户的密码

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
{
  "oldPassword": "admin",
  "newPassword": "newpassword123"
}
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| oldPassword | String | 是 | 旧密码 |
| newPassword | String | 是 | 新密码 |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

### 8. 修改账号状态

**接口**: `PUT /accounts/alterStatus`

**描述**: 修改账号的启用/禁用状态

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
{
  "id": 1,
  "status": 0
}
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| id | Long | 是 | 账号ID |
| status | Integer | 是 | 状态（1启用 0禁用） |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

## 👤 用户管理模块

### 1. 创建用户

**接口**: `POST /users`

**描述**: 创建新用户（自动关联唯一账号）

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
{
  "accountId": 1,
  "name": "张三",
  "gender": 1,
  "phone": "13800138000",
  "email": "zhangsan@example.com",
  "status": 1
}
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| accountId | Long | 是 | 账号ID（唯一） |
| name | String | 是 | 用户名 |
| gender | Integer | 否 | 性别（1男 2女） |
| phone | String | 否 | 电话 |
| email | String | 否 | 邮箱 |
| status | Integer | 是 | 状态（1启用 0禁用） |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

### 2. 更新用户

**接口**: `PUT /users/{id}`

**描述**: 更新用户信息

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| id | Long | 是 | 用户ID |

**请求参数**:
```json
{
  "name": "李四",
  "phone": "13900139000",
  "email": "lisi@example.com"
}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

---

### 3. 删除用户

**接口**: `DELETE /users/{id}`

**描述**: 逻辑删除用户

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| id | Long | 是 | 用户ID |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

---

### 4. 获取用户资料

**接口**: `GET /users/{id}`

**描述**: 获取指定用户的详细资料

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| id | Long | 是 | 用户ID |

**查询参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| include | String | 否 | 包含信息（roles,account,community,permissions） |
| includeInherited | Boolean | 否 | 是否包含继承权限（默认true） |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 1,
    "name": "admin",
    "email": "admin@example.com",
    "phone": "13800138000",
    "roles": [
      {
        "id": 1,
        "code": "ADMIN",
        "name": "超级管理员"
      }
    ],
    "account": {
      "id": 1,
      "account": "admin"
    },
    "permissions": [
      "user:view",
      "user:create",
      "role:view"
    ]
  }
}
```

---

### 5. 分页查询用户列表

**接口**: `POST /users/page`

**描述**: 分页查询用户列表

**请求参数**:
```json
{
  "pageIndex": 1,
  "pageSize": 10,
  "name": "张"
}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 100,
    "list": [
      {
        "id": 1,
        "name": "张三",
        "email": "zhangsan@example.com",
        "status": 1
      }
    ],
    "pageIndex": 1,
    "pageSize": 10
  }
}
```

---

### 6. 批量删除用户

**接口**: `DELETE /users/batch`

**描述**: 批量逻辑删除用户

**请求参数**:
```json
[1, 2, 3]
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

---

### 7. 根据ID列表批量查询用户

**接口**: `POST /users/batch`

**描述**: 根据用户ID列表批量查询用户详细信息（用于平台关联用户查询等场景）

**权限**: `user:query`

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
[1, 2, 3, 4, 5]
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| userIds | Array<Long> | 是 | 用户ID列表 |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 1,
      "name": "张三",
      "email": "zhangsan@example.com",
      "phone": "13800138000",
      "status": 1,
      "platformIds": [1, 2]
    },
    {
      "id": 2,
      "name": "李四",
      "email": "lisi@example.com",
      "phone": "13900139000",
      "status": 1,
      "platformIds": [1]
    }
  ]
}
```

**字段说明**:
- `platformIds`: 用户关联的平台ID列表，通过 PlatformAssociationService 自动填充

---

### 7. 为用户分配角色

**接口**: `POST /users/{userId}/roles`

**描述**: 为指定用户分配角色

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| userId | Long | 是 | 用户ID |

**请求参数**:
```json
{
  "roleIds": [1, 2, 3]
}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

---

### 8. 获取用户角色列表

**接口**: `GET /users/{userId}/roles`

**描述**: 获取指定用户的角色列表

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| userId | Long | 是 | 用户ID |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 1,
      "code": "ADMIN",
      "name": "超级管理员"
    }
  ]
}
```

---

### 9. 获取用户权限列表

**接口**: `GET /users/{userId}/permissions`

**描述**: 获取指定用户的权限列表

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| userId | Long | 是 | 用户ID |

**查询参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| includeInherited | Boolean | 否 | 是否包含继承权限（默认true） |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": [
    "user:view",
    "user:create",
    "role:view"
  ]
}
```

---

## 🎭 角色管理模块

### 1. 创建角色

**接口**: `POST /roles`

**描述**: 创建新角色

**请求参数**:
```json
{
  "code": "MANAGER",
  "name": "经理",
  "dataScope": 1,
  "memo": "部门经理角色",
  "status": 1
}
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| code | String | 是 | 角色编码（唯一） |
| name | String | 是 | 角色名称 |
| dataScope | Integer | 否 | 数据权限范围（1本部门 2自定义） |
| memo | String | 否 | 备注 |
| status | Integer | 是 | 状态（1启用 0禁用） |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

### 2. 为角色分配权限

**接口**: `POST /roles/{roleId}/permissions`

**描述**: 批量为角色分配权限

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| roleId | Long | 是 | 角色ID |

**请求参数**:
```json
{
  "permissionIds": [1, 2, 3, 4, 5]
}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

---

### 3. 获取角色的权限列表

**接口**: `GET /roles/{roleId}/permissions`

**描述**: 获取指定角色的权限列表

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| roleId | Long | 是 | 角色ID |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 1,
      "name": "用户管理访问",
      "code": "user:view",
      "type": 1,
      "applyScope": 1
    },
    {
      "id": 2,
      "name": "用户创建",
      "code": "user:create",
      "type": 2,
      "applyScope": 3
    }
  ]
}
```

---

### 4. 更新角色

**接口**: `PUT /roles/{id}`

**描述**: 更新角色信息

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| id | Long | 是 | 角色ID |

**请求参数**:
```json
{
  "name": "高级经理",
  "memo": "更新后的备注"
}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

---

### 5. 删除角色

**接口**: `DELETE /roles/{id}`

**描述**: 删除角色（如果有关联用户则无法删除）

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| id | Long | 是 | 角色ID |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

**错误响应**:
```json
{
  "code": 400,
  "message": "角色存在关联用户，无法删除",
  "data": null
}
```

---

### 6. 分页查询角色列表

**接口**: `POST /roles/page`

**描述**: 分页查询角色列表

**请求参数**:
```json
{
  "pageIndex": 1,
  "pageSize": 10,
  "name": "管理"
}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 20,
    "list": [
      {
        "id": 1,
        "code": "ADMIN",
        "name": "超级管理员",
        "status": 1
      }
    ],
    "pageIndex": 1,
    "pageSize": 10
  }
}
```

---

### 7. 批量删除角色

**接口**: `DELETE /roles/batch`

**描述**: 批量删除角色

**请求参数**:
```json
[1, 2, 3]
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

---

### 8. 为角色分配用户

**接口**: `POST /roles/{roleId}/users/batch`

**描述**: 批量为角色分配用户

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| roleId | Long | 是 | 角色ID |

**请求参数**:
```json
[1, 2, 3]
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

---

### 9. 获取角色的用户列表

**接口**: `GET /roles/{roleId}/users`

**描述**: 获取指定角色的用户列表

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| roleId | Long | 是 | 角色ID |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 1,
      "name": "张三",
      "email": "zhangsan@example.com"
    }
  ]
}
```

---

### 10. 解绑角色权限

**接口**: `DELETE /roles/{roleId}/permissions`

**描述**: 批量解绑角色的权限

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| roleId | Long | 是 | 角色ID |

**请求参数**:
```json
{
  "permissionIds": [1, 2, 3]
}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

---

## 📑 菜单管理模块

### 1. 获取菜单树

**接口**: `GET /menus/tree`

**描述**: 获取完整的菜单树形结构

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 1,
      "pid": null,
      "name": "仪表盘",
      "path": "/dashboard",
      "component": "@/views/dashboard/index.vue",
      "icon": "Dashboard",
      "type": 0,
      "sort": 1,
      "children": []
    },
    {
      "id": 2,
      "pid": null,
      "name": "系统管理",
      "path": "/system",
      "component": null,
      "icon": "System",
      "type": 0,
      "sort": 2,
      "children": [
        {
          "id": 3,
          "pid": 2,
          "name": "用户管理",
          "path": "/system/user",
          "component": "@/views/system/user/index.vue",
          "icon": "User",
          "type": 1,
          "sort": 1,
          "children": []
        }
      ]
    }
  ]
}
```

---

### 2. 创建菜单

**接口**: `POST /menus`

**描述**: 创建新菜单

**请求参数**:
```json
{
  "pid": 2,
  "type": 1,
  "name": "角色管理",
  "icon": "Role",
  "path": "/system/role",
  "component": "@/views/system/role/index.vue",
  "sort": 2,
  "status": 1,
  "isCache": 0,
  "isVisible": 1
}
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| pid | Long | 否 | 父菜单ID（null表示顶级） |
| type | Integer | 是 | 菜单类型（0目录 1菜单 2按钮） |
| name | String | 是 | 菜单名称 |
| icon | String | 否 | 图标 |
| path | String | 是 | 路由路径 |
| component | String | 否 | 组件路径 |
| sort | Integer | 否 | 排序号 |
| status | Integer | 是 | 状态（1启用 0禁用） |
| isCache | Integer | 否 | 是否缓存（0否 1是） |
| isVisible | Integer | 否 | 是否显示（0否 1是） |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

### 3. 将菜单关联到平台

**接口**: `POST /platform-associations`

**描述**: 将菜单资源关联到指定平台

**请求参数**:
```json
{
  "platformId": 1,
  "objectId": 3,
  "objectType": 3,
  "status": 1
}
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |
| objectId | Long | 是 | 对象ID（菜单ID） |
| objectType | Integer | 是 | 对象类型（3=菜单） |
| status | Integer | 否 | 关联状态（1已关联） |

**对象类型枚举**:
- 1 - 用户
- 2 - 角色
- 3 - 菜单
- 4 - 权限

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

## 🔑 权限管理模块

### 1. 创建权限

**接口**: `POST /permissions`

**描述**: 创建新权限

**请求参数**:
```json
{
  "type": 2,
  "applyScope": 3,
  "name": "用户导出",
  "code": "user:export",
  "menuId": 3,
  "apiMethod": "GET",
  "apiPath": "/users/export",
  "status": 1
}
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| type | Integer | 是 | 权限类型（1菜单访问 2元素操作 3数据权限） |
| applyScope | Integer | 是 | 应用范围（1仅前端 2仅后端 3全端） |
| name | String | 是 | 权限名称 |
| code | String | 是 | 权限标识符（唯一） |
| menuId | Long | 否 | 关联菜单ID |
| apiMethod | String | 否 | HTTP方法（GET/POST/PUT/DELETE） |
| apiPath | String | 否 | API路径 |
| status | Integer | 是 | 状态（1启用 0禁用） |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

### 2. 分页查询权限列表

**接口**: `GET /permissions`

**描述**: 分页查询权限列表

**查询参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| pageIndex | Integer | 否 | 页码（默认1） |
| pageSize | Integer | 否 | 每页数量（默认10） |
| name | String | 否 | 权限名称（模糊查询） |
| code | String | 否 | 权限标识符 |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 30,
    "list": [
      {
        "id": 1,
        "name": "用户管理访问",
        "code": "user:view",
        "type": 1,
        "applyScope": 1,
        "menuId": 3,
        "status": 1
      }
    ],
    "pageIndex": 1,
    "pageSize": 10
  }
}
```

---

## 🌐 平台管理模块

### 1. 创建平台

**接口**: `POST /platforms`

**描述**: 创建新平台（自动生成 app_id 和 app_secret）

**请求参数**:
```json
{
  "code": "PLATFORM_A",
  "name": "平台A",
  "type": 1,
  "status": 1,
  "memo": "业务平台A"
}
```

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| code | String | 是 | 平台编码（唯一） |
| name | String | 是 | 平台名称 |
| type | Integer | 是 | 平台类型 |
| status | Integer | 是 | 状态（1启用 0禁用） |
| memo | String | 否 | 备注 |

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 1,
    "code": "PLATFORM_A",
    "name": "平台A",
    "appId": "a1b2c3d4e5f6",
    "appSecret": "your_app_secret"
  }
}
```

---

### 2. 为用户授权平台

**接口**: `POST /user-platforms/authorize`

**描述**: 为用户授予指定平台的访问权限

**请求参数**:
```json
{
  "userId": 1,
  "platformId": 1
}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

### 3. 批量为用户授权平台

**接口**: `POST /user-platforms/batch-authorize`

**描述**: 批量为用户授予多个平台的访问权限

**请求参数**:
```json
{
  "userId": 1,
  "platformIds": [1, 2, 3]
}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

## 🏢 平台资源管理模块

> **说明**: 此模块统一管理平台的用户、角色、菜单、权限等资源关联，是平台维度权限隔离的核心。
> 
> **权限标识符**:
> - `platform:resource:query` - 查看资源统计
> - `platform:resource:user:*` - 用户资源管理
> - `platform:resource:role:*` - 角色资源管理
> - `platform:resource:menu:*` - 菜单资源管理
> - `platform:resource:permission:*` - 权限资源管理

### 1. 获取平台资源统计

**接口**: `GET /platforms/{platformId}/resources/summary`

**描述**: 获取平台所有资源的统计信息（用户数、角色数、菜单数、权限数）

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "platformId": 1,
    "userCount": 10,
    "roleCount": 5,
    "menuCount": 20,
    "permissionCount": 50
  }
}
```

---

### 2. 用户资源管理

#### 2.1 关联用户到平台

**接口**: `POST /platforms/{platformId}/resources/users`

**描述**: 将单个用户关联到指定平台

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**查询参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| userId | Long | 是 | 用户ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 2.2 批量关联用户到平台

**接口**: `POST /platforms/{platformId}/resources/users/batch`

**描述**: 批量将用户关联到指定平台

**权限**: `platform:resource:user:associate`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
[1, 2, 3]
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 2.3 取消用户与平台关联

**接口**: `DELETE /platforms/{platformId}/resources/users`

**描述**: 取消单个用户与平台的关联

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**查询参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| userId | Long | 是 | 用户ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 2.4 批量取消用户与平台关联

**接口**: `DELETE /platforms/{platformId}/resources/users/batch`

**描述**: 批量取消用户与平台的关联

**权限**: `platform:resource:user:disassociate`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
[1, 2, 3]
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 2.5 获取平台关联的用户列表

**接口**: `GET /platforms/{platformId}/resources/users`

**描述**: 获取指定平台已关联的所有用户详细信息列表（包含完整的用户VO信息）

**权限**: `platform:resource:user:query`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 1,
      "name": "张三",
      "email": "zhangsan@example.com",
      "phone": "13800138000",
      "status": 1,
      "platformIds": [1, 2]
    },
    {
      "id": 2,
      "name": "李四",
      "email": "lisi@example.com",
      "phone": "13900139000",
      "status": 1,
      "platformIds": [1]
    }
  ]
}
```

**说明**: 
- 此接口直接返回用户的完整详细信息（UserVO），而不是仅返回ID列表
- 每个用户对象包含 `platformIds` 字段，表示该用户关联的所有平台
- 前端可以直接使用这些信息进行展示，无需再次调用其他接口

---

### 3. 角色资源管理

#### 3.1 关联角色到平台

**接口**: `POST /platforms/{platformId}/resources/roles`

**描述**: 将单个角色关联到指定平台

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**查询参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| roleId | Long | 是 | 角色ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 3.2 批量关联角色到平台

**接口**: `POST /platforms/{platformId}/resources/roles/batch`

**描述**: 批量将角色关联到指定平台

**权限**: `platform:resource:role:associate`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
[1, 2, 3]
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 3.3 取消角色与平台关联

**接口**: `DELETE /platforms/{platformId}/resources/roles`

**描述**: 取消单个角色与平台的关联

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**查询参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| roleId | Long | 是 | 角色ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 3.4 批量取消角色与平台关联

**接口**: `DELETE /platforms/{platformId}/resources/roles/batch`

**描述**: 批量取消角色与平台的关联

**权限**: `platform:resource:role:disassociate`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
[1, 2, 3]
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 3.5 获取平台关联的角色列表

**接口**: `GET /platforms/{platformId}/resources/roles`

**描述**: 获取指定平台已关联的所有角色详细信息列表（包含完整的角色VO信息）

**权限**: `platform:resource:role:query`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 1,
      "code": "ADMIN",
      "name": "超级管理员",
      "status": 1,
      "platformIds": [1, 2]
    },
    {
      "id": 2,
      "code": "MANAGER",
      "name": "经理",
      "status": 1,
      "platformIds": [1]
    }
  ]
}
```

**说明**: 
- 此接口直接返回角色的完整详细信息（RoleVO），而不是仅返回ID列表
- 每个角色对象包含 `platformIds` 字段，表示该角色关联的所有平台
- 前端可以直接使用这些信息进行展示，无需再次调用其他接口

---

### 4. 菜单资源管理

#### 4.1 关联菜单到平台

**接口**: `POST /platforms/{platformId}/resources/menus`

**描述**: 将单个菜单关联到指定平台

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**查询参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| menuId | Long | 是 | 菜单ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 4.2 批量关联菜单到平台

**接口**: `POST /platforms/{platformId}/resources/menus/batch`

**描述**: 批量将菜单关联到指定平台

**权限**: `platform:resource:menu:associate`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
[1, 2, 3]
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 4.3 取消菜单与平台关联

**接口**: `DELETE /platforms/{platformId}/resources/menus`

**描述**: 取消单个菜单与平台的关联

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**查询参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| menuId | Long | 是 | 菜单ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 4.4 批量取消菜单与平台关联

**接口**: `DELETE /platforms/{platformId}/resources/menus/batch`

**描述**: 批量取消菜单与平台的关联

**权限**: `platform:resource:menu:disassociate`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
[1, 2, 3]
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 4.5 获取平台关联的菜单列表

**接口**: `GET /platforms/{platformId}/resources/menus`

**描述**: 获取指定平台已关联的所有菜单详细信息列表（包含完整的菜单VO信息）

**权限**: `platform:resource:menu:query`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 1,
      "pid": null,
      "type": 0,
      "name": "仪表盘",
      "icon": "Dashboard",
      "routeUrl": "/dashboard",
      "moduleUrl": "@/views/dashboard/index.vue",
      "sort": 1,
      "display": 1,
      "status": 1,
      "authority": "dashboard:view",
      "isCached": 1,
      "platformIds": [1, 2],
      "children": []
    },
    {
      "id": 2,
      "pid": null,
      "type": 0,
      "name": "系统管理",
      "icon": "System",
      "routeUrl": "/system",
      "moduleUrl": null,
      "sort": 2,
      "display": 1,
      "status": 1,
      "authority": null,
      "isCached": 0,
      "platformIds": [1],
      "children": [
        {
          "id": 3,
          "pid": 2,
          "type": 1,
          "name": "用户管理",
          "icon": "User",
          "routeUrl": "/system/user",
          "moduleUrl": "@/views/system/user/index.vue",
          "sort": 1,
          "display": 1,
          "status": 1,
          "authority": "user:view",
          "isCached": 0,
          "platformIds": [1],
          "children": []
        }
      ]
    }
  ]
}
```

**说明**: 
- 此接口直接返回菜单的完整详细信息（MenuVO），而不是仅返回ID列表
- 每个菜单对象包含 `platformIds` 字段，表示该菜单关联的所有平台
- 菜单以树形结构返回，包含 `children` 字段表示子菜单
- 前端可以直接使用这些信息进行菜单渲染，无需再次调用其他接口

---

### 5. 权限资源管理

#### 5.1 关联权限到平台

**接口**: `POST /platforms/{platformId}/resources/permissions`

**描述**: 将单个权限关联到指定平台

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**查询参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| permissionId | Long | 是 | 权限ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 5.2 批量关联权限到平台

**接口**: `POST /platforms/{platformId}/resources/permissions/batch`

**描述**: 批量将权限关联到指定平台

**权限**: `platform:resource:permission:associate`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
[1, 2, 3]
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 5.3 取消权限与平台关联

**接口**: `DELETE /platforms/{platformId}/resources/permissions`

**描述**: 取消单个权限与平台的关联

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**查询参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| permissionId | Long | 是 | 权限ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 5.4 批量取消权限与平台关联

**接口**: `DELETE /platforms/{platformId}/resources/permissions/batch`

**描述**: 批量取消权限与平台的关联

**权限**: `platform:resource:permission:disassociate`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求参数**:
```json
[1, 2, 3]
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

---

#### 5.5 获取平台关联的权限列表

**接口**: `GET /platforms/{platformId}/resources/permissions`

**描述**: 获取指定平台已关联的所有权限详细信息列表（包含完整的权限VO信息）

**权限**: `platform:resource:permission:query`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| platformId | Long | 是 | 平台ID |

**请求头**:
```
Authorization: Bearer {token}
```

**响应示例**:
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 1,
      "name": "用户管理访问",
      "code": "user:view",
      "type": 1,
      "applyScope": 3,
      "menuId": 3,
      "status": 1,
      "platformIds": [1, 2]
    },
    {
      "id": 2,
      "name": "用户创建",
      "code": "user:create",
      "type": 2,
      "applyScope": 3,
      "menuId": 3,
      "status": 1,
      "platformIds": [1]
    },
    {
      "id": 3,
      "name": "角色管理访问",
      "code": "role:view",
      "type": 1,
      "applyScope": 3,
      "menuId": 4,
      "status": 1,
      "platformIds": [1]
    }
  ]
}
```

**字段说明**:
- `type`: 权限类型（1-菜单访问权限，2-元素操作权限，3-数据权限）
- `applyScope`: 应用范围（1-仅前端，2-仅后端，3-全端）
- `menuId`: 关联的菜单ID
- `platformIds`: 该权限关联的所有平台ID列表

**说明**: 
- 此接口直接返回权限的完整详细信息（PermissionVO），而不是仅返回ID列表
- 每个权限对象包含 `platformIds` 字段，表示该权限关联的所有平台
- 前端可以直接使用这些信息进行权限配置展示，无需再次调用其他接口

---

## 📖 通用说明

### 认证方式

所有需要认证的接口都需要在请求头中携带 Token：

```
Authorization: Bearer {token}
```

Token 通过登录接口 `/api/v1/auth/validate-credentials` 获取。

---

### 统一响应格式

**成功响应**:
```json
{
  "code": 200,
  "message": "success",
  "data": {}
}
```

**失败响应**:
```json
{
  "code": 400,
  "message": "错误描述",
  "data": null
}
```

**常见状态码**:
- `200` - 成功
- `400` - 请求参数错误
- `401` - 未认证（Token无效或过期）
- `403` - 无权限访问
- `404` - 资源不存在
- `500` - 服务器内部错误

---

### 平台权限隔离机制

#### 核心流程

```
用户登录 → 获取 userId
    ↓
查询用户已授权平台列表
    ↓
选择平台 (platformId)
    ↓
获取平台资源:
  - 用户角色 ∩ 平台角色 = 有效角色
  - 有效角色的权限 ∩ 平台权限 = 有效权限
  - 有效角色的菜单 ∩ 平台菜单 = 有效菜单
```

#### 关键接口

1. **获取平台菜单**: `GET /api/v1/auth/platform/{platformId}/menus`
2. **获取平台权限**: `GET /api/v1/auth/platform/{platformId}/permissions`

这两个接口实现了**双重过滤**：
- 第一层：用户角色权限过滤
- 第二层：平台资源关联过滤

确保用户只能访问"**自己有权**"且"**平台开放**"的资源。

---

### 数据字典

#### 菜单类型 (type)
- `0` - 目录
- `1` - 菜单
- `2` - 按钮

#### 权限类型 (type)
- `1` - 菜单访问权限
- `2` - 元素操作权限
- `3` - 数据权限

#### 应用范围 (applyScope)
- `1` - 仅前端
- `2` - 仅后端
- `3` - 全端

#### 对象类型 (objectType)
- `1` - 用户
- `2` - 角色
- `3` - 菜单
- `4` - 权限

#### 授权状态 (empower)
- `0` - 未授权
- `1` - 已授权
- `2` - 授权过期
- `3` - 已拒绝

---

### 错误码说明

| 错误码 | 说明 | 解决方案 |
|--------|------|---------|
| 401 | Token无效或过期 | 重新登录获取新Token |
| 403 | 未授权访问该平台 | 联系管理员为用户授权平台 |
| 404 | 资源不存在 | 检查ID是否正确 |
| 400 | 参数校验失败 | 检查请求参数格式 |

---

### 最佳实践

#### 1. 前端集成流程

```javascript
// Step 1: 登录
const loginResponse = await fetch('/api/v1/auth/validate-credentials', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ account: 'admin', password: 'admin' })
});
const { token } = loginResponse.data;

// Step 2: 获取用户授权的平台列表
const platforms = await fetch('/api/v1/auth/platforms', {
  headers: { 'Authorization': `Bearer ${token}` }
});

// Step 3: 用户选择平台后，获取该平台的菜单和权限
const platformId = 1;
const menus = await fetch(`/api/v1/auth/platform/${platformId}/menus`, {
  headers: { 'Authorization': `Bearer ${token}` }
});

const permissions = await fetch(`/api/v1/auth/platform/${platformId}/permissions`, {
  headers: { 'Authorization': `Bearer ${token}` }
});

// Step 4: 根据菜单生成路由，根据权限控制按钮显示
```

#### 2. 权限校验示例

```javascript
// 检查用户是否有某个权限
function hasPermission(permissions, permissionCode) {
  return permissions.includes(permissionCode);
}

// 使用示例
if (hasPermission(userPermissions, 'user:create')) {
  // 显示创建用户按钮
  showCreateButton();
}
```

#### 3. 平台切换

```javascript
// 切换平台时重新加载菜单和权限
async function switchPlatform(platformId) {
  const menus = await fetchPlatformMenus(platformId);
  const permissions = await fetchPlatformPermissions(platformId);
  
  // 更新前端路由
  updateRoutes(menus);
  
  // 更新权限缓存
  updatePermissions(permissions);
  
  // 刷新页面或重新渲染
  refreshApp();
}
```

---

### 常见问题

**Q1: 为什么获取不到平台菜单？**
```
A: 检查以下几点：
   1. 用户是否已授权该平台
   2. 用户是否有该平台的角色
   3. 角色是否配置了菜单
   4. 菜单是否关联到该平台
```

**Q2: 如何为新平台配置权限？**
```
A: 按以下步骤操作：
   1. 创建平台: POST /platforms
   2. 关联用户到平台: POST /platforms/{platformId}/resources/users/batch
   3. 关联角色到平台: POST /platforms/{platformId}/resources/roles/batch
   4. 关联菜单到平台: POST /platforms/{platformId}/resources/menus/batch
   5. 关联权限到平台: POST /platforms/{platformId}/resources/permissions/batch
   6. 为用户分配角色: POST /users/{userId}/roles
```

**Q3: Token 有效期是多久？**
```
A: Token 有效期由 SSO 配置决定，默认通常为 24 小时。
   过期后需要重新登录获取新 Token。
```

---

## 📞 技术支持

如有接口相关问题，请联系开发团队。

**文档维护**: IAM Development Team  
**最后更新**: 2026-05-05  
**文档版本**: v1.4

### 更新日志

#### v1.4 (2026-05-05)
- ✅ 新增用户批量查询接口 `POST /users/batch`，支持根据ID列表获取用户详细信息
- ✅ 优化平台资源管理查询接口，统一返回VO对象而不是ID列表
  - `GET /platforms/{platformId}/resources/users` - 返回 UserVO 列表（包含 platformIds）
  - `GET /platforms/{platformId}/resources/roles` - 返回 RoleVO 列表（包含 platformIds）
  - `GET /platforms/{platformId}/resources/menus` - 返回 MenuVO 列表（包含 platformIds 和 children）
  - `GET /platforms/{platformId}/resources/permissions` - 返回 PermissionVO 列表（包含 platformIds）
- ✅ 所有查询接口自动填充 platformIds 字段，前端无需额外调用接口
- ✅ 简化前端开发流程，一次请求即可获取完整信息

#### v1.3 (2026-05-04)
- ✅ 重构平台资源管理接口，优化参数传递方式
- ✅ 单个资源关联/取消接口改用 @RequestParam 接收参数（userId, roleId, menuId, permissionId）
- ✅ 批量操作接口保持使用 @RequestBody 接收ID列表
- ✅ 移除不必要的 PlatformAssociationDTO 包装，简化API调用
- ✅ 新增 PlatformResourceService 服务层，集中管理平台资源业务逻辑
- ✅ Controller层职责简化，仅负责请求响应处理

#### v1.2 (2026-05-04)
- ✅ 新增账号管理模块完整接口文档（8个接口）
- ✅ 完善平台资源管理模块所有接口的权限标识
- ✅ 补充所有平台资源管理接口的请求头和响应示例
- ✅ 更新目录结构，标注新增模块

#### v1.1 (2026-05-04)
- ✅ 新增平台资源管理模块
- ✅ 完善认证授权、用户、角色、菜单、权限、平台管理模块
