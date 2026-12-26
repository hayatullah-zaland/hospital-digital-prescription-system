import { defineConfig } from '@playwright/test';
import { tmpdir } from 'node:os';
import path from 'node:path';

const existingServer = process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '*.spec.js',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  // د ازموینې پایلې د پروژې له فولډرونو بهر ساتو.
  outputDir: path.join(tmpdir(), 'hospital-rx-browser-results'),
  use: {
    baseURL: existingServer || 'http://127.0.0.1:5180',
    channel: 'msedge',
    headless: true,
    colorScheme: 'light',
  },
  webServer: existingServer ? undefined : {
    command: 'npm run dev -- --host 127.0.0.1 --port 5180 --strictPort',
    url: 'http://127.0.0.1:5180',
    reuseExistingServer: false,
  },
});
