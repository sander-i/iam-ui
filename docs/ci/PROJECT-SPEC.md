# 项目规范记忆

> **项目属性：私域项目**（不对外发布）。属性登记见 `docs/standards/project-registry.md`；环境类取值仍按第 2 节查运维手册。

本文件是本仓规范的唯一入口。仓库内不再保存规范副本。

## 1. 开源规范（所有仓必读）

- 指针：`docs/standards/open-source-spec.md`（位于工作区根，不在本仓）
- 自检：按 `docs/standards/open-source-spec.md` 第 3 节执行；本仓不内嵌具体匹配模式。

## 2. 非开源规范（环境相关）

- 指针：`docs/standards/closed-source-spec.md`（位于工作区根，不在本仓）
- 权威正文：运维操作手册 `<运维操作手册路径待补>`
- 环境分配的端口、IP、域名、证书、nginx、Jenkins、数据库、凭据一律查手册；本仓只记录 `ci/project.yaml` 契约值。

## 3. 开发与分支规范

- 开发规范：`docs/standards/development-specifications.md`
- 分支规范：`docs/standards/git-branch-managerment-norm.md`

## 4. 本项目差异

| 项 | 值 |
|---|---|
| app | `iam-ui` |
| 类型 | `vue` |
| 契约端口（`ci/project.yaml`） | `8649` |
| context-path | 无 |
| 健康检查 | `/healthz` |
| 外部副作用 | 无 |
