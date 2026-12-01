import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      // API 与静态预览都走同源代理，保证会话 Cookie 和 iframe 可视化编辑可用
      '/api': {
        target: 'http://127.0.0.1:8123',
        changeOrigin: true,
        cookieDomainRewrite: '127.0.0.1',
      },
    },
  },
})