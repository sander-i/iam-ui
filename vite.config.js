// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { fileURLToPath, URL } from 'node:url';

import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig(({ mode }) => {
    // 加载环境变量（兼容命令行模式）
    const env = loadEnv(mode, process.cwd(), ['VITE_', 'NODE_'])

    // 动态生成代理配置
    // keepPrefix=true 时保留前缀：iam 后端的 context-path 就是 /iam，
    // 剥掉前缀会让 /iam/sso/login 变成 /sso/login 打到后端 → 404。
    // sso 后端没有 context-path，/sso 前缀必须剥掉。
    const createProxy = (prefix, target, keepPrefix = false) => ({
        target,
        changeOrigin: true,
        ...(keepPrefix
            ? {}
            : {
                rewrite: (path) => path.replace(new RegExp(`^${prefix}`), ''),
                // 完整的路径处理
                pathRewrite: { [`^${prefix}`]: '' },
            }),
        // 安全增强配置
        headers: {
            'X-Proxy-Target': target
        }
    })

    // dev server 的代理 target 必须是绝对地址（http(s)://host:port）。
    // .env 里的 /iam、/sso 是给 nginx 反代用的路径前缀，直接当 target 会让
    // http-proxy 的 setupOutgoing 拿到没有 protocol/host 的 URL，对 null 调 split：
    //   Internal server error: Cannot read properties of null (reading 'split')
    // 浏览器侧只看到 500 + index.html，axios 再报 JSON.parse 失败。
    const isAbsoluteUrl = (v) => /^https?:\/\//i.test(String(v ?? '').trim())
    // dev 本机后端默认端口（am→6577 / sso-server→8443）
    const DEV_BACKEND_FALLBACK = {
        VITE_API_IAM_URL: 'http://127.0.0.1:6577',
        VITE_API_SSO_URL: 'http://127.0.0.1:8443',
    }

    const proxy = {}
    const addProxy = (baseKey, targetKey) => {
        const base = env[baseKey]
        if (!base) return
        const raw = env[targetKey]
        const fallback = mode === 'dev' ? DEV_BACKEND_FALLBACK[targetKey] : ''
        const target = isAbsoluteUrl(raw) ? String(raw).trim() : fallback
        if (!target) {
            // 非 dev 模式（sit/pre/pro 的 preview）不猜后端地址，跳过并提示
            console.warn(`[vite] 跳过代理 ${base}：${targetKey}="${raw}" 不是绝对地址（需 http(s)://host:port）`)
            return
        }
        if (!isAbsoluteUrl(raw)) {
            console.warn(`[vite] ${targetKey}="${raw}" 不是绝对地址，dev 回落到 ${target}`)
        }
        // /iam 保留前缀（后端 context-path 就是 /iam），/sso 剥掉（后端无 context-path）
        proxy[base] = createProxy(base, target, base === '/iam')
    }
    addProxy('VITE_API_IAM_BASE', 'VITE_API_IAM_URL')
    addProxy('VITE_API_SSO_BASE', 'VITE_API_SSO_URL')

    return {
        // 部署在站点根路径（nginx try_files 回 index.html），必须用绝对 base：
        // 相对 base('./') 会在 /dashboard/overview 这类深层路由把资源解析成
        // /dashboard/static/*.js，nginx 静态资源 location 直接 404
        base: '/',
        build: {
            outDir: 'dist', // 明确指定输出目录
            manifest: env.VITE_ENV === 'pre' || env.VITE_ENV === 'pro',
            // sourcemap: env.VITE_ENV !== 'pro',
            sourcemap: true,
            assetsDir: 'static', // 自定义静态资源目录
            chunkSizeWarningLimit: 1000, // 调大 chunk 警告阈值
            rollupOptions: {
                output: {
                    manualChunks: { // 手动分包优化
                        vendor: ['vue', 'vue-router'],
                        utils: ['axios']
                    }
                }
            }
        },
        plugins: [
            vue(),
        ],
        resolve: {
            alias: {
                '@': fileURLToPath(new URL('./src', import.meta.url)),
                '~': '/src'
            }
        },
        server: {
            host: '0.0.0.0',
            port: 8649,
            // 运行时产物不进 FSWatcher：Chrome profile、构建日志、dist 目录被外部进程占用时
            // 会抛 EBUSY 并直接终止 dev server（实测 .buildlogs/chrome-profile 的 VariationsSeed*.tmp）。
            watch: {
                ignored: ['**/.buildlogs/**', '**/dist/**', '**/node_modules/**']
            },
            // allowedHosts 需要 Vite >=5.4.12；当前依赖为 ^5.4.21，白名单生效。
            // 白名单只放行本机与 VITE_ALLOWED_HOSTS 注入的域名，绝不改回 true。
            // 默认只放行本机地址；额外域名一律由 VITE_ALLOWED_HOSTS（逗号分隔）注入，
            // 不再把任何具体业务域名写死在构建配置里（不要改回 true）。
            allowedHosts: [
                'localhost', '127.0.0.1', '::1',
                ...(env.VITE_ALLOWED_HOSTS ? env.VITE_ALLOWED_HOSTS.split(',').map(h => h.trim()).filter(Boolean) : [])
            ],
            proxy
        },
    }
})
