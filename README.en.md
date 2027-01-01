# iam-ui

> The admin console frontend for the IAM user management platform — a Vue 3 + Vite + Element Plus RBAC management UI (users / accounts / roles / permissions / menus / platforms) with three switchable login modes (mock / am / sso) and SSO integration.

## Introduction

**iam-ui** is the **administration console frontend** of the backend `iam` (user management platform). It runs on port `:8649` by default; the static build is served by Nginx (`iam.conf`), which reverse-proxies `/iam` to the IAM backend (default `:6577`) and `/sso` to `sso-server` (default `:8443`). It provides:

- **RBAC management UI**: CRUD and association maintenance for users, accounts, roles, permissions, menus and platforms (with unified list / edit-dialog / detail-dialog / search-box / pagination components).
- **Three login modes**: `mock` (local simulation, no backend), `am` (direct IAM login API), `sso` (real SSO via `sso-server`, with callback and token takeover).
- **Platform authorization view**: platform list plus a "Platform Resource" (PlatformResource) screen to manage user/role/menu/permission associations per platform.
- **i18n & UX**: vue-i18n internationalization, an Element Plus watermark (current user) and themed styles.

---

## Technology Stack

| Category | Choice |
| --- | --- |
| Framework | Vue 3.4 + Vite 5 + TypeScript 5.8 |
| UI | Element Plus 2.7 + @element-plus/icons-vue |
| Router | vue-router 4.3 (history mode) |
| HTTP | axios 1.7 (unified `@/request`, json-bigint for safe large numbers) |
| Cookie | js-cookie 3 / vue-cookies |
| Forms | vform3-builds 3.0 (dynamic forms) |
| i18n | vue-i18n 11 |
| Styles | SCSS (modular, under assets/styles) |
| Package manager | pnpm (with workspace config) |

---

## Directory Structure

```
iam-ui/
├── .env / .env.dev / .env.sit / .env.pre / .env.pro   # multi-env config (incl. VITE_AUTH_MODE)
├── vite.config.js             # Vite config (port 8649, dual proxy /iam & /sso)
├── nginx/iam.conf              # production Nginx (/iam->IAM, /sso->sso-server)
├── bash/ubuntu/deploy/        # Linux deploy scripts (install_iam-ui.sh / unstall_iam-ui.sh)
├── src/
│   ├── auth/                  # 3-mode login core: auth-config / auth-manager / auth-router / route-guard / sso-auth / sso-heartbeat
│   ├── views/                 # pages: login / home / user / account / role / permission / menu / platform / proxy-login / unauthorized / not-found
│   ├── components/            # shared components: layout(top/aside/bottom), DataTable/EditDialog/DetailDialog/SearchBox, per-resource list/edit
│   ├── request/apis/          # API wrappers: auth-api / user-api / account / role-api / permission-api / menu-api / platform-api / sso
│   ├── services/              # business service layer (mirrors apis)
│   ├── types/                 # TS type declarations (entity / vo / dto / models)
│   ├── locales/               # i18n (zh / en)
│   ├── sso-web/               # bundled SSO frontend SDK (auth / guard / heartbeat ...)
│   ├── store / utils / plugins / assets
│   ├── App.vue                # root component (watermark + layout)
│   └── main.ts                # entry
└── openapi.yaml / API_DOCUMENTATION.md   # API spec and docs
```

---

## Features & Implementation

### 1. Three login modes (auth subsystem)

`src/auth/` abstracts login/auth into a switchable "mode":

- **mock**: `authMock` local simulation — any account logs in, permissions are the built-in `MOCK_PERMISSIONS`; for pure UI development (`.env` `VITE_AUTH_MODE=mock`).
- **am**: directly calls the IAM backend `POST /api/v1/auth/validate-credentials` / `/register`; after login it stores the token and permissions locally (`AuthManager` keeps the token in `localStorage` as `iamToken`).
- **sso**: integrates `sso-server` — `sso-auth.ts` goes through the `/sso` proxy for the SSO authorization-code login; `proxy-login.vue` (`/proxyLogin`) is the SSO gateway callback entry; after success IAM takes over and issues its own kisso token (Cookie `sso` / Header `iamToken`).

The mode is determined by `VITE_AUTH_MODE` in `.env` (default `am`).

### 2. Route guard & permissions

- `src/router/index.ts`: routes carry `requiresAuth`, `permissions` (e.g. `paging:view`), `standalone` (standalone page) and `ssoGateway` meta; unmatched paths redirect to `/404`.
- `src/auth/route-guard.ts`: global `beforeEach`; unauthenticated users go to `/login`, unauthorized users to `/unauthorized` (with i18n `unauthorized.json`).
- `AuthManager.refreshPermissions()` loads permissions per mode: `mock` uses local simulation values, `am` reads local cache, `sso` requests the backend `/api/v1/auth/permissions`.

### 3. RBAC management UI

- Each resource (user / account / role / permission / menu / platform) follows the same `*.config.ts` + `*.init.ts` + `*.vue` convention:
  - `config.ts` defines columns, form fields and validation; `init.ts` wires query/save/delete behavior; `.vue` renders the page.
- Shared components `DataTable` (paginated table), `EditDialog` (edit modal), `DetailDialog` (detail) and `SearchBox` are reused via `composables`, reducing boilerplate.
- Roles and users support association maintenance: `role-rel-user-*` and `user-rel-role-*` handle the many-to-many user↔role mapping.

### 4. Platforms & platform resources

- `views/platform/`: `Platform.vue` for platform CRUD; `PlatformResource.vue` for platform resource maintenance (the backend `PlatformResourceController` "isolate users/roles/menus/permissions per platform").
- `platform-api.ts` / `platformService.ts` wrap the platform and platform-resource APIs.

### 5. SSO heartbeat keep-alive

- `src/auth/sso-heartbeat.ts` + `sso-heartbeat-instance.ts`: active only in `sso` mode; periodically fetches the SSO customization `heartbeatIntervalSeconds` to drive a heartbeat, triggers logout on session expiry, and pauses when the page is hidden (cooperates with `sso-server` for global logout).

### 6. i18n & watermark

- `locales/zh` and `locales/en`: menu text, unauthorized prompts, etc. `App.vue` overlays the current-user watermark via Element Plus `el-watermark`.

---

## Main Endpoints (behind the /iam proxy prefix)

| Endpoint | Description |
| --- | --- |
| POST /api/v1/auth/validate-credentials | login validation (am mode) |
| POST /api/v1/auth/register | self-service registration |
| GET  /api/v1/auth/platforms | authorized platforms |
| GET  /api/v1/auth/platform/{id}/menus | platform-scoped menus |
| GET  /api/v1/auth/platform/{id}/permissions | platform-scoped permissions |
| GET  /api/v1/auth/routes | user routes |
| GET  /api/v1/auth/permissions | user permissions |
| /api/v1/users, /accounts, /roles, /permissions, /menus, /platforms | RBAC resource CRUD |
| /iam/kisso/token/* | IAM session tokens (verify / renewal / logout) |
| /sso/* | SSO authorization-code login & callback proxied via /sso |

---

## Local Development

```bash
pnpm install            # install deps (or npm install)
pnpm dev                # dev mode (vite --mode dev, port 8649)
# other envs: pnpm sit / pre / pro
```

Dependency note: the `@keystone/*` packages (`adapter-element`, `runtime-core`, `runtime-web`, `tokens`) are vendored in
[`vendor/keystone/`](./vendor/keystone/README.md) and referenced from `package.json` via `file:`, so a public npm registry
is all you need — no private registry is required. Both `package-lock.json` and `pnpm-lock.yaml` are updated accordingly.

Copy the template first: `cp .env.example .env.dev` (`.env*` files are local-only and not tracked; adjust the backend URLs for your machine).

`.env.dev` key variables:

| Variable | Description |
| --- | --- |
| VITE_AUTH_MODE | login mode: mock / am / sso (default sso) |
| VITE_API_IAM_BASE | frontend IAM API prefix (e.g. `/iam`) |
| VITE_API_IAM_URL | dev proxy target (IAM backend, e.g. `http://localhost:6577/iam`) |
| VITE_API_SSO_BASE | SSO API prefix (e.g. `/sso`) |
| VITE_API_SSO_URL | dev proxy target (sso-server, e.g. `http://localhost:8443/`) |

Vite proxies both prefixes to IAM and sso-server respectively, avoiding cross-origin issues during development.

## Production Build

```bash
pnpm build:dev          # build dev artifact (same for sit/pre/pro)
# output is static assets, served with nginx/iam.conf as reverse proxy
```

Nginx (`nginx/iam.conf`): `/iam` -> IAM backend (long timeouts), `/sso` -> sso-server (with WebSocket upgrade), static assets cached for 1 year while HTML is not cached, and frontend routing falls back via `try_files`.

## Deployment

- `bash/ubuntu/deploy/install_iam-ui.sh`: Linux deployment (Nginx site + static artifacts); `unstall_iam-ui.sh` to remove.
- The frontend is pure static output served by Nginx; it should share the same domain as IAM/sso-server or go through unified prefixes to avoid cross-site Cookie restrictions.

---

## Relationship with am / sso

- This repo is the **admin frontend** of `am`; authentication/authorization logic lives in the `am` backend, and single sign-on in `sso`.
- `src/sso-web` is the frontend SDK that mirrors the backend `sso-client-web`, kept in sync per release.
- `proxyLogin` (`/proxyLogin`) is the SSO gateway callback entry; after login IAM issues its own token to take over the session.

---

## Contributing

1. Search existing issues first. Report security vulnerabilities privately as described in [SECURITY.md](./SECURITY.md).
2. Fork the repository (<https://github.com/sander-i/iam-ui>), branch from `master`, and keep changes focused.
3. Run `pnpm test:runtime`, `pnpm test:platform` and `pnpm build:dev` before submitting.
4. Open a pull request describing the change, related issues and how it was verified.
5. Read [CONTRIBUTING.md](./CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) before participating.

---

## License

This is a personal project released under the [MIT License](./LICENSE). It is not affiliated with any other project that shares the same name (such as other repositories or npm packages named `iam-ui`).
