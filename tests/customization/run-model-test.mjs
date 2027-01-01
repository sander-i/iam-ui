// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

/**
 * 构建并运行定制化模型单测。
 *
 * 该用例需要 sso-ui 仓库里的解析器与示例 JSON（normalize / themes/resolve / docs/examples），
 * 属于跨项目依赖。sso-ui 目录不再写死在构建命令里：
 *   - 默认取 iam-ui 的同级目录 ../sso-ui
 *   - 可用环境变量 SSO_UI_DIR 指向任意位置的 sso-ui 仓库根目录
 * 目录不可用时直接报错退出，避免 esbuild 抛出难懂的模块解析失败。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { build } from 'esbuild'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const ssoDir = path.resolve(root, process.env.SSO_UI_DIR || '../sso-ui')

const required = [
  'src/customization/normalize.ts',
  'src/themes/resolve.ts',
  'docs/examples/client-customization.v2.json',
]
const missing = required.filter((rel) => !fs.existsSync(path.join(ssoDir, rel)))

if (missing.length) {
  console.error(`[test:customization] sso-ui 目录无效: ${ssoDir}`)
  for (const rel of missing) console.error(`  缺少 ${rel}`)
  console.error('请把 sso-ui 仓库放在同级目录，或设置环境变量 SSO_UI_DIR 指向其根目录')
  process.exit(2)
}

const outfile = path.join(root, 'node_modules/.cache/customization-model.cjs')

/**
 * `@/` 前缀在两边含义不同：iam-ui 自己的源码指向 iam-ui/src，sso-ui 源码指向 sso-ui/src。
 * 因此按发起方文件所在仓库分别解析，避免把 sso-ui 的 `@/customization/types` 解析到 iam-ui 里。
 */
const scopedAtAlias = {
  name: 'scoped-at-alias',
  setup(b) {
    b.onResolve({ filter: /^@\// }, async (args) => {
      const fromSso = path.relative(ssoDir, args.importer).split(path.sep)[0] !== '..'
      const base = fromSso ? path.join(ssoDir, 'src') : path.join(root, 'src')
      return b.resolve('./' + args.path.slice(2), { resolveDir: base, kind: args.kind })
    })
  },
}

await build({
  entryPoints: [path.join(here, 'model.test.ts')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile,
  alias: {
    '@sso': path.join(ssoDir, 'src'),
  },
  plugins: [scopedAtAlias],
  define: { 'import.meta.env.DEV': 'false' },
  logLevel: 'warning',
})

const run = spawnSync(process.execPath, [outfile], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, SSO_UI_DIR: ssoDir },
})

process.exit(run.status ?? 1)
