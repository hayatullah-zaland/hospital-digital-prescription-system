import { test, expect } from './browserTest.js';

const minute = 60000;
const user = { id: 'idle-test-user', name: 'Fictional Member', email: 'idle@example.test', role: 'doctor' };

async function routes(page, state, installClock = true) {
  if (installClock) await page.clock.install({ time: new Date('2026-12-22T06:00:00Z') });
  function details() {
    return { id: 'fictional-idle-session', lastActivityAt: new Date(state.last).toISOString(), expiresAt: new Date(state.last + 30 * minute).toISOString() };
  }
  await page.route('**/api/chatbot/status', route => route.fulfill({ json: { enabled: false } }));
  await page.route('**/api/messages?*', route => route.fulfill({ json: { unreadCount: 0 } }));
  await page.route('**/api/notifications?*', route => route.fulfill({ json: { unreadCount: 0 } }));
  await page.route('**/api/auth/signin', async route => {
    state.last = await page.evaluate(() => Date.now());
    return route.fulfill({ json: { token: 'idle-token-0', user, session: details() } });
  });
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user, session: details() } }));
  await page.route('**/api/auth/me/profile', route => route.fulfill({ json: { user } }));
  await page.route('**/api/auth/activity', async route => {
    state.renewals++;
    expect(route.request().headers().authorization).toMatch(/^Bearer idle-token-/);
    if (state.fail) return route.fulfill({ status: 503, json: {} });
    state.last = await page.evaluate(() => Date.now()) - route.request().postDataJSON().idleForMs;
    return route.fulfill({ json: { token: 'idle-token-' + state.renewals, session: details() } });
  });
  await page.route('**/api/auth/logout', route => { state.logouts++; return route.fulfill({ json: {} }); });
  await page.route('**/api/dashboard/summary*', route => {
    state.lastHeader = route.request().headers().authorization;
    return route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-22T06:00:00Z' } } });
  });
}

async function login(page, state) {
  await routes(page, state);
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByLabel('Account role').selectOption('doctor');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
}

test('idle workspaces warn and expire after thirty minutes despite background polling', async ({ page }) => {
  const state = { renewals: 0, logouts: 0 };
  await login(page, state);
  await page.clock.fastForward(28 * minute + 1000);
  await expect(page.getByRole('complementary', { name: 'Session reminder' })).toBeVisible();
  expect(state.renewals).toBe(0);
  await page.clock.fastForward(2 * minute);
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('You were signed out after 30 minutes of inactivity. Sign in to continue.')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBeNull();
  expect(state.renewals).toBe(0);
});

test('real typing keeps a draft and renews tokens beyond the previous one-hour limit', async ({ page }) => {
  const state = { renewals: 0, logouts: 0 };
  await login(page, state);
  await page.getByRole('link', { name: 'My account', exact: true }).click();
  const name = page.getByLabel('Name', { exact: true });
  await name.fill('Unsaved fictional entry');
  for (let index = 1; index <= 4; index++) {
    await page.clock.fastForward(20 * minute);
    await name.press('ArrowRight');
    await page.clock.runFor(1200);
    await expect.poll(() => state.renewals).toBe(index);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe('idle-token-' + index);
    await expect(name).toHaveValue('Unsaved fictional entry');
  }
  await expect(page).toHaveURL(/\/account$/);
  expect(state.logouts).toBe(0);
});

test('warning continuation preserves form input and refresh does not restart the idle clock', async ({ page }, info) => {
  const state = { renewals: 0, logouts: 0 };
  await login(page, state);
  await page.getByRole('link', { name: 'My account', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill('Unsubmitted name');
  await page.clock.fastForward(28 * minute + 1000);
  await page.screenshot({ path: info.outputPath('idle-session-warning.png') });
  await page.getByRole('button', { name: 'Continue working', exact: true }).click();
  await page.clock.runFor(1200);
  await expect.poll(() => state.renewals).toBe(1);
  await expect(page.getByRole('complementary', { name: 'Session reminder' })).toHaveCount(0);
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Unsubmitted name');
  await page.clock.fastForward(20 * minute);
  await page.reload();
  await expect(page).toHaveURL(/\/account$/);
  await page.clock.fastForward(10 * minute + 2000);
  await expect(page).toHaveURL(/\/login$/);
  expect(state.renewals).toBe(1);
});

test('unconfirmed renewals show connection feedback and cannot outlive the server deadline', async ({ page }) => {
  const state = { renewals: 0, logouts: 0, fail: true };
  await login(page, state);
  await page.clock.fastForward(25 * minute);
  await page.keyboard.press('Shift');
  await page.clock.runFor(1200);
  await expect(page.getByText('Unable to keep your session active. Check your connection before continuing.')).toBeVisible();
  await page.clock.fastForward(5 * minute + 2000);
  await expect(page).toHaveURL(/\/login$/);
});

test('activity and token renewal synchronize across tabs and logout clears both', async ({ page, context }) => {
  const state = { renewals: 0, logouts: 0 };
  await login(page, state);
  const other = await context.newPage();
  await routes(other, state, false);
  await other.goto('/account');
  await expect(other.getByLabel('Name', { exact: true })).toBeVisible();
  await page.clock.fastForward(20 * minute);
  await other.getByLabel('Name', { exact: true }).press('ArrowRight');
  await other.clock.runFor(1200);
  await expect.poll(() => state.renewals).toBeGreaterThanOrEqual(1);
  await page.clock.fastForward(20 * minute);
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  const token = await page.evaluate(() => localStorage.getItem('hospital-rx-token'));
  expect(token).not.toBe('idle-token-0');
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect.poll(() => state.lastHeader).toBe('Bearer ' + token);
  await other.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(other).toHaveURL(/\/login$/);
  await expect(page).toHaveURL(/\/login$/);
});
