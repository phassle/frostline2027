const { resolve } = require('node:path');
const { defineConfig } = require('@playwright/test');

const chromium = process.env.FROSTLINE_CHROMIUM;

module.exports = defineConfig({
  testDir: './playwright',
  testMatch: '**/*.spec.cjs',
  outputDir: resolve(__dirname, '../../artifacts/frostline-playwright'),
  forbidOnly: true,
  workers: 1,
  retries: 0,
  timeout: 35000,
  reporter: 'list',
  use: {
    browserName: 'chromium',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: { mode: 'retain-on-failure', size: { width: 390, height: 844 } },
    launchOptions: {
      ...(chromium && { executablePath: chromium }),
      args: ['--disable-background-networking', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    },
  },
});
