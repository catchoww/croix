import { defineConfig, devices } from '@playwright/test';
import { nombreDeComptes, portFerme, portOverpass, sessionE2e } from './e2e/comptes';

const port = 3100;
const baseURL = `http://localhost:${port}`;

// Les tests tournent contre le build de production (npm run build avant) : le service worker
// n'existe pas avec next dev.
export default defineConfig({
  testDir: 'e2e',
  // les machines de la CI ont moins de cœurs
  workers: process.env.CI ? 3 : nombreDeComptes,
  // de la marge pour une machine chargée : une attente qui aboutit ne dure pas plus longtemps
  timeout: 90_000,
  expect: { timeout: 15_000 },
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  globalSetup: './e2e/preparation.ts',
  use: {
    ...devices['Pixel 7'],
    baseURL,
    storageState: sessionE2e,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: `npm run start -- -p ${port}`,
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      env: { BETTER_AUTH_URL: baseURL, OVERPASS_URL: `http://localhost:${portOverpass}` },
    },
    {
      command: `npm run start -- -p ${portFerme}`,
      url: `http://localhost:${portFerme}/connexion`,
      reuseExistingServer: !process.env.CI,
      env: { BETTER_AUTH_URL: `http://localhost:${portFerme}`, INSCRIPTIONS_FERMEES: '1' },
    },
  ],
});
