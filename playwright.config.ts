import { defineConfig } from '@playwright/test';

const PORT = 4317;
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'off' },
  projects: [
    { name: '手機', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: '桌機', use: { viewport: { width: 1280, height: 800 } } },
  ],
  // e2e 模式會把遊戲場景掛到 window.__hit，正式建置沒有
  webServer: { command: `npx vite build --mode e2e --outDir test-results/site --emptyOutDir && npx vite preview --outDir test-results/site --port ${PORT} --strictPort --bypass-lock`, port: PORT, reuseExistingServer: false },
});
