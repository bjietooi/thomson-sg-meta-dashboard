import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/sheet-data': {
        target: 'https://docs.google.com',
        changeOrigin: true,
        followRedirects: true,
        rewrite: () =>
          '/spreadsheets/d/e/2PACX-1vTCSfD8ZO8Qw4IM_WsBWN4a9H-qcBZ5FJZUDIFLzXkP0X-VDB3C0Aa1RQqrTU-7SC7g8SgSLkpBRB_W/pub?output=csv',
      },
    },
  },
})
