import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/sinko/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks: {
          'data-vocab-n5-n4': [
            './src/data/vocab/n5.json',
            './src/data/vocab/n4.json',
            './src/data/meanings-id/n5.json',
          ],
          'data-vocab-n3': ['./src/data/vocab/n3.json'],
          'data-kanji-grammar': [
            './src/data/kanji/n5.json',
            './src/data/kanji/n4.json',
            './src/data/kanji/n3.json',
            './src/data/grammar/n5.json',
            './src/data/grammar/n4.json',
            './src/data/grammar/n3.json',
          ],
        },
      },
    },
  },
});
