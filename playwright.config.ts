import { defineConfig, devices } from '@playwright/test';

const local = process.env.CHROMIUM_LOCAL;
// Avec PYQUEST_URL, les tests visitent une adresse déjà en ligne au lieu du dossier dist/.
const enLigne = process.env.PYQUEST_URL;
const adresse = enLigne ?? 'http://localhost:4173/pyquest/';
const chromium = local ? { launchOptions: { executablePath: local } } : {};

export default defineConfig({
  testDir: 'tests/navigateur',
  timeout: 90_000,
  expect: { timeout: 30_000 },
  // Un seul test à la fois par machine : chaque page charge son propre Python.
  workers: process.env.CI ? 2 : 3,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  // Sans animation : un écran qui glisse encore fausserait la mesure des contrastes.
  use: { baseURL: adresse, locale: 'fr-FR', trace: 'retain-on-failure', contextOptions: { reducedMotion: 'reduce' } },
  webServer: enLigne ? undefined : { command: 'npm run preview', url: adresse, reuseExistingServer: true },
  projects: [
    { name: 'mac-chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, ...chromium } },
    { name: 'iphone-chromium', use: { ...devices['Pixel 7'], viewport: { width: 402, height: 780 }, ...chromium } },
    // WebKit est le moteur de Safari. C'est ce qui ressemble le plus à un iPhone, sans en être un.
    ...(process.env.CI ? [
      { name: 'mac-webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } } },
      { name: 'iphone-webkit', use: { ...devices['iPhone 15'], viewport: { width: 402, height: 780 } } },
    ] : []),
  ],
});
