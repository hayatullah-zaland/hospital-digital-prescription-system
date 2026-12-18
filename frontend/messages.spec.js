import { test, expect } from './browserTest.js';
import { translations } from './translations.js';
const admin = '507f1f77bcf86cd799439011';
const doctor = '507f1f77bcf86cd799439012';
const id = '507f1f77bcf86cd799439013';
const item = { _id: id, sender: { _id: doctor, name: 'Fictional Doctor', role: 'doctor' }, recipient: { _id: admin, name: 'Fictional Admin', role: 'hospital_admin' }, subject: 'Staff meeting', body: 'Please attend the fictional meeting.', readAt: null, createdAt: '2026-12-18T06:00:00Z' };
async function setup(page, role = 'hospital_admin') {
  await page.addInitScript(() => localStorage.setItem('hospital-rx-token', 'fictional-message-token'));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: admin, role, name: 'Fictional Admin' } } }));
  await page.route('**/api/settings/hospital', route => route.fulfill({ json: { settings: {} } }));
  await page.route('**/api/messages**', route => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/recipients')) return route.fulfill({ json: { recipients: [{ _id: doctor, name: 'Fictional Doctor', role: 'doctor' }] } });
    if (url.pathname === '/api/messages/' + id) return route.fulfill({ json: { message: item } });
    return route.fulfill({ json: { messages: [item], unreadCount: 1, pagination: { page: 1, total: 1, totalPages: 1 } } });
  });
}
test('inbox, sent, search, read action and navbar count', async ({ page }) => {
  await setup(page);
  let read = false;
  await page.route('**/api/messages/' + id + '/read', route => {
    read = true;
    return route.fulfill({ json: { message: { ...item, readAt: '2026-12-18T07:00:00Z' } } });
  });
  await page.route('**/api/messages?unread=true', route => route.fulfill({ json: { unreadCount: read ? 0 : 1 } }));
  await page.goto('/messages');
  await expect(page.getByRole('heading', { name: 'Messages', exact: true })).toBeVisible();
  await expect(page.locator('header a[href="/messages"]')).toHaveAccessibleName('Open messages · 1 unread');
  await page.getByRole('button', { name: 'Sent messages', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sent messages', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Inbox', exact: true }).click();
  await page.getByRole('textbox', { name: 'Search messages' }).fill('meeting');
  const searched = page.waitForRequest(r => r.url().includes('search=meeting'));
  await page.getByRole('button', { name: 'Search', exact: true }).click(); await searched;
  await page.getByRole('heading', { name: 'Staff meeting' }).click();
  await expect(page.getByRole('heading', { name: 'Staff meeting' })).toBeVisible();
  await page.getByRole('button', { name: 'Mark as read' }).click();
  await expect(page.locator('header a[href="/messages"]')).toHaveAccessibleName('Open messages · 0 unread');
  await page.getByRole('link', { name: 'Reply', exact: true }).click();
  await expect(page.getByLabel('Subject', { exact: true })).toHaveValue('Re: Staff meeting');
  await expect(page.getByLabel('Recipient', { exact: true })).toHaveValue(doctor);
});
test('compose validation and uncertain send reuse the same payload', async ({ page }) => {
  await setup(page);
  const bodies = [];
  await page.route('**/api/messages', route => {
    if (route.request().method() !== 'POST') return route.fallback();
    bodies.push(route.request().postDataJSON());
    if (bodies.length === 1) return route.fulfill({ status: 500, json: {} });
    return route.fulfill({ status: 201, json: { message: { ...item, sender: item.recipient, recipient: item.sender } } });
  });
  await page.goto('/messages/new');
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await expect(page.getByRole('alert')).not.toHaveCount(0);
  await page.getByLabel('Recipient', { exact: true }).selectOption(doctor);
  await page.getByLabel('Subject', { exact: true }).fill('Fictional subject');
  await page.getByLabel('Message text', { exact: true }).fill('Fictional text\nSecond line');
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Retry same message' })).toBeVisible();
  await expect(page.getByLabel('Message text', { exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Retry same message' }).click();
  await expect(page).toHaveURL(new RegExp('/messages/' + id + '$'));
  expect(bodies).toHaveLength(2); expect(bodies[0]).toEqual(bodies[1]);
  expect(bodies[0].requestId).toMatch(/^[a-f\d-]{36}$/);
});
test('responsive reference layout preserves placement in all languages and themes', async ({ page }, info) => {
  await setup(page); await page.goto('/messages');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(page.getByRole('heading', { name: 'Staff meeting' })).toBeVisible();
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.screenshot({ path: info.outputPath('messages-dark.png'), fullPage: true });
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const initial = await page.locator('header a[href="/messages"]').boundingBox();
    for (const language of ['ps', 'fa', 'en']) {
      await page.locator('#ui-language').selectOption(language);
      await expect(page.getByRole('heading', { name: translations[language]?.Messages || 'Messages', exact: true })).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
      expect((await page.locator('header a[href="/messages"]').boundingBox()).x).toBe(initial.x);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  await page.screenshot({ path: info.outputPath('messages-mobile.png'), fullPage: true });
});
test('patients and external pharmacists have no messaging navigation or access', async ({ page }) => {
  for (const role of ['patient', 'external_pharmacist']) {
    await setup(page, role); await page.goto('/messages');
    await expect(page.locator('header a[href="/messages"]')).toHaveCount(0);
    await expect(page.locator('nav a[href="/messages"]')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Messages', exact: true })).toHaveCount(0);
  }
});

test('message indicator polls, hides a failed count and stops after logout', async ({ page }) => {
  await page.clock.install(); await setup(page);
  let count = 2, fail = false, reads = 0;
  await page.route('**/api/messages?unread=true', route => {
    reads++;
    if (fail) return route.fulfill({ status: 500, json: {} });
    return route.fulfill({ json: { unreadCount: count } });
  });
  await page.route('**/api/auth/logout', route => route.fulfill({ json: {} }));
  await page.goto('/settings');
  const indicator = page.locator('header a[href="/messages"]');
  await expect(indicator).toHaveAccessibleName('Open messages · 2 unread');
  count = 105; await page.clock.fastForward(30000);
  await expect(indicator).toHaveAccessibleName('Open messages · 105 unread');
  await expect(indicator).toContainText('99+');
  fail = true; await page.clock.fastForward(30000);
  await expect(indicator).toHaveAccessibleName('Open messages');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  const stopped = reads; await page.clock.fastForward(60000); expect(reads).toBe(stopped);
});
