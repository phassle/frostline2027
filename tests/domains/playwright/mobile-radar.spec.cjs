const { test, expect } = require('@playwright/test');
const { serveWorker } = require('./local-worker.cjs');

let local;
test.beforeAll(async () => { local = await serveWorker(); });
test.afterAll(async () => { await local?.close(); });

test('Goals → Scan starts the mobile radar', {
  tag: '@mobile-goals-scan',
  annotation: { type: 'Gherkin', description: 'tests/domains/features/mobile-radar.feature' },
}, async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === local.origin ? route.continue() : route.abort());

  await test.step('Start a fresh campaign from the normal address', async () => {
    expect((await page.goto(local.origin + '/', { waitUntil: 'domcontentloaded' })).status()).toBe(200);
    await page.getByRole('button', { name: 'Start game', exact: true }).tap();
    await page.getByRole('button', { name: 'Skip tutorial', exact: true }).tap();
  });

  const goals = page.getByRole('button', { name: 'Goals', exact: true });
  const scan = page.locator('#scan'); // The same element changes from Scan to Live.
  await test.step('Open Goals and find the available Scan action', async () => {
    await expect(goals).toHaveAttribute('aria-expanded', 'false');
    await expect(scan).toBeHidden();
    await goals.tap();
    await expect(goals).toHaveAttribute('aria-expanded', 'true');
    await expect(scan).toBeVisible();
    await expect(scan).toHaveText('Scan');
    await expect(scan).toBeEnabled();
  });

  await test.step('Scan activates the radar, not just the button', async () => {
    await scan.tap();
    await expect(scan).toHaveText('Live', { timeout: 3500 });
    await expect(scan).toBeDisabled();
    const radar = await page.evaluate(() => ({ remaining: radarUntil - elapsed, cooldown: radarReady - radarUntil }));
    expect(radar.remaining).toBeGreaterThan(0);
    expect(radar.remaining).toBeLessThanOrEqual(8);
    expect(radar.cooldown).toBeGreaterThan(0);
    expect(errors).toEqual([]);

    const path = testInfo.outputPath('mobile-radar-live.png');
    await page.screenshot({ path, animations: 'disabled' });
    await testInfo.attach('Radar Live on mobile', { path, contentType: 'image/png' });
  });
});
