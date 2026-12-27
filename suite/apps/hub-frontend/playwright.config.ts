import { defineConfig, devices } from '@playwright/test';
import chromium from '@sparticuz/chromium';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { chromiumExecutablePath } from './e2e/chromium-path';

const here = __dirname;
chromium.setGraphicsMode = false;
const executablePath = process.env.CHROMIUM_PATH || chromiumExecutablePath();

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 12_000 },
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    baseURL: 'http://127.0.0.1:4200',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    launchOptions: {
      executablePath,
      args: process.env.CHROMIUM_PATH ? [] : chromium.args.filter(a=>a!=='--single-process'),
      env: {
        ...process.env,
        FONTCONFIG_PATH: resolve(tmpdir(), 'fonts'),
      },
    },
  },
  webServer: [
    {
      command: 'npm run start:e2e-browser',
      cwd: resolve(here, '../../backend'),
      url: 'http://127.0.0.1:8080/health',
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
      command: 'npm start -- --host 127.0.0.1 --port 4200 --live-reload=false --hmr=false',
      cwd: here,
      url: 'http://127.0.0.1:4200/login',
      timeout: 120_000,
      reuseExistingServer: false,
    },
  ],
  projects: [
    {
      name: 'desktop-chromium',
      testMatch: /desktop\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chromium',
      testMatch: /mobile\.spec\.ts/,
      use: { ...devices['Pixel 7'] },
    },
  ],
});
