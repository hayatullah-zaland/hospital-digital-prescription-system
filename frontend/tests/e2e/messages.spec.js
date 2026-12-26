import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';
const admin = '507f1f77bcf86cd799439011';
const doctor = '507f1f77bcf86cd799439012';
const receptionist = '507f1f77bcf86cd799439013';
const id = '507f1f77bcf86cd799439021';
const laterId = '507f1f77bcf86cd799439022';
const avatar = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aTagAAAAASUVORK5CYII=';
const staff = { _id: doctor, name: 'Fictional Doctor', lastName: 'Example', role: 'doctor', avatar, isOnline: true };
const other = { _id: receptionist, name: 'Fictional Reception', role: 'receptionist', isOnline: false };
const item = { _id: id, sender: doctor, recipient: admin, subject: 'Staff meeting', body: 'Please attend the fictional meeting.', readAt: null, createdAt: '2026-12-18T06:00:00Z' };
async function setup(page, role = 'hospital_admin') {
  const state = { read: false, incoming: [], messages: [item], startup: [], unreadCount: 1, writes: [], heartbeats: 0, doctorOnline: true, contacts: [staff, other] };
  await page.addInitScript(() => localStorage.setItem('hospital-rx-token', 'fictional-message-token'));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: admin, role, name: 'Fictional Admin' } } }));
  await page.route('**/api/settings/hospital', route => route.fulfill({ json: { settings: {} } }));
  await page.route('**/api/messages**', route => {
    const request = route.request(), url = new URL(request.url());
    if (url.pathname.endsWith('/presence')) { state.heartbeats++; return route.fulfill({ json: {} }); }
    const doctorProfile = { ...staff, isOnline: state.doctorOnline };
    if (request.method() !== 'GET') state.writes.push({ path: url.pathname, body: request.postDataJSON() });
    if (url.pathname.endsWith('/updates')) {
      const incoming = url.searchParams.has('after') ? state.incoming.splice(0, 10) : state.read ? [] : state.startup;
      return route.fulfill({ json: { unreadCount: state.read ? 0 : state.unreadCount, cursor: incoming.at(-1)?._id || url.searchParams.get('after') || id, messages: incoming } });
    }
    if (url.pathname.endsWith('/recipients')) return route.fulfill({ json: { recipients: [staff, other] } });
    if (url.pathname.endsWith('/contacts')) {
      let contacts = state.contacts.map(person => person._id === doctor ? doctorProfile : person);
      const query = url.searchParams.get('search')?.toLowerCase();
      const role = url.searchParams.get('role');
      if (query) contacts = contacts.filter(person => (person.name + ' ' + (person.lastName || '')).toLowerCase().includes(query));
      if (role) contacts = contacts.filter(person => person.role === role);
      const currentPage = Number(url.searchParams.get('page') || 1);
      return route.fulfill({ json: { contacts: contacts.slice((currentPage - 1) * 20, currentPage * 20), pagination: { page: currentPage, total: contacts.length, totalPages: Math.ceil(contacts.length / 20) } } });
    }
    if (url.pathname === '/api/messages/' + id) return route.fulfill({ json: { message: { ...item, sender: staff, recipient: { _id: admin } } } });
    if (url.pathname.endsWith('/read')) { state.read = true; return route.fulfill({ json: {} }); }
    if (url.pathname === '/api/messages/conversations') return route.fulfill({ json: { conversations: [{ _id: doctor, person: doctorProfile, latest: item, unreadCount: state.read ? 0 : 1 }, { _id: receptionist, person: other, latest: { ...item, body: 'Reception-only message' }, unreadCount: 0 }], pagination: { page: 1, total: 2, totalPages: 1 } } });
    if (url.pathname === '/api/messages/conversations/' + doctor) return route.fulfill({ json: { person: doctorProfile, messages: state.messages.map(message => ({ ...message, readAt: state.read ? '2026-12-18T07:00:00Z' : null })), hasMore: false } });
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

test('inline replies validate and preserve UUID after uncertain send without notifying the sender', async ({ page }) => {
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
  await expect(page.getByRole('article', { name: 'Sent message', exact: true })).toContainText('Fictional reply');
  await expect(page.locator('.message-toast')).toHaveCount(0);
  expect(bodies).toHaveLength(2); expect(bodies[0]).toEqual(bodies[1]);
  expect(bodies[0].recipientId).toBe(doctor); expect(bodies[0].requestId).toMatch(/^[a-f\d-]{36}$/);
});

test('recipient toast includes avatar and role, disappears after ten seconds and leaves history', async ({ page }) => {
  const now = new Date('2026-12-22T10:00:00Z');
  await page.clock.install({ time: now }); await page.clock.pauseAt(now);
  const state = await setup(page);
  await page.goto('/messages');
  await expect(page.locator('header a[href="/messages"]')).toHaveAccessibleName('Open messages · 1 unread');
  await expect(page.locator('.message-toast')).toHaveCount(0);
  const fresh = { ...item, _id: laterId, body: 'New fictional incoming message' };
  state.incoming.push({ ...fresh, sender: staff, recipient: { _id: admin } }); state.messages.push(fresh);
  await page.clock.fastForward(5000);
  const toast = page.locator('.message-toast');
  await expect(toast).toContainText('Fictional Doctor Example'); await expect(toast).toContainText('Doctor');
  await expect(toast.locator('img')).toHaveAttribute('src', avatar);
  await expect(toast.locator('time')).toHaveAttribute('datetime', item.createdAt);
  await expect(toast.locator('time')).toContainText('18 Dec 2026');
  await expect(toast.locator('time')).toContainText('10:30');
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
  await expect(page.locator('.message-toast')).toHaveCount(0);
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
      await expect(page.getByRole('region', { name: translations[language]?.Conversation || 'Conversation', exact: true }).getByText(translations[language]?.Online || 'Online', { exact: true })).toBeVisible();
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

test('people directory shows everyone by default and searches names and roles before one-click chat', async ({ page }) => {
  const state = await setup(page); state.messages = [];
  await page.goto('/messages');
  await page.getByRole('link', { name: 'New message', exact: true }).click();
  const people = page.getByRole('complementary', { name: 'Conversations', exact: true });
  await expect(people.getByRole('link').filter({ hasText: staff.name })).toBeVisible();
  await expect(people.getByRole('link').filter({ hasText: other.name })).toBeVisible();
  await expect(people.getByRole('link').filter({ hasText: staff.name }).locator('img')).toHaveAttribute('src', avatar);
  await page.getByLabel('Search people', { exact: true }).fill('Doctor Example');
  await expect(people.getByRole('link').filter({ hasText: other.name })).toHaveCount(0);
  await expect(people.getByRole('link').filter({ hasText: staff.name })).toBeVisible();
  await page.getByLabel('Filter staff by role').selectOption('receptionist');
  await expect(page.getByText('No staff match these filters.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await expect(people.getByRole('link').filter({ hasText: staff.name })).toBeVisible();
  await people.getByRole('link').filter({ hasText: staff.name }).click();
  await expect(page).toHaveURL(new RegExp('person=' + doctor));
  await expect(page.getByText('Start the conversation with a message.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Message text', { exact: true })).toBeEnabled();
  expect(state.writes.filter(write => write.path === '/api/messages')).toHaveLength(0);
});

test('people pagination reaches later staff and filters reset to the first page', async ({ page }) => {
  const state = await setup(page);
  state.contacts = [];
  for (let index = 1; index <= 25; index++) state.contacts.push({ _id: index.toString(16).padStart(24, '0'), name: 'Fictional colleague ' + index, role: index === 25 ? 'doctor' : 'receptionist' });
  await page.goto('/messages?view=people');
  await expect(page.getByRole('link').filter({ hasText: 'Fictional colleague 25' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByRole('link').filter({ hasText: 'Fictional colleague 25' })).toBeVisible();
  const filtered = page.waitForRequest(request => request.url().includes('/contacts?') && request.url().includes('role=doctor') && request.url().includes('page=1'));
  await page.getByLabel('Filter staff by role').selectOption('doctor'); await filtered;
  await expect(page.getByText('1 staff accounts', { exact: true })).toBeVisible();
});

test('unread chat filter is applied on the server', async ({ page }) => {
  await setup(page);
  await page.route('**/api/messages/conversations?*', route => {
    const unread = new URL(route.request().url()).searchParams.get('unread') === 'true';
    return route.fulfill({ json: { conversations: unread ? [] : [{ _id: doctor, person: staff, latest: item, unreadCount: 0 }], pagination: { page: 1, total: unread ? 0 : 1, totalPages: unread ? 0 : 1 } } });
  });
  await page.goto('/messages');
  await expect(page.getByRole('link').filter({ hasText: staff.name })).toBeVisible();
  await page.getByLabel('Unread only', { exact: true }).check();
  await expect(page.getByRole('link').filter({ hasText: staff.name })).toHaveCount(0);
  await expect(page.getByText('No conversations match these filters.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await expect(page.getByLabel('Unread only', { exact: true })).not.toBeChecked();
  await expect(page.getByRole('link').filter({ hasText: staff.name })).toBeVisible();
});

test('drafts stay separate between people and Enter sends while Shift+Enter adds a line', async ({ page }) => {
  await setup(page); const bodies = [];
  await page.route('**/api/messages', route => {
    const body = route.request().postDataJSON(); bodies.push(body);
    return route.fulfill({ status: 201, json: { message: { ...item, _id: laterId, sender: { _id: admin }, recipient: staff, body: body.body, subject: body.subject } } });
  });
  await page.goto('/messages?person=' + doctor);
  const input = page.getByLabel('Message text', { exact: true });
  await expect(input).toBeEnabled(); await input.fill('Draft for doctor');
  await page.getByRole('link').filter({ hasText: other.name }).click();
  await expect(input).toBeEnabled(); await expect(input).toHaveValue(''); await input.fill('Draft for reception');
  await page.getByRole('link').filter({ hasText: staff.name }).click();
  await expect(input).toBeEnabled(); await expect(input).toHaveValue('Draft for doctor');
  await input.press('End'); await input.press('Shift+Enter');
  await expect(input).toHaveValue('Draft for doctor\n'); expect(bodies).toHaveLength(0);
  await input.dispatchEvent('keydown', { key: 'Enter', code: 'Enter', isComposing: true });
  expect(bodies).toHaveLength(0);
  await input.fill('👍'); await input.press('Enter');
  await expect(input).toHaveValue('');
  await expect(page.locator('.message-toast')).toHaveCount(0);
  expect(bodies).toHaveLength(1); expect(bodies[0].body).toBe('👍');
  await expect(input).toHaveValue('');
  await page.getByRole('link').filter({ hasText: other.name }).click(); await expect(input).toHaveValue('Draft for reception');
  await page.getByRole('link').filter({ hasText: staff.name }).click(); await expect(input).toHaveValue('');
  await input.fill('Discard this draft on refresh'); await page.reload(); await expect(input).toHaveValue('');
});

test('uncertain send keeps the same request after switching conversations', async ({ page }) => {
  await setup(page); const bodies = [];
  await page.route('**/api/messages', route => {
    bodies.push(route.request().postDataJSON());
    if (bodies.length === 1) return route.fulfill({ status: 500, json: {} });
    return route.fulfill({ json: { message: { ...item, _id: laterId, sender: { _id: admin }, recipient: staff, subject: 'Staff conversation', body: bodies[0].body } } });
  });
  await page.goto('/messages?person=' + doctor);
  const input = page.getByLabel('Message text', { exact: true });
  await expect(input).toBeEnabled(); await input.fill('Fictional retry');
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Retry same message' })).toBeVisible();
  await page.getByRole('link').filter({ hasText: other.name }).click();
  await page.getByRole('link').filter({ hasText: staff.name }).click();
  await expect(input).toHaveValue('Fictional retry'); await expect(input).toBeDisabled();
  await page.getByRole('button', { name: 'Retry same message' }).click();
  await expect(input).toHaveValue('');
  await expect(page.locator('.message-toast')).toHaveCount(0);
  expect(bodies).toHaveLength(2); expect(bodies[0]).toEqual(bodies[1]);
});

test('date separators use Kabul days and jump to latest keeps old reading in place', async ({ page }) => {
  const state = await setup(page);
  const now = new Date('2026-12-22T10:00:00Z');
  await page.clock.install({ time: now });
  state.messages = [];
  for (let index = 0; index < 40; index++) state.messages.push({ ...item, _id: (100 + index).toString(16).padStart(24, '0'), body: 'Fictional history line ' + index, createdAt: index < 20 ? '2026-12-20T20:00:00Z' : now.toISOString() });
  await page.goto('/messages?person=' + doctor);
  const history = page.getByLabel('Message history', { exact: true });
  await expect(history.getByText('Today', { exact: true })).toHaveCount(1);
  await expect(history.getByText('Yesterday', { exact: true })).toHaveCount(1);
  await history.evaluate(element => { element.scrollTop = 0; element.dispatchEvent(new Event('scroll')); });
  const jump = page.getByRole('button', { name: 'Jump to latest', exact: true });
  await expect(jump).toBeVisible();
  await page.clock.fastForward(5000);
  await expect.poll(() => history.evaluate(element => element.scrollTop)).toBe(0);
  await jump.click(); await page.clock.runFor(50);
  await expect.poll(() => history.evaluate(element => element.scrollHeight - element.scrollTop - element.clientHeight)).toBeLessThan(5);
});

test('people view stays usable on mobile in all three languages and both themes', async ({ page }, info) => {
  await setup(page); await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/messages?view=people');
  await expect(page.getByRole('link').filter({ hasText: staff.name })).toBeVisible();
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.getByRole('heading', { name: 'Messages', exact: true })).toHaveCSS('color', 'rgb(241, 245, 249)');
  await page.screenshot({ path: info.outputPath('message-people-dark.png'), fullPage: true });
  await page.setViewportSize({ width: 320, height: 900 });
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  for (const language of ['ps', 'fa', 'en']) {
    await page.locator('#ui-language').selectOption(language);
    await expect(page.getByRole('button', { name: translations[language]?.People || 'People', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.screenshot({ path: info.outputPath('message-people-mobile.png'), fullPage: true });
  await page.getByRole('link').filter({ hasText: staff.name }).click();
  await expect(page.getByLabel('Message text', { exact: true })).toBeVisible();
});

test('recipient sees unread message on reopening and read messages no longer produce a toast', async ({ page }) => {
  await page.clock.install(); const state = await setup(page);
  state.startup = [{ ...item, sender: staff, recipient: { _id: admin } }];
  await page.goto('/messages?view=people');
  const toast = page.locator('.message-toast');
  await expect(toast).toContainText('Fictional Doctor Example');
  await expect(toast).toContainText(item.body);
  await expect(toast).toContainText('Doctor');
  await expect(toast.locator('img')).toHaveAttribute('src', avatar);
  await expect(toast.getByRole('link', { name: 'Open conversation' })).toHaveAttribute('href', '/messages?person=' + doctor);
  expect(state.writes).toHaveLength(0);
  await page.clock.fastForward(10000); await expect(toast).toHaveCount(0);
  await page.clock.fastForward(10000); await expect(toast).toHaveCount(0);
  await page.reload(); await expect(toast).toContainText(item.body);
  await toast.getByRole('link', { name: 'Open conversation' }).click();
  await expect(page.getByRole('region', { name: 'Conversation', exact: true })).toContainText(item.body);
  await expect.poll(() => state.read).toBe(true);
  await page.reload();
  await expect(page.locator('header a[href="/messages"]')).toHaveAccessibleName('Open messages · 0 unread');
  await expect(toast).toHaveCount(0);
});

test('returning recipient gets one summary for multiple unread messages without marking any read', async ({ page }, info) => {
  const state = await setup(page);
  state.startup = [{ ...item, sender: staff, recipient: { _id: admin } }]; state.unreadCount = 3;
  await page.goto('/messages?view=people');
  const toast = page.locator('.message-toast');
  await expect(toast).toHaveCount(1); await expect(toast).toContainText('3 unread messages');
  await expect(toast).toContainText('Fictional Doctor Example');
  await expect(toast.getByRole('link', { name: 'Open messages', exact: true })).toHaveAttribute('href', '/messages');
  await expect(page.getByLabel('Search people', { exact: true })).toBeVisible();
  await expect(toast).toHaveCSS('opacity', '1');
  await page.screenshot({ path: info.outputPath('recipient-opening-toast.png'), fullPage: true });
  await toast.getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(toast).toHaveCount(0);
  expect(state.writes).toHaveLength(0);
});

test('compact message toast stays at the top center in every language on desktop and mobile', async ({ page }, info) => {
  const state = await setup(page);
  state.startup = [{ ...item, sender: staff, recipient: { _id: admin } }]; state.unreadCount = 3;
  await page.goto('/messages?view=people');
  const toast = page.locator('.message-toast');
  await expect(toast).toHaveCSS('opacity', '1');
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const language of ['ps', 'fa', 'en']) {
      await page.locator('#ui-language').selectOption(language);
      const box = await toast.boundingBox();
      expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(2);
      expect(box.y).toBeGreaterThanOrEqual(8); expect(box.y).toBeLessThan(25);
      expect(box.height).toBeLessThan(130);
      expect(box.x).toBeGreaterThanOrEqual(8); expect(box.x + box.width).toBeLessThanOrEqual(width - 8);
    }
    await page.screenshot({ path: info.outputPath('compact-toast-' + width + '.png'), fullPage: true });
  }
});


test('incoming toasts remain silent after user interaction and ignore the former sound setting', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('hospital-rx-message-sound', 'true');
    window.messageAudioStarts = 0;
    class UnexpectedAudioContext { constructor() { window.messageAudioStarts++; } }
    window.AudioContext = UnexpectedAudioContext;
    window.webkitAudioContext = UnexpectedAudioContext;
  });
  await page.clock.install(); const state = await setup(page);
  await page.goto('/messages?view=people'); await page.getByLabel('Search people', { exact: true }).click();
  state.incoming.push({ ...item, _id: laterId, sender: staff, recipient: { _id: admin } });
  await page.clock.fastForward(5000);
  const toast = page.locator('.message-toast');
  await expect(toast).toContainText(staff.name);
  await expect(toast.getByRole('button')).toHaveCount(1);
  await expect(toast.getByRole('button', { name: 'Dismiss notification', exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.messageAudioStarts)).toBe(0);
  await page.clock.fastForward(10000); await expect(toast).toHaveCount(0);
});


test('live presence appears in people, chats and conversation headers and recovers after disconnect', async ({ page }) => {
  await page.clock.install();
  const state = await setup(page);
  await page.goto('/messages?view=people');
  const doctorLink = page.getByRole('link').filter({ hasText: 'Fictional Doctor Example' });
  const receptionLink = page.getByRole('link').filter({ hasText: 'Fictional Reception' });
  await expect(doctorLink.getByText('Online', { exact: true })).toBeVisible();
  await expect(receptionLink.getByText('Offline', { exact: true })).toBeVisible();
  await expect.poll(() => state.heartbeats).toBeGreaterThan(0);
  state.doctorOnline = false;
  await page.clock.fastForward(15000);
  await expect(doctorLink.getByText('Offline', { exact: true })).toBeVisible();
  await doctorLink.click();
  const chat = page.getByRole('region', { name: 'Conversation', exact: true });
  await expect(chat.getByText('Offline', { exact: true })).toBeVisible();
  state.doctorOnline = true;
  await page.clock.fastForward(15000);
  await expect(chat.getByText('Online', { exact: true })).toBeVisible();
  await expect(doctorLink.getByText('Online', { exact: true })).toBeVisible();
  await page.context().setOffline(true);
  await expect(chat.getByText('Status unavailable', { exact: true })).toBeVisible();
  await expect(doctorLink.getByText('Status unavailable', { exact: true })).toBeVisible();
  await page.context().setOffline(false);
  await expect(chat.getByText('Online', { exact: true })).toBeVisible();
  state.doctorOnline = false;
  await page.clock.fastForward(15000);
  await expect(chat.getByText('Offline', { exact: true })).toBeVisible();
  await expect(doctorLink.getByText('Offline', { exact: true })).toBeVisible();
});

test('failed and stale presence never shows a green online indicator', async ({ page }) => {
  await page.clock.install(); await setup(page);
  await page.goto('/messages?person=' + doctor);
  const chat = page.getByRole('region', { name: 'Conversation', exact: true });
  await expect(chat.getByText('Online', { exact: true })).toBeVisible();
  await page.route('**/api/messages/conversations/' + doctor, route => route.fulfill({ status: 500, json: {} }));
  await page.clock.fastForward(5000);
  await expect(chat.getByText('Status unavailable', { exact: true })).toBeVisible();
  await expect(chat.getByText('Online', { exact: true })).toHaveCount(0);
  await page.route('**/api/messages/conversations*', () => {});
  await page.clock.fastForward(50000);
  const doctorLink = page.getByRole('link').filter({ hasText: 'Fictional Doctor Example' });
  await expect(doctorLink.getByText('Status unavailable', { exact: true })).toBeVisible();
});

test('presence heartbeats stop on logout and do not run for patient accounts', async ({ page }) => {
  await page.clock.install();
  let state = await setup(page, 'patient'); await page.goto('/messages');
  await expect(page.locator('header a[href="/messages"]')).toHaveCount(0);
  await page.clock.fastForward(30000); expect(state.heartbeats).toBe(0);
  state = await setup(page); await page.goto('/messages');
  await expect.poll(() => state.heartbeats).toBeGreaterThan(0);
  const first = state.heartbeats;
  await page.clock.fastForward(30000);
  await expect.poll(() => state.heartbeats).toBeGreaterThan(first);
  await page.route('**/api/auth/logout', route => route.fulfill({ json: {} }));
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  const stopped = state.heartbeats;
  await page.clock.fastForward(60000); expect(state.heartbeats).toBe(stopped);
});


test.describe('message sending dates', () => {
  test.use({ timezoneId: 'America/New_York' });
  test('server send dates remain visible in Kabul time after sending, reload and language changes', async ({ page }, info) => {
    const state = await setup(page);
    const sentAt = '2026-12-22T20:15:00Z';
    const receivedAt = '2026-12-22T19:00:00Z';
    state.messages = [{ ...item, createdAt: receivedAt }];
    await page.route('**/api/messages', async route => {
      const payload = route.request().postDataJSON();
      const saved = { ...item, _id: laterId, sender: admin, recipient: doctor, body: payload.body, subject: payload.subject, createdAt: sentAt };
      state.messages.push(saved);
      await route.fulfill({ status: 201, json: { message: saved } });
    });
    await page.goto('/messages?person=' + doctor);
    await page.getByLabel('Message text', { exact: true }).fill('Fictional timestamp check');
    await page.getByRole('button', { name: 'Send message', exact: true }).click();
    const outgoing = page.getByRole('article', { name: 'Sent message', exact: true }).locator('time');
    const incoming = page.getByRole('article', { name: 'Received message', exact: true }).locator('time');
    await expect(outgoing).toHaveAttribute('datetime', sentAt);
    await expect(outgoing).toContainText('23 Dec 2026');
    await expect(outgoing).toContainText('00:45');
    await expect(incoming).toContainText('22 Dec 2026');
    await expect(incoming).toContainText('23:30');
    await expect(outgoing).toHaveAttribute('title', 'Sent at (Kabul time): 23 Dec 2026, 00:45');
    await page.reload();
    await expect(outgoing).toContainText('23 Dec 2026');
    for (const language of ['ps', 'fa', 'en']) {
      await page.locator('#ui-language').selectOption(language);
      const label = translations[language]?.['Sent message'] || 'Sent message';
      const timestamp = page.getByRole('article', { name: label, exact: true }).locator('time');
      await expect(timestamp).toBeVisible();
      await expect(timestamp).toHaveAttribute('datetime', sentAt);
      await expect(timestamp).toHaveAttribute('title', new RegExp((translations[language]?.['Sent at (Kabul time)'] || 'Sent at (Kabul time)').replace(/[()]/g, '\\$&')));
      await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    }
    await page.screenshot({ path: info.outputPath('message-send-dates.png'), fullPage: true });
  });
});
