import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { voiceAssets } from './src/voice/vitePlugin'

export default defineConfig({
  plugins: [react(), voiceAssets()],
  server: {
    proxy: process.env.LOCAL_AI === '1' ? { '/api': 'http://127.0.0.1:8787' } : undefined,
  },
  optimizeDeps: { exclude: ['kokoro-js', '@huggingface/transformers'] },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          curriculum: [
            './src/lessons/curriculum.ts',
            './src/lessons/reviewExamples.ts',
            './src/lessons/recordings.json',
          ],
        },
      },
    },
  },
  worker: { format: 'es' },
})
