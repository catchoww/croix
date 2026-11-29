import { defineConfig, devices } from '@playwright/test';

const port = 3100;
const baseURL = `http://localhost:${port}`;

// Les tests tournent contre le build de production (npm run build avant) : le service worker
// n'existe pas avec next dev.
export default defineConfig({
  testDir: 'e2e',
  // tous les tests écrivent dans le même compte
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  globalSetup: './e2e/preparation.ts',
  use: {
    ...devices['Pixel 7'],
    baseURL,
    storageState: 'playwright/.auth/session.json',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run start -- -p ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    env: { BETTER_AUTH_URL: baseURL },
  },
});
