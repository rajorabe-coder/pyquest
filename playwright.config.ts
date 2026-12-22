import { defineConfig, devices } from '@playwright/test';

const local = process.env.CHROMIUM_LOCAL;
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
  use: { baseURL: 'http://localhost:4173/pyquest/', locale: 'fr-FR', trace: 'retain-on-failure' },
  webServer: { command: 'npm run preview', url: 'http://localhost:4173/pyquest/', reuseExistingServer: true },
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
