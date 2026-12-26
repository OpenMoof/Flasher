import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { version } from './package.json'

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the built app works under any GitHub Pages sub-path.
  base: './',
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // Dev-only proxy so the browser calls a same-origin /vanmoof/* (no CORS); Vite forwards it
  // to the VanMoof API server-side. In production, serve /vanmoof/ from your own proxy.
  server: {
    proxy: {
      '/vanmoof': {
        target: 'https://api.vanmoof-api.com/v8',
        changeOrigin: true,
        rewrite: (path) => path.replace('/vanmoof', ''),
      },
      '/openmoof': {
        target: 'https://api.openmoof.com',
        changeOrigin: true,
        rewrite: (path) => path.replace('/openmoof', ''),
      },
    },
  },
})
