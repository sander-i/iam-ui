# iam-ui

> IAM 用户管理平台前端 —— 基于 Vue 3 + Vite + Element Plus 的 RBAC 管理控制台（用户 / 账号 / 角色 / 权限 / 菜单 / 平台），内置三模式登录（mock / am / sso）与 SSO 接入。

## 项目简介

**iam-ui** 是后端 `iam`（用户管理平台）的**管理控制台前端**，默认端口 `:8649`，静态产物经 Nginx（`iam.conf`）将 `/iam` 反代到 IAM 后端（默认 `:6577`）、`/sso` 反代到 `sso-server`（默认 `:8443`）。它提供：

- **RBAC 管理界面**：用户、账号、角色、权限、菜单、平台的增删改查与关联维护（列表 / 编辑弹窗 / 详情弹窗 / 搜索框 / 分页统一封装）。
- **三模式登录**：`mock`（本地模拟，免后端）、`am`（直连 IAM 登录接口）、`sso`（对接 `sso-server` 单点登录，含回调与令牌接管）。
- **平台授权视图**：平台列表与「平台资源（PlatformResource）」维护，按平台维度管理用户/角色/菜单/权限关联。
- **i18n 与体验**：vue-i18n 国际化、Element Plus 水印（当前用户）、主题样式。

---

## 技术栈

| 分类 | 选型 |
| --- | --- |
| 框架 | Vue 3.4 + Vite 5 + TypeScript 5.8 |
| UI | Element Plus 2.7 + @element-plus/icons-vue |
| 路由 | vue-router 4.3（history 模式） |
| 请求 | axios 1.7（统一封装 `@/request`，json-bigint 保护大数） |
| Cookie | js-cookie 3 / vue-cookies |
| 表单 | vform3-builds 3.0（动态表单） |
| 国际化 | vue-i18n 11 |
| 样式 | SCSS（assets/styles 下按模块拆分） |
| 包管理 | pnpm（含 workspace 配置） |

---

## 目录结构

```
iam-ui/
├── .env / .env.dev / .env.sit / .env.pre / .env.pro   # 多环境配置（含 VITE_AUTH_MODE）
├── vite.config.js             # Vite 配置（端口 8649、/iam 与 /sso 双代理）
├── nginx/iam.conf              # 生产 Nginx（/iam→IAM, /sso→sso-server）
├── bash/ubuntu/deploy/        # Linux 部署脚本（install_iam-ui.sh / unstall_iam-ui.sh）
├── src/
│   ├── auth/                  # 三模式登录核心：auth-config / auth-manager / auth-router / route-guard / sso-auth / sso-heartbeat
│   ├── views/                 # 页面：login / home / user / account / role / permission / menu / platform / proxy-login / unauthorized / not-found
│   ├── components/            # 通用组件：layout(top/aside/bottom)、DataTable/EditDialog/DetailDialog/SearchBox、各资源 list/edit
│   ├── request/apis/          # 接口封装：auth-api / user-api / account / role-api / permission-api / menu-api / platform-api / sso
│   ├── services/              # 业务服务层（对应 apis）
│   ├── types/                 # TS 类型声明（entity / vo / dto / models）
│   ├── locales/               # 国际化（zh / en）
│   ├── sso-web/               # 内置 SSO 前端 SDK（auth / guard / heartbeat ...）
│   ├── store / utils / plugins / assets
│   ├── App.vue                # 根组件（水印 + 布局）
│   └── main.ts                # 入口
└── openapi.yaml / API_DOCUMENTATION.md   # 接口规约与文档
```

---

## 功能与实现

### 1. 三模式登录（auth 子系统）

`src/auth/` 将登录/鉴权抽象为可切换的「模式」：

- **mock**：`authMock` 本地模拟登录，任意账号可进，权限为内置 `MOCK_PERMISSIONS`，纯 UI 开发用（`.env` 中 `VITE_AUTH_MODE=mock`）。请求层由 `src/utils/mock-api.ts` 接管，内置菜单树、平台列表、用户/角色/账号/资源/组织/审计/仪表盘示例数据；写操作统一返回成功但不落库，刷新后回到初始数据。
- **am**：直连 IAM 后台 `POST /api/v1/auth/validate-credentials` / `/register`，登录后本地保存 token 与权限（`AuthManager`，令牌存 `localStorage` 的 `iamToken`）。
- **sso**：对接 `sso-server`——`sso-auth.ts` 经 `/sso` 代理走 SSO 授权码登录，`proxy-login.vue`（`/proxyLogin`）作为 SSO 网关回跳入口；登录成功后由 IAM 接管签发自家 kisso 令牌（cookie `sso` / header `iamToken`）。

登录模式由 `.env` 的 `VITE_AUTH_MODE` 决定（默认 `am`）。

### 2. 路由守卫与权限

- `src/router/index.ts`：路由含 `requiresAuth`、`permissions`（如 `paging:view`）、`standalone`（独立页）、`ssoGateway` 元信息；未命中路由统一重定向到 `/404`。
- `src/auth/route-guard.ts`：全局 `beforeEach`，未登录跳 `/login`，无权限跳 `/unauthorized`（含 i18n `unauthorized.json`）。
- `AuthManager.refreshPermissions()` 按模式加载权限：`mock` 用本地模拟值，`am` 直接取本地缓存，`sso` 请求后端 `/api/v1/auth/permissions`。

### 3. RBAC 管理界面

- 每个资源（user / account / role / permission / menu / platform）都遵循同一套 `*.config.ts` + `*.init.ts` + `*.vue` 约定：
  - `config.ts` 定义列、表单字段、校验；`init.ts` 组装查询/保存/删除行为；`.vue` 渲染页面。
- 通用组件 `DataTable`（分页表格）、`EditDialog`（编辑弹窗）、`DetailDialog`（详情）、`SearchBox`（搜索）按 `composables` 复用，减少重复代码。
- 角色与用户支持「关联维护」：`role-rel-user-*`、`user-rel-role-*` 处理用户↔角色多对多。

### 4. 平台与平台资源

- `views/platform/`：`Platform.vue` 平台 CRUD；`PlatformResource.vue` 平台资源维护（即后端 `PlatformResourceController` 的「按平台隔离用户/角色/菜单/权限」）。
- `platform-api.ts` / `platformService.ts` 封装平台与平台资源接口。

### 5. SSO 心跳保活

- `src/auth/sso-heartbeat.ts` + `sso-heartbeat-instance.ts`：仅在 `sso` 模式下生效，定时拉取 SSO 定制化 `heartbeatIntervalSeconds` 驱动心跳，会话失效时触发登出，页面隐藏时暂停（与后端 `sso-server` 联动全局登出）。

### 6. 国际化与水印

- `locales/zh` 与 `locales/en`：菜单、未授权提示等文案；`App.vue` 用 Element Plus `el-watermark` 叠加当前用户水印。

---

## 主要接口（经 /iam 代理前缀）

| 接口 | 说明 |
| --- | --- |
| POST /api/v1/auth/validate-credentials | 登录校验（am 模式） |
| POST /api/v1/auth/register | 自助注册 |
| GET  /api/v1/auth/platforms | 已授权平台 |
| GET  /api/v1/auth/platform/{id}/menus | 平台维度菜单 |
| GET  /api/v1/auth/platform/{id}/permissions | 平台维度权限 |
| GET  /api/v1/auth/routes | 用户路由 |
| GET  /api/v1/auth/permissions | 用户权限 |
| /api/v1/users, /accounts, /roles, /permissions, /menus, /platforms | RBAC 资源 CRUD |
| /iam/kisso/token/* | IAM 会话令牌（verify / renewal / logout） |
| /sso/* | 经 /sso 代理的 SSO 授权码登录与回调 |

---

## 本地开发

```bash
pnpm install            # 安装依赖（或 npm install）
pnpm dev                # 开发模式（vite --mode dev，端口 8649）
# 其它环境：pnpm sit / pre / pro
```

依赖说明：`@keystone/*`（`adapter-element`、`runtime-core`、`runtime-web`、`tokens`）已随仓库内嵌在
[`vendor/keystone/`](./vendor/keystone/README.md)，`package.json` 通过 `file:` 协议引用，因此使用公共 npm 源即可安装构建，
无需额外的私有 registry。`package-lock.json` 与 `pnpm-lock.yaml` 均已按内嵌路径更新。

首次使用先复制环境模板：`cp .env.example .env.dev`（`.env*` 为本地文件，不入库；按本机后端地址修改）。

`.env.dev` 关键变量：

| 变量 | 说明 |
| --- | --- |
| VITE_AUTH_MODE | 登录模式：mock / am / sso（默认 sso） |
| VITE_API_IAM_BASE | 前端请求 IIAM 接口前缀（如 `/iam`） |
| VITE_API_IAM_URL | 开发代理目标（IAM 后端，如 `http://localhost:6577/iam`） |
| VITE_API_SSO_BASE | SSO 接口前缀（如 `/sso`） |
| VITE_API_SSO_URL | 开发代理目标（sso-server，如 `http://localhost:8443/`） |

Vite 把两个前缀分别代理到 IAM 与 sso-server，开发期免跨域。

`VITE_API_*_URL` 必须是绝对地址（`http(s)://host:port`）。仓库里的 `/iam`、`/sso` 是给 nginx 反代用的路径前缀；
dev server 直接拿它当 target 会让 http-proxy 抛 `Cannot read properties of null (reading 'split')`，
浏览器只看到 `500` + `index.html`（axios 报 `JSON.parse Unexpected '<'`）。
`--mode dev` 下若值不是绝对地址，`vite.config.js` 会回落到本机 `http://127.0.0.1:6577`（IAM）与
`http://127.0.0.1:8443`（sso-server）并打印警告；其它 mode 直接跳过该代理。

## 生产构建

```bash
pnpm build:dev          # 构建 dev 产物（同 sit/pre/pro）
# 产物为静态资源，配合 nginx/iam.conf 反代
```

Nginx（`nginx/iam.conf`）：`/iam` → IAM 后端（长超时），`/sso` → sso-server（含 WebSocket upgrade），静态资源 1 年缓存、HTML 不缓存、前端路由 `try_files` 兜底。

## 部署

- `bash/ubuntu/deploy/install_iam-ui.sh`：Linux 部署（Nginx 站点 + 静态产物）；`unstall_iam-ui.sh` 卸载。
- 前端为纯静态产物，由 Nginx 托管；需与 IAM 后端、sso-server 同域或经统一前缀反代，避免跨站 Cookie 受限。

---

## 与 am / sso 的关系

- 本仓库是 `am` 的**管理前端**；认证/授权逻辑在后端 `iam`，单点登录在 `sso`。
- `src/sso-web` 是与后端 `sso-client-web` 同源的前端 SDK，随版本升级同步。
- `proxyLogin`（`/proxyLogin`）是 SSO 登录网关回跳入口，登录成功后 IAM 签发自家令牌完成会话接管。

---

## 如何贡献

1. 先搜索已有 Issue，避免重复；安全漏洞请按 [SECURITY.md](./SECURITY.md) 私下报告，不要公开提 Issue。
2. Fork 仓库（<https://github.com/sander-i/iam-ui>），基于 `master` 创建分支，改动保持聚焦。
3. 提交前运行 `pnpm test:runtime`、`pnpm test:platform` 与 `pnpm build:dev`，确保通过。
4. 提交 PR 并说明改动内容、关联 Issue 与验证方式。
5. 参与前请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md) 与 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)。

---

## 许可证

本项目为个人独立项目，采用 MIT License 开源，详见仓库 [LICENSE](./LICENSE) 文件。本项目与其它同名项目（如 GitHub 上的同名仓库或同名 npm 包）无任何关联。
