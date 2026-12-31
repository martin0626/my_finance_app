import { defineConfig } from '@playwright/test';

const isCI = Boolean(process.env.CI);
const port = 4173;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // Leave the computer some room while it also runs the build.
  workers: isCI ? 2 : 4,
  // Only a busy computer needs this long. A test that passes doesn't wait for it.
  expect: { timeout: 10_000 },
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    // It would answer before the mocked API and files. pwa.spec.ts turns it on.
    serviceWorkers: 'block',
    // Recording every test makes the whole run much slower.
    trace: 'on-first-retry',
    // Windows has Edge, so nothing needs to be downloaded. CI installs Chromium.
    ...(!isCI && { channel: 'msedge' }),
  },
  projects: [
    {
      name: 'phone',
      use: {
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
    {
      name: 'tablet',
      use: { viewport: { width: 820, height: 1180 }, hasTouch: true },
    },
    { name: 'computer', use: { viewport: { width: 1440, height: 900 } } },
  ],
  // The real build, because the dev server loads styles and theme differently.
  webServer: {
    command: `pnpm build && pnpm preview --port ${port} --strictPort`,
    port,
    reuseExistingServer: !isCI,
  },
});
