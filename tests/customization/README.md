# 定制化表单测试

## 1. 纯逻辑单测（无需浏览器）

```bash
pnpm test:customization
```

覆盖 `src/utils/customization-model.ts` 与 sso-ui 解析器的联合行为：

- `examples/v2.json` 读入表单 → 输出 → 前端 normalize，与原示例归一化结果一致；
- v1 legacy 段（`style.opacities` / `align` / `background`）在表单编辑后原样保留（P0 回归）；
- `layout` 未配置时用空值表示，不写入 JSON，`displayLayout()` 兜底 `split`（P1 回归）；
- 节日增删改、令牌/资产空值省略、`priority` 夹取、脏 JSON 回落。

### 跨项目依赖：sso-ui

本用例导入 sso-ui 的 `src/customization/normalize.ts`、`src/themes/resolve.ts` 与
`sso-ui/docs/examples/*.json`。iam-ui 不拷贝这些解析器，必须能访问到 sso-ui 仓库：

- 默认读取同级目录 `../sso-ui`；
- 其他位置用环境变量 `SSO_UI_DIR` 指定 sso-ui 仓库根目录：

```bash
SSO_UI_DIR=/path/to/sso-ui pnpm test:customization   # Git Bash
set SSO_UI_DIR=D:\code\sso-ui && pnpm test:customization   # cmd
```

目录不可用时脚本以退出码 2 终止并列出缺失文件，不会抛出 esbuild 的模块解析错误。
构建入口是 `run-model-test.mjs`：它按发起方文件分别解析 `@/`（iam-ui 归 iam-ui/src，sso-ui 归 sso-ui/src），
`@sso` 作为 sso-ui 源码的显式别名。

## 2. 浏览器 E2E（需 iam-ui dev + Chrome CDP）

前置：

```bash
# 终端 1：iam-ui dev（mock 登录，免后端）
VITE_AUTH_MODE=mock pnpm dev

# 终端 2：headless Chrome（CDP 9333）
chrome --headless=new --remote-debugging-port=9333 --user-data-dir=<tmp> about:blank
```

运行（工作目录 `iam-ui`，需按实际端口设 `AM`；`SSO_UI_DIR` 规则同上）：

```bash
AM=http://127.0.0.1:8651 node tests/customization/e2e-dialog.mjs
AM=http://127.0.0.1:8651 node tests/customization/e2e-save.mjs
```

- `e2e-dialog.mjs`：对话框打开、6 页签、节日计数、品牌回填、预览 iframe。
- `e2e-save.mjs`：仅校验、警告透传、结构非法时阻止保存（PUT 为 0）、合法保存请求体为 v2 契约。

两个脚本都用 `Fetch.fulfillRequest` stub 掉 IIAM 接口，不依赖真实后端与数据库。
