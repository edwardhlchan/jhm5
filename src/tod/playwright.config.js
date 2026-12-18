import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: 'cloud-ui.spec.js',
  use: { browserName: 'chromium', baseURL: 'http://127.0.0.1:5181' },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5181 --strictPort',
    url: 'http://127.0.0.1:5181',
    reuseExistingServer: true,
    timeout: 30000,
  },
});
