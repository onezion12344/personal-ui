import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const page = (path: string) => new URL(path, import.meta.url).pathname

// GitHub Pages project site: https://<owner>.github.io/personal-ui/
// `base` must match so asset URLs resolve on Pages.
const base = '/personal-ui/'

export default defineConfig({
  base,
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname,
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon-180.png'],
      manifest: {
        name: 'Personal UI — 今天需要我处理什么？',
        short_name: 'Personal UI',
        description:
          'Personal OS 的每日注意力面板：汇聚、排序并渲染今天需要你处理的事。当前为演示数据。',
        lang: 'zh-CN',
        dir: 'ltr',
        start_url: '/personal-ui/',
        scope: '/personal-ui/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b1020',
        theme_color: '#4f46e5',
        categories: ['productivity', 'utilities'],
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Precache the app shell + the single Vite entry chunk. Lazy icon/markdown
        // chunks are optional decoration and are not needed for the offline demo.
        globPatterns: [
          '**/*.{css,html,svg,png,ico,webmanifest,json}',
          'assets/main-*.js',
          'assets/index-*.js',
          'assets/experiment-*.js',
          'registerSW.js',
        ],
        navigateFallback: '/personal-ui/index.html',
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      input: {
        main: page('./index.html'),
        experiment: page('./experiment/index.html'),
      },
    },
  },
})
