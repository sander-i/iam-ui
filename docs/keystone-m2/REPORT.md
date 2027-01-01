# keystone M2 · iam-ui 接入后视觉回归报告

- 分支：`master`
- 采集日期：2026-11-15
- 依赖版本：`@keystone/tokens` `^0.1.0`、`@keystone/adapter-element` `^0.2.0`、`@keystone/runtime-web` `^0.1.0`
- 采集环境：Chrome（Playwright），视口 1280×720，dev server `http://127.0.0.1:8649`，`VITE_AUTH_MODE=mock`
- 取样范围：8 条路由 × light/dark = 16 张，见 `after/`

## 1. 被验证的改动

| 提交 | 内容 |
|---|---|
| `a4a77cb` | 四步接入：`tokens.css` → EP → `element-bridge.css` → 业务样式；`applyTheme()` 调用点 |
| `651ef5b` | 依赖切 Nexus `^0.1.0` |
| `835e03e` | CI 的 `cafile` 换 `NODE_EXTRA_CA_CERTS` |
| `f892795` / `5793f37` | `adapter-element` 升 `^0.2.0`（同步 pnpm-lock 与 package-lock） |

## 2. 计算样式实测

命令：Playwright `page.evaluate` 读取 `getComputedStyle(document.documentElement)` 与目标元素的 `backgroundColor`。

| 指标 | light 实测 | dark 实测 | 期望 | 结论 |
|---|---|---|---|---|
| `html` / `body` 背景 | `rgb(238,244,253)` | `rgb(7,13,25)` | `--ds-color-bg` | ✅ 随主题 |
| `--ds-color-accent` | `#1769e0` | `#4d8dff` | 令牌值 | ✅ |
| `--el-color-primary` | `#1769e0` | `#4d8dff` | 等于 accent | ✅ |
| `--el-color-success` | `#12855a` | `#35c48a` | 等于 `--ds-color-success` | ✅ |
| `--el-fill-color-blank` | `#ffffff` | `#0f1a2c` | `--ds-color-surface` | ✅ |
| `.el-card` 背景 | `rgb(255,255,255)` | `rgb(15,26,44)` | surface | ✅ |
| `.el-table__header th` | `rgb(255,255,255)` | `rgb(15,26,44)` | surface | ✅ |
| `.el-aside` 背景 | `rgb(255,255,255)` | `rgb(15,26,44)` | surface | ✅ |

## 3. 暗色漏接扫描

判定规则：暗色主题下，画面中面积 > 40000 px² 且背景亮度 > 180 的块视为"漏接令牌"。

| 路由 | 浅色大面积块 | 暗色漏接块 |
|---|---|---|
| `/dashboard/overview` | 5 | **0** |
| `/system/user` | 12 | **0** |
| `/system/role` | 11 | **0** |
| `/system/menu` | 13 | **0** |
| `/system/account` | 11 | **0** |
| `/system/platform` | 11 | **0** |
| `/audit/login-log` | 2 | **0** |
| `/org` | 7 | **0** |

8 条路由暗色下全部零漏接。浅色下的大面积白块是卡片/表格的正常底色（surface = `#ffffff`），非缺陷。

## 4. 遗留（不影响本次验收）

1. **21 处硬编码色值仍在**，分布在 `login.vue`（`#f5f7fa`、`#606266`）、`unauthorized.vue`（9 处）、`access.vue`、`PlatformResource.vue`、`change-log.vue`、`watermark.vue`（`#ccc`）。这些页面未在此轮 8 路由取样内，暗色下的表现**未验证**。
2. **死样式文件 4 个**：`src/assets/main.css`、`src/assets/styles/main.scss`（0 字节）、`layout.scss`、`platform/platform.scss`，均 0 引用。`main.css` 里的 `body { background }` 因此从未生效，后被 `adapter-element@0.2.0` 的 `html, body` 兜底规则覆盖。
3. `DataTable.vue:134` 的 `<style scoped src="...data-table.scss">` 被注释掉，该文件修改不生效。
4. `_variables.scss` 的 `$colors`（EP 默认色）、`$box-shadow`、`$font-family-base`、`$transition` 消费次数为 0。
5. 未接 `@keystone/stylelint-config`，上述硬编码无工具拦截。

## 5. 复现

```bash
# 依赖
pnpm install

# 启动（mock 模式，需 .env.dev.local 写 VITE_AUTH_MODE=mock）
pnpm dev            # 8649

# 采集：任意账号密码可登录，逐路由加 ?theme=light|dark
```
