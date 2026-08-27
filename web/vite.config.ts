import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // 5174로 밀리면 출처가 달라져 마이크 권한이 사라진다. 조용히 옮겨가지 말고 실패하라.
    strictPort: true,
    host: 'localhost',
    proxy: {
      '/api': {
        // 'localhost'가 아니라 127.0.0.1. Windows의 Node는 localhost를 ::1로 먼저 풀지만
        // uvicorn은 IPv4만 바인딩해서, 셸 curl은 되는데 프록시만 ECONNREFUSED가 난다.
        target: 'http://127.0.0.1:8000',
        changeOrigin: false,
        // STT + LLM이 30~60초 걸린다. 데모 도중에 끊기면 안 된다.
        timeout: 180000,
        proxyTimeout: 180000,
      },
    },
  },
})
