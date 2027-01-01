# vendor/keystone

本目录内嵌了 iam-ui 依赖的 4 个 `@keystone/*` 包源码，使仓库可以只依赖公共 npm registry 独立构建，
不再需要内网私有 registry。

| 包 | 版本 | 上游来源 |
| --- | --- | --- |
| `@keystone/adapter-element` | 0.3.3 | keystone 设计系统（`packages/adapter-element`） |
| `@keystone/runtime-core` | 0.2.0 | keystone 设计系统（`packages/runtime-core`） |
| `@keystone/runtime-web` | 0.4.0 | keystone 设计系统（`packages/runtime-web`） |
| `@keystone/tokens` | 0.2.1 | keystone 设计系统（`packages/tokens`） |

说明：

- 内容与 2026-12 本仓库实际安装并验证的发布包一致（`package.json` 的 `files` 所列运行时文件），
  仅移除了包内自测脚本（`verify.mjs` / `test.mjs` / `contrast.mjs`）与生成物的 `.bak` 备份。
- 上游包原本标注 `UNLICENSED`；版权人（sander）在本仓库内将其以 MIT 许可随附，并补齐
  `SPDX-License-Identifier: MIT` 头，与 iam-ui 主仓许可证一致。
- `runtime-web` 对 `runtime-core` 的依赖由上游 pnpm 的 `workspace:^` 改为 `file:../runtime-core`，
  以便 npm / pnpm 都能解析。
- 升级方式：用新版本的上游包替换对应子目录内容，并保持上述三处约定（去掉自测脚本、`license: MIT`、
  SPDX 头；`runtime-web` 依赖写 `file:../runtime-core`）。
