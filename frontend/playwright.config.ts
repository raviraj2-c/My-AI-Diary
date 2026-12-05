import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  retries: 0,
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:5173',
    trace: 'on-first-retry',
    // Optional: point at an installed Chrome instead of `npx playwright install chromium`
    ...(process.env.PW_CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } } : {}),
  },
  projects: [
    {
      name: 'desktop-light',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'mobile-dark',
      use: { ...devices['Pixel 5'], viewport: { width: 360, height: 800 }, colorScheme: 'dark' },
    },
    {
      name: 'hi-locale',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, locale: 'hi-IN' },
    },
  ],
});
