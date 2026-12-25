import preact from '@preact/preset-vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  plugins: [preact()],
  // 字型按需載入，不內嵌進 CSS
  build: { target: 'es2022', chunkSizeWarningLimit: 900, assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined) },
  // 遊戲是延遲載入的，先列出來，開發時第一次點卡片才不會重載頁面
  optimizeDeps: { include: ['pixi.js', 'pixi.js/unsafe-eval', 'preact', 'preact/hooks'] },
  test: { include: ['src/**/*.test.ts'] },
});
