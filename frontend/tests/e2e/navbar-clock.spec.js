import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

test.use({ timezoneId: 'America/Los_Angeles' });

async function openPage(page) {
  await page.addInitScript(() => localStorage.setItem('hospital-rx-token', 'fictional-clock-token'));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: 'fictional-clock-user', name: 'Fictional Member', role: 'patient' } } }));
  await page.route('**/api/settings/hospital', route => route.fulfill({ json: { settings: { version: 0, timeZone: 'Asia/Kabul' } } }));
  await page.goto('/settings');
}

test('navbar clock uses Kabul time, ticks automatically and rolls over at Kabul midnight', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-17T19:29:59Z') });
  await page.clock.pauseAt(new Date('2026-12-17T19:29:59Z'));
  await openPage(page);
  await expect(page.getByLabel('Current date', { exact: true })).toHaveText('17 Dec 2026');
  await expect(page.getByLabel('Current time', { exact: true })).toHaveText('23:59:59');
  await page.clock.runFor(2000);
  await expect(page.getByLabel('Current date', { exact: true })).toHaveText('18 Dec 2026');
  await expect(page.getByLabel('Current time', { exact: true })).toHaveText('00:00:01');
  await expect(page.getByLabel('Current time', { exact: true })).toHaveAttribute('datetime', '2026-12-17T19:30:01.000Z');
});

test('date and time stay side by side in all languages, themes and navbar sizes', async ({ page }, info) => {
  await page.clock.install({ time: new Date('2026-12-17T08:00:00Z') });
  await openPage(page);
  const clock = page.locator('header [role="group"]');
  await expect(clock).toBeVisible();
  const original = await clock.boundingBox();
  for (const language of ['ps', 'fa', 'en']) {
    await page.locator('#ui-language').selectOption(language);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(clock).toHaveAccessibleName(translations[language]?.['Current date and time in Kabul'] || 'Current date and time in Kabul');
    const bounds = await clock.boundingBox();
    expect(bounds.x).toBe(original.x);
    expect(bounds.width).toBe(original.width);
  }
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.screenshot({ path: info.outputPath('navbar-clock-desktop.png'), fullPage: true, animations: 'disabled' });
  for (const width of [1366, 1280, 1024, 768, 440, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const date = await page.getByLabel('Current date', { exact: true }).boundingBox();
    const time = await page.getByLabel('Current time', { exact: true }).boundingBox();
    expect(time.x).toBeGreaterThan(date.x + date.width);
    expect(Math.abs(date.y - time.y)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.screenshot({ path: info.outputPath('navbar-clock-mobile.png'), fullPage: true, animations: 'disabled' });
});
