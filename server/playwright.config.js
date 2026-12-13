import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import { getTestDatabaseUri } from './tests/e2e/test-database.js';

const serverDirectory = dirname(fileURLToPath(import.meta.url));
const clientDirectory = resolve(serverDirectory, '../client');
const testDatabaseUri = getTestDatabaseUri();
const testEnvironment = {
  ...process.env,
  MONGODB_URI: testDatabaseUri,
  NODE_ENV: 'test',
  PORT: '5000'
};

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.spec.js',
  globalTeardown: './tests/e2e/global-teardown.js',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 20_000 },
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  outputDir: 'test-results',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'off',
    screenshot: 'only-on-failure',
    video: 'off'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ],
  webServer: [
    {
      command: 'node tests/e2e/server-controller.js',
      cwd: serverDirectory,
      url: 'http://127.0.0.1:5000/api/health',
      reuseExistingServer: false,
      timeout: 120_000,
      env: testEnvironment
    },
    {
      command: 'npm run dev -- --host 127.0.0.1',
      cwd: clientDirectory,
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: false,
      timeout: 60_000
    }
  ]
});
