import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

const id = '507f1f77bcf86cd799439011';

async function setup(page, role = 'patient') {
  await page.addInitScript(() => localStorage.setItem('hospital-rx-token', 'fictional-bell-token'));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id, role, name: 'Fictional Member' } } }));
  await page.route('**/api/settings/hospital', route => route.fulfill({ json: { settings: { version: 0, timeZone: 'Asia/Kabul' } } }));
}

const bell = page => page.locator('header a[href="/notifications"]');

test('bell polls automatically, caps the badge, recovers after failure and opens the inbox without marking read', async ({ page }) => {
  await page.clock.install();
  await setup(page);
  let count = 4;
  let fail = false;
  let reads = 0;
  const writes = [];
  await page.route('**/api/notifications?*', route => {
    expect(route.request().headers().authorization).toBe('Bearer fictional-bell-token');
    if (route.request().method() !== 'GET') writes.push(route.request().method());
    const params = new URL(route.request().url()).searchParams;
    if (params.get('limit') === '1') {
      reads++;
      expect(Object.fromEntries(params)).toEqual({ page: '1', limit: '1', read: 'false' });
      if (fail) return route.fulfill({ status: 500, json: {} });
    }
    return route.fulfill({ json: { unreadCount: count, notifications: [], pagination: { total: 0, totalPages: 0 } } });
  });
  await page.goto('/settings');
  await expect(bell(page)).toHaveAccessibleName('Open notifications · 4 unread');
  await expect(bell(page).locator('[data-count]')).toHaveAttribute('data-count', '4');
  count = 128;
  await page.clock.fastForward(30000);
  await expect(bell(page)).toHaveAccessibleName('Open notifications · 128 unread');
  await expect(bell(page).locator('[data-count]')).toHaveAttribute('data-count', '99+');
  fail = true;
  await page.clock.fastForward(30000);
  await expect(bell(page)).toHaveAccessibleName('Open notifications');
  await expect(bell(page).locator('[data-count]')).toHaveCount(0);
  fail = false; count = 0;
  await page.evaluate(() => dispatchEvent(new Event('online')));
  await expect(bell(page)).toHaveAccessibleName('Open notifications · 0 unread');
  await expect(bell(page).locator('[data-count]')).toHaveCount(0);
  await bell(page).click();
  await expect(page).toHaveURL(/\/notifications$/);
  await expect(page.getByRole('heading', { name: 'Notifications', exact: true })).toBeVisible();
  expect(reads).toBeGreaterThanOrEqual(4);
  expect(writes).toEqual([]);
});

test('marking a notification read refreshes the navbar immediately and logout removes polling', async ({ page }) => {
  await page.clock.install();
  await setup(page);
  let count = 1;
  let reads = 0;
  const item = { _id: id, type: 'announcement', title: 'Fictional notice', message: 'Fictional message', createdAt: '2026-12-17T06:00:00Z', readAt: null };
  await page.route('**/api/notifications?*', route => { reads++; return route.fulfill({ json: { unreadCount: count } }); });
  await page.route('**/api/notifications/' + id, route => route.fulfill({ json: { notification: item } }));
  await page.route('**/api/notifications/' + id + '/read', route => {
    count = 0;
    return route.fulfill({ json: { notification: { ...item, readAt: '2026-12-17T07:00:00Z' } } });
  });
  await page.route('**/api/auth/logout', route => route.fulfill({ json: {} }));
  await page.goto('/notifications/' + id);
  await expect(bell(page)).toHaveAccessibleName('Open notifications · 1 unread');
  await page.getByRole('button', { name: 'Mark as read' }).click();
  await expect(bell(page)).toHaveAccessibleName('Open notifications · 0 unread');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  const before = reads;
  await page.clock.fastForward(60000);
  expect(reads).toBe(before);
  await expect(bell(page)).toHaveCount(0);
});

for (const role of ['hospital_admin', 'receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist', 'patient']) test(role + ' has a notification bell with fixed multilingual mobile placement', async ({ page }, info) => {
  await setup(page, role);
  await page.route('**/api/notifications?*', route => route.fulfill({ json: { unreadCount: 3 } }));
  await page.goto('/settings');
  await expect(bell(page)).toHaveAccessibleName('Open notifications · 3 unread');
  await page.setViewportSize({ width: 320, height: 812 });
  const original = await bell(page).boundingBox();
  for (const language of ['ps', 'fa', 'en']) {
    await page.locator('#ui-language').selectOption(language);
    const label = translations[language]?.['Open notifications · {count} unread'] || 'Open notifications · {count} unread';
    const locale = language === 'en' ? 'en-GB' : language === 'ps' ? 'ps-AF' : 'fa-AF';
    const number = await page.evaluate(locale => (3).toLocaleString(locale), locale);
    await expect(bell(page)).toHaveAccessibleName(label.replace('{count}', number));
    const bounds = await bell(page).boundingBox();
    expect(bounds.x).toBe(original.x);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  if (role === 'hospital_admin') {
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await page.screenshot({ path: info.outputPath('navbar-bell-mobile-dark.png'), fullPage: true });
    await page.setViewportSize({ width: 1366, height: 800 });
    await page.screenshot({ path: info.outputPath('navbar-bell-desktop-dark.png'), fullPage: true });
  }
});
