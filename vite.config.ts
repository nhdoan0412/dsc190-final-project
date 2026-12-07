import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
export default defineConfig({
  base: '/dsc190-final-project/',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        docs: resolve(import.meta.dirname, 'index.html'),
        app: resolve(import.meta.dirname, 'app/index.html'),
      },
    },
  },
  test: { include: ['tests/**/*.test.ts'] },
});
