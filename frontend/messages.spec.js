import { test, expect } from './browserTest.js';
import { translations } from './translations.js';
const admin = '507f1f77bcf86cd799439011';
const doctor = '507f1f77bcf86cd799439012';
const receptionist = '507f1f77bcf86cd799439013';
const id = '507f1f77bcf86cd799439021';
const laterId = '507f1f77bcf86cd799439022';
const avatar = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aTagAAAAASUVORK5CYII=';
const staff = { _id: doctor, name: 'Fictional Doctor', lastName: 'Example', role: 'doctor', avatar };
const other = { _id: receptionist, name: 'Fictional Reception', role: 'receptionist' };
const item = { _id: id, sender: doctor, recipient: admin, subject: 'Staff meeting', body: 'Please attend the fictional meeting.', readAt: null, createdAt: '2026-12-18T06:00:00Z' };
async function setup(page, role = 'hospital_admin') {
  const state = { read: false, incoming: [], messages: [item], writes: [] };
  await page.addInitScript(() => localStorage.setItem('hospital-rx-token', 'fictional-message-token'));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: admin, role, name: 'Fictional Admin' } } }));
  await page.route('**/api/settings/hospital', route => route.fulfill({ json: { settings: {} } }));
  await page.route('**/api/messages**', route => {
    const request = route.request(), url = new URL(request.url());
    if (request.method() !== 'GET') state.writes.push({ path: url.pathname, body: request.postDataJSON() });
    if (url.pathname.endsWith('/updates')) {
      const incoming = url.searchParams.has('after') ? state.incoming.splice(0, 10) : [];
      return route.fulfill({ json: { unreadCount: state.read ? 0 : 1, cursor: incoming.at(-1)?._id || url.searchParams.get('after') || id, messages: incoming } });
    }
    if (url.pathname.endsWith('/recipients')) return route.fulfill({ json: { recipients: [staff, other] } });
    if (url.pathname === '/api/messages/' + id) return route.fulfill({ json: { message: { ...item, sender: staff, recipient: { _id: admin } } } });
    if (url.pathname.endsWith('/read')) { state.read = true; return route.fulfill({ json: {} }); }
    if (url.pathname === '/api/messages/conversations') return route.fulfill({ json: { conversations: [{ _id: doctor, person: staff, latest: item, unreadCount: state.read ? 0 : 1 }, { _id: receptionist, person: other, latest: { ...item, body: 'Reception-only message' }, unreadCount: 0 }], pagination: { page: 1, total: 2, totalPages: 1 } } });
    if (url.pathname === '/api/messages/conversations/' + doctor) return route.fulfill({ json: { person: staff, messages: state.messages.map(message => ({ ...message, readAt: state.read ? '2026-12-18T07:00:00Z' : null })), hasMore: false } });
    if (url.pathname === '/api/messages/conversations/' + receptionist) return route.fulfill({ json: { person: other, messages: [{ ...item, sender: receptionist, body: 'Reception-only message' }], hasMore: false } });
    return route.fulfill({ status: 404, json: {} });
  });
  return state;
}

test('each person opens only their own history and marks received messages read', async ({ page }) => {
  const state = await setup(page); await page.goto('/messages');
  await expect(page.getByRole('heading', { name: 'Messages', exact: true })).toBeVisible();
  expect(state.writes).toHaveLength(0);
  await page.getByRole('link').filter({ hasText: 'Fictional Doctor Example' }).click();
  const chat = page.getByRole('region', { name: 'Conversation', exact: true });
  await expect(chat.getByText(item.body, { exact: true })).toBeVisible();
  await expect(chat.getByText('Reception-only message')).toHaveCount(0);
  await expect.poll(() => state.writes.some(write => write.path.endsWith('/' + doctor + '/read'))).toBe(true);
  await page.getByRole('link').filter({ hasText: 'Fictional Reception' }).click();
  await expect(chat.getByText('Reception-only message')).toBeVisible();
  await expect(chat.getByText(item.body, { exact: true })).toHaveCount(0);
  await page.getByRole('textbox', { name: 'Search conversations' }).fill('Example');
  const searched = page.waitForRequest(r => r.url().includes('/conversations?') && r.url().includes('search=Example'));
  await page.getByRole('button', { name: 'Search', exact: true }).click(); await searched;
});

test('inline replies validate, preserve UUID after uncertain send and show success toast', async ({ page }) => {
  await setup(page); const bodies = [];
  await page.route('**/api/messages', route => {
    bodies.push(route.request().postDataJSON());
    if (bodies.length === 1) return route.fulfill({ status: 500, json: {} });
    return route.fulfill({ status: 201, json: { message: { ...item, _id: laterId, sender: { _id: admin }, recipient: staff, subject: 'Staff conversation', body: bodies[0].body } } });
  });
  await page.goto('/messages?person=' + doctor);
  const send = page.getByRole('button', { name: 'Send message', exact: true });
  await expect(send).toBeEnabled(); await send.click();
  await expect(page.locator('main').getByRole('alert')).toBeVisible();
  await page.getByLabel('Message text', { exact: true }).fill('Fictional reply\nSecond line');
  await send.click(); await expect(page.getByRole('button', { name: 'Retry same message' })).toBeVisible();
  await expect(page.getByLabel('Message text', { exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Retry same message' }).click();
  await expect(page.getByText('Message sent successfully.', { exact: true })).toBeVisible();
  await expect(page.getByRole('article', { name: 'Sent message', exact: true })).toContainText('Fictional reply');
  expect(bodies).toHaveLength(2); expect(bodies[0]).toEqual(bodies[1]);
  expect(bodies[0].recipientId).toBe(doctor); expect(bodies[0].requestId).toMatch(/^[a-f\d-]{36}$/);
});

test('recipient toast includes avatar and role, disappears after ten seconds and leaves history', async ({ page }) => {
  await page.clock.install(); const state = await setup(page);
  await page.goto('/messages');
  await expect(page.locator('header a[href="/messages"]')).toHaveAccessibleName('Open messages · 1 unread');
  await expect(page.locator('.message-toast')).toHaveCount(0);
  const fresh = { ...item, _id: laterId, body: 'New fictional incoming message' };
  state.incoming.push({ ...fresh, sender: staff, recipient: { _id: admin } }); state.messages.push(fresh);
  await page.clock.fastForward(5000);
  const toast = page.locator('.message-toast');
  await expect(toast).toContainText('Fictional Doctor Example'); await expect(toast).toContainText('Doctor');
  await expect(toast.locator('img')).toHaveAttribute('src', avatar);
  expect(state.writes).toHaveLength(0);
  await page.clock.fastForward(9900); await expect(toast).toBeVisible();
  await page.clock.fastForward(100); await expect(toast).toHaveCount(0);
  await page.getByRole('link').filter({ hasText: 'Fictional Doctor Example' }).click();
  await expect(page.getByRole('region', { name: 'Conversation', exact: true }).getByText(fresh.body)).toBeVisible();
});

test('notification opens the correct conversation and does not repeat after another poll', async ({ page }) => {
  await page.clock.install(); const state = await setup(page); await page.goto('/messages');
  await expect(page.locator('header a[href="/messages"]')).toHaveAccessibleName(/1 unread/);
  state.incoming.push({ ...item, _id: laterId, sender: staff, recipient: { _id: admin } });
  await page.clock.fastForward(5000);
  await page.getByRole('link', { name: 'Open conversation', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('person=' + doctor));
  await page.clock.fastForward(10000); await expect(page.locator('.message-toast')).toHaveCount(0);
});

test('new message form opens the person conversation and old message links still work', async ({ page }) => {
  await setup(page);
  await page.route('**/api/messages', route => route.fulfill({ status: 201, json: { message: { ...item, sender: { _id: admin }, recipient: staff } } }));
  await page.goto('/messages/new');
  await page.getByLabel('Recipient', { exact: true }).selectOption(doctor);
  await page.getByLabel('Subject', { exact: true }).fill('Fictional subject');
  await page.getByLabel('Message text', { exact: true }).fill('Fictional new message');
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('person=' + doctor));
  await page.goto('/messages/' + id); await expect(page).toHaveURL(new RegExp('person=' + doctor));
});

test('new message lists all recipients without typing a search', async ({ page }) => {
  await setup(page);
  const recipients = [];
  for (let index = 1; index <= 35; index++) recipients.push({ _id: index.toString(16).padStart(24, '0'), name: 'Fictional staff ' + index, role: 'doctor' });
  await page.route('**/api/messages/recipients*', route => {
    expect(new URL(route.request().url()).search).toBe('');
    return route.fulfill({ json: { recipients } });
  });
  await page.goto('/messages/new');
  const select = page.getByLabel('Recipient', { exact: true });
  await expect(select.locator('option')).toHaveCount(36);
  await expect(page.getByLabel('Find staff by name', { exact: true })).toHaveCount(0);
  await select.selectOption(recipients[34]._id);
  await expect(select).toHaveValue(recipients[34]._id);
});

test('recipient loading failure can be retried and an empty directory is explained', async ({ page }) => {
  await setup(page); let attempts = 0;
  await page.route('**/api/messages/recipients*', route => {
    attempts++;
    return route.fulfill(attempts === 1 ? { status: 500, json: {} } : { json: { recipients: [] } });
  });
  await page.goto('/messages/new');
  await expect(page.getByRole('button', { name: 'Send message', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText('No eligible staff accounts are available.', { exact: true })).toBeVisible();
  expect(attempts).toBe(2);
});

test('earlier history is loaded without replacing the recent messages', async ({ page }) => {
  await setup(page);
  await page.route('**/api/messages/conversations/' + doctor + '*', route => {
    const before = new URL(route.request().url()).searchParams.get('before');
    return route.fulfill({ json: { person: staff, messages: [before ? { ...item, _id: '507f1f77bcf86cd799439020', body: 'Earlier fictional message' } : item], hasMore: !before } });
  });
  await page.goto('/messages?person=' + doctor);
  await page.getByRole('button', { name: 'Load earlier messages' }).click();
  const history = page.getByLabel('Message history', { exact: true });
  await expect(history).toContainText('Earlier fictional message'); await expect(history).toContainText(item.body);
  await expect(page.getByRole('button', { name: 'Load earlier messages' })).toHaveCount(0);
});

test('responsive chat preserves placement in three languages and both themes', async ({ page }, info) => {
  await setup(page); await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/messages?person=' + doctor);
  await expect(page.getByRole('heading', { name: 'Fictional Doctor Example', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.getByRole('heading', { name: 'Messages', exact: true })).toHaveCSS('color', 'rgb(241, 245, 249)');
  await expect(page.getByRole('link').filter({ hasText: 'Fictional Doctor Example' }).locator('bdi')).toHaveCSS('color', 'rgb(241, 245, 249)');
  await page.screenshot({ path: info.outputPath('messages-dark.png'), fullPage: true });
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 });
    if (width === 320 && await page.getByRole('button', { name: 'Toggle navigation' }).getAttribute('aria-expanded') === 'true') await page.getByRole('button', { name: 'Toggle navigation' }).click();
    const initial = await page.locator('header a[href="/messages"]').boundingBox();
    for (const language of ['ps', 'fa', 'en']) {
      await page.locator('#ui-language').selectOption(language);
      await expect(page.getByRole('heading', { name: translations[language]?.Messages || 'Messages', exact: true })).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
      expect((await page.locator('header a[href="/messages"]').boundingBox()).x).toBe(initial.x);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await expect(page.getByLabel('Message text', { exact: true })).toBeVisible();
  }
  await page.screenshot({ path: info.outputPath('messages-mobile.png'), fullPage: true });
  await page.getByRole('link', { name: 'Back to messages' }).click();
  await expect(page.getByRole('textbox', { name: 'Search conversations' })).toBeVisible();
});

test('unauthorized roles have no messaging access; polling stops on logout', async ({ page }) => {
  for (const role of ['patient', 'external_pharmacist']) {
    await setup(page, role); await page.goto('/messages');
    await expect(page.locator('header a[href="/messages"]')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Messages', exact: true })).toHaveCount(0);
  }
  await page.clock.install(); await setup(page); let calls = 0, fail = false;
  await page.route('**/api/messages/updates*', route => { calls++; return route.fulfill(fail ? { status: 500, json: {} } : { json: { messages: [], cursor: id, unreadCount: 105 } }); });
  await page.route('**/api/auth/logout', route => route.fulfill({ json: {} }));
  await page.goto('/messages');
  const indicator = page.locator('header a[href="/messages"]');
  await expect(indicator).toHaveAccessibleName('Open messages · 105 unread'); await expect(indicator).toContainText('99+');
  fail = true; await page.clock.fastForward(5000); await expect(indicator).toHaveAccessibleName('Open messages');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click(); await expect(page).toHaveURL(/\/login$/);
  const stopped = calls; await page.clock.fastForward(15000); expect(calls).toBe(stopped);
});
