import { defineConfig } from '@playwright/test';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Live tests خپل Vite او API لري؛ پر اصلي 5173/5000 سرورونو نه ننوځي.
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'live-api.e2e.js',
  workers: 1,
  fullyParallel: false,
  timeout: 45000,
  reporter: 'list',
  outputDir: path.join(tmpdir(), 'hospital-rx-live-results'),
  use: { baseURL: 'http://127.0.0.1:5181', channel: 'msedge', headless: true },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5181 --strictPort',
    url: 'http://127.0.0.1:5181',
    reuseExistingServer: false,
    env: { HOSPITAL_RX_TEST_API_URL: 'http://127.0.0.1:5801' },
  },
});
