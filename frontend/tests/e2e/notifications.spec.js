import { test, expect, isWorkspaceBackgroundRequest } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

const id = '507f1f77bcf86cd799439011';
const accountId = '607f1f77bcf86cd799439022';
const secondId = '707f1f77bcf86cd799439033';
const item = { _id: id, type: 'announcement', recipient: accountId, title: 'Fictional clinic announcement', message: 'Please check the fictional notice board.', createdAt: '2026-12-15T06:00:00Z', readAt: null };
const account = { _id: accountId, name: 'Fictional recipient', email: 'recipient@example.test', role: 'patient' };
function list(notifications = [item], page = 1, total = 1, unreadCount = 7) { return { notifications, unreadCount, pagination: { page, limit: 10, total, totalPages: Math.ceil(total / 10) } }; }
async function setup(page, role = 'patient', language = 'en') {
  const unexpected = [];
  await page.addInitScript(({ language }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: language === 'en' ? 'light' : 'dark' }));
  }, { language });
  // ټول API ځوابونه خیالي دي؛ عادي database ته نه لیکو.
  await page.route(/^https?:\/\/[^/]+\/api\//, route => {
    if (isWorkspaceBackgroundRequest(route.request())) return route.fallback();
    unexpected.push(route.request().url());
    return route.fulfill({ status: 500, json: {} });
  });
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: accountId, role, name: 'Fictional user' } } }));
  await page.route('**/api/notifications?*', route => route.fulfill({ json: list() }));
  await page.route('**/api/notifications/' + id, route => route.fulfill({ json: { notification: item } }));
  await page.route('**/api/auth/users?*', route => route.fulfill({ json: { users: [account], pagination: { totalPages: 1 } } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 7 }, generatedAt: item.createdAt } } }));
  return unexpected;
}
async function fill(page) {
  await page.getByLabel('Recipient login account', { exact: true }).selectOption(accountId);
  await page.getByLabel('Announcement title', { exact: true }).fill('  Fictional notice  ');
  await page.getByLabel('Announcement message', { exact: true }).fill('  Please check the fictional notice board.  ');
}
async function send(page, name = 'Send announcement') {
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name, exact: true }).click();
}

test('own inbox filters and paginates server results without recipient queries or automatic writes', async ({ page }, testInfo) => {
  const unexpected = await setup(page); const queries = []; const writes = [];
  page.on('request', request => { if (request.url().includes('/api/notifications') && request.method() !== 'GET') writes.push(request.method()); });
  await page.route('**/api/notifications?*', route => {
    expect(route.request().headers().authorization).toBe('Bearer fictional-token');
    const params = new URL(route.request().url()).searchParams;
    if (params.get('limit') === '1') return route.fulfill({ json: { unreadCount: 7 } });
    queries.push(Object.fromEntries(params));
    return route.fulfill({ json: list(params.get('page') === '2' ? [] : [item], Number(params.get('page')), 11) });
  });
  await page.goto('/notifications'); await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByText('7', { exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('notifications-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('No notifications match this page and filter.')).toBeVisible();
  await page.getByLabel('Notification status', { exact: true }).selectOption('true');
  await expect(page.getByRole('article')).toHaveCount(1);
  await page.getByLabel('Notification status', { exact: true }).selectOption('false');
  await expect(page.getByText('Page 1 of 2')).toBeVisible();
  expect(queries).toContainEqual({ page: '1', limit: '10', read: 'true' });
  await expect.poll(() => queries.length).toBe(4);
  expect(queries[3]).toEqual({ page: '1', limit: '10', read: 'false' });
  expect(writes).toEqual([]); expect(unexpected).toEqual([]);
});

test('explicit mark-read updates server time and refreshed inbox/dashboard counts', async ({ page }) => {
  const unexpected = await setup(page); let current = item; let writes = 0;
  await page.route('**/api/notifications/' + id, route => route.fulfill({ json: { notification: current } }));
  await page.route('**/api/notifications/' + id + '/read', route => {
    expect(route.request().method()).toBe('PATCH'); expect(route.request().postDataJSON()).toEqual({}); writes++;
    current = { ...item, readAt: '2026-12-15T06:30:00Z' };
    return route.fulfill({ json: { notification: current } });
  });
  await page.route('**/api/notifications?*', route => route.fulfill({ json: list([current], 1, 1, current.readAt ? 0 : 1) }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: current.readAt ? 0 : 1 }, generatedAt: item.createdAt } } }));
  await page.goto('/notifications/' + id); await expect(page.getByRole('heading', { name: item.title })).toBeVisible();
  expect(writes).toBe(0);
  await page.getByRole('button', { name: 'Mark as read' }).click();
  await expect(page.getByRole('button', { name: 'Mark as read' })).toHaveCount(0);
  await expect(page.getByText('15 Dec 2026, 11:00')).toBeVisible();
  await page.getByRole('button', { name: 'Reload notification' }).click();
  await expect(page.getByText('15 Dec 2026, 11:00')).toBeVisible(); expect(writes).toBe(1);
  await page.getByRole('link', { name: 'Back to inbox', exact: true }).click();
  await expect(page.locator('dl > div').filter({ has: page.getByText('Unread across your inbox', { exact: true }) }).locator('dd').first()).toHaveText('0');
  await page.locator('#app-sidebar').getByRole('link', { name: 'Dashboard', exact: true }).click();
  await expect(page.locator('dl > div').filter({ has: page.locator('dt').getByText('Unread notifications', { exact: true }) }).locator('dd').first()).toHaveText('0');
  expect(unexpected).toEqual([]);
});

test('failed mark-read can retry the same idempotent PATCH and hides data if ownership is lost', async ({ page }) => {
  await setup(page); let writes = 0;
  await page.route('**/api/notifications/' + id + '/read', route => { writes++; return route.fulfill({ status: writes === 1 ? 500 : 404, json: {} }); });
  await page.goto('/notifications/' + id); await page.getByRole('button', { name: 'Mark as read' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByRole('button', { name: 'Mark as read' }).click();
  await expect(page.getByRole('article')).toHaveCount(0); expect(writes).toBe(2);
});

for (const role of ['hospital_admin', 'doctor', 'receptionist', 'hospital_pharmacist', 'external_pharmacist', 'patient']) test(role + ' has its own inbox and correct compose permissions', async ({ page }) => {
  const unexpected = await setup(page, role);
  await page.goto('/notifications'); await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Send announcement', exact: true })).toHaveCount(role === 'hospital_admin' ? 1 : 0);
  if (role !== 'hospital_admin') {
    await page.goto('/notifications/new'); await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
  }
  expect(unexpected).toEqual([]);
});

test('admin validates plain text, selects paginated User accounts and sends only allowed fields', async ({ page }, testInfo) => {
  const unexpected = await setup(page, 'hospital_admin'); const queries = []; let body;
  await page.route('**/api/auth/users?*', route => { const params = new URL(route.request().url()).searchParams; queries.push(Object.fromEntries(params)); return route.fulfill({ json: { users: params.get('page') === '1' ? [account] : [{ ...account, _id: secondId, name: 'Fictional doctor', role: 'doctor' }], pagination: { totalPages: 2 } } }); });
  await page.route('**/api/notifications', route => { body = route.request().postDataJSON(); return route.fulfill({ status: 201, json: { notification: { ...item, title: body.title }, replayed: false } }); });
  await page.goto('/notifications/new'); await page.getByRole('button', { name: 'Send announcement', exact: true }).click();
  await expect(page.getByText('Choose a valid recipient login account.')).toBeVisible(); expect(body).toBeUndefined();
  await fill(page); await page.getByRole('button', { name: 'Next accounts' }).click();
  await expect(page.getByText('Account page 2 of 2')).toBeVisible();
  await expect(page.getByLabel('Recipient login account', { exact: true })).toHaveValue(accountId);
  await expect(page.getByRole('option', { name: /Fictional doctor/ })).toHaveCount(1);
  await page.getByLabel('Announcement title').fill('<b>invalid</b>');
  await page.getByRole('button', { name: 'Send announcement', exact: true }).click();
  await expect(page.getByText('Use a plain-text title with 2 to 100 characters.')).toBeVisible(); expect(body).toBeUndefined();
  await page.getByLabel('Announcement title').fill('  Fictional notice  ');
  await page.screenshot({ path: testInfo.outputPath('announcement-form-desktop.png'), fullPage: true });
  await send(page); await expect(page.locator('main').getByRole('status')).toHaveText('Announcement sent successfully.');
  expect(body).toEqual({ recipientId: accountId, title: 'Fictional notice', message: item.message, requestId: expect.stringMatching(/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/) });
  expect(queries).toEqual([{ page: '1', limit: '50' }, { page: '2', limit: '50' }]);
  await expect(page.locator('main a[href="/notifications/' + id + '"]')).toHaveCount(0); expect(unexpected).toEqual([]);
});

test('unknown send outcome retains exact UUID/body through account reload and retries without duplicates', async ({ page }) => {
  await setup(page, 'hospital_admin'); const bodies = [];
  await page.route('**/api/notifications', route => { bodies.push(route.request().postDataJSON()); return route.fulfill({ status: bodies.length === 1 ? 500 : 200, json: bodies.length === 1 ? {} : { notification: item, replayed: true } }); });
  await page.goto('/notifications/new'); await fill(page); await send(page);
  await expect(page.getByRole('alert')).toBeVisible(); await expect(page.getByLabel('Announcement title')).toBeDisabled();
  await expect(page.locator('main').getByRole('status')).toContainText(bodies[0].requestId);
  await page.getByRole('button', { name: 'Reload recipient accounts' }).click();
  await expect(page.getByRole('button', { name: 'Retry same announcement' })).toBeEnabled();
  await send(page, 'Retry same announcement');
  await expect(page.locator('main').getByRole('status')).toHaveText('Announcement already sent. No duplicate was created.');
  expect(bodies).toHaveLength(2); expect(bodies[1]).toEqual(bodies[0]);
  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(storage).not.toContain(bodies[0].requestId); expect(storage).not.toContain(item.message);
});

for (const status of [400, 403, 404, 409]) test('known send failure ' + status + ' blocks a new write until accounts reload', async ({ page }) => {
  await setup(page, 'hospital_admin'); let writes = 0;
  await page.route('**/api/notifications', route => { writes++; return route.fulfill({ status, json: {} }); });
  await page.goto('/notifications/new'); await fill(page); await send(page);
  await expect(page.getByRole('button', { name: 'Send announcement', exact: true })).toBeDisabled();
  await expect(page.getByLabel('Announcement title')).toHaveValue('  Fictional notice  '); expect(writes).toBe(1);
  await page.getByRole('button', { name: 'Reload recipient accounts' }).click();
  await expect(page.getByRole('button', { name: 'Send announcement', exact: true })).toBeEnabled(); expect(writes).toBe(1);
});

test('recipient-only detail handles unavailable records, safe text and scoped workflow portal links', async ({ page }) => {
  const unexpected = await setup(page);
  await page.route('**/api/notifications/' + secondId, route => route.fulfill({ status: 404, json: {} }));
  await page.goto('/notifications/' + secondId); await expect(page.getByRole('alert')).toBeVisible(); await expect(page.getByRole('article')).toHaveCount(0);
  await page.route('**/api/notifications/' + id, route => route.fulfill({ json: { notification: { ...item, type: 'workflow', message: '<img src=x onerror=alert(1)>' } } }));
  await page.goto('/notifications/' + id); await expect(page.getByText('<img src=x onerror=alert(1)>', { exact: true })).toBeVisible();
  await expect(page.locator('main img')).toHaveCount(0); await expect(page.getByRole('link', { name: 'Open patient portal' })).toHaveAttribute('href', '/portal');
  expect(unexpected).toEqual([]);
});

test('read failures remove stale inbox data and support retry; expired sessions return to login', async ({ page }) => {
  await setup(page); let status = 200;
  await page.route('**/api/notifications?*', route => route.fulfill({ status, json: status === 200 ? list() : {} }));
  await page.goto('/notifications'); await expect(page.getByRole('article')).toHaveCount(1);
  status = 500; await page.getByRole('button', { name: 'Refresh inbox' }).click();
  await expect(page.getByRole('alert')).toBeVisible(); await expect(page.getByRole('article')).toHaveCount(0);
  status = 200; await page.getByRole('button', { name: 'Refresh inbox' }).click(); await expect(page.getByRole('article')).toHaveCount(1);
  status = 401; await page.getByRole('button', { name: 'Refresh inbox' }).click(); await expect(page).toHaveURL(/\/login$/);
});

for (const language of ['ps', 'fa']) test(language + ' inbox and announcement fit mobile with LTR dark theme', async ({ page }, testInfo) => {
  await setup(page, 'hospital_admin', language); await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/notifications'); await expect(page.getByRole('heading', { name: translations[language].Notifications, exact: true })).toBeVisible();
  await expect(page.getByText(item.title, { exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('notifications-' + language + '-mobile.png'), fullPage: true });
  await page.getByRole('link', { name: translations[language]['Send announcement'], exact: true }).click();
  await expect(page.getByLabel(translations[language]['Recipient login account'], { exact: true })).toBeVisible();
  await page.getByRole('button', { name: translations[language]['Send announcement'], exact: true }).click();
  await expect(page.getByText(translations[language]['Use a plain-text title with 2 to 100 characters.'])).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('announcement-' + language + '-mobile.png'), fullPage: true });
});
