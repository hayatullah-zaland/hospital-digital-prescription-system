import { test, expect, isWorkspaceBackgroundRequest } from './browserTest.js';

// یوازې خیالي ځوابونه کاروو؛ د کاروونکي database ته نه ننوځو.
const user = { id: 'fictional-id', name: 'Fictional Doctor', email: 'doctor@example.test', role: 'doctor' };
const password = 'ExamplePassphrase123!';

async function fillLogin(page) {
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Account role').selectOption(user.role);
}

async function allowLogin(page) {
  await page.route('**/api/auth/me/profile', route => route.fulfill({ json: { user: { ...user, profileVersion: 0 } } }));
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { token: 'fictional-token', user } }));
  await page.route('**/api/auth/me', async route => {
    expect(route.request().headers().authorization).toBe('Bearer fictional-token');
    await route.fulfill({ json: { user } });
  });
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: {
    role: user.role, notifications: { unread: 0 }, generatedAt: '2026-12-06T05:00:00.000Z',
    period: { date: '2026-12-06', timeZone: 'Asia/Kabul' },
  } } }));
}

async function openAccount(page) {
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  const accountLink = page.getByRole('link', { name: 'My account', exact: true });
  if (!await accountLink.isVisible()) {
    await page.getByRole('button', { name: 'Toggle navigation' }).click();
  }
  await accountLink.click();
}

test('protected routes redirect guests and invalid forms send no API request', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/**', route => {
    if (isWorkspaceBackgroundRequest(route.request())) return route.fallback();
    requests++;
    return route.abort();
  });
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await expect(page.getByText('Enter your password.')).toBeVisible();
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('ع'.repeat(37));
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Password must be at most 72 UTF-8 bytes.')).toBeVisible();
  expect(requests).toBe(0);
});

test('wrong credentials show an error and can be corrected', async ({ page }) => {
  await page.route('**/api/auth/signin', route => route.fulfill({ status: 401, json: { message: 'Invalid email or password' } }));
  await fillLogin(page);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Invalid email, password or role.');
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled();
  await allowLogin(page);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await openAccount(page);
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(user.name);
});

test('login sends credentials, prevents duplicate clicks and logout revokes the session', async ({ page }) => {
  await allowLogin(page);
  let finishSignin;
  await page.route('**/api/auth/signin', async route => {
    expect(route.request().postDataJSON()).toEqual({ email: user.email, password, role: user.role });
    await new Promise(resolve => { finishSignin = resolve; });
    await route.fulfill({ json: { token: 'fictional-token', user } });
  });
  await page.route('**/api/auth/logout', async route => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().headers().authorization).toBe('Bearer fictional-token');
    await route.fulfill({ json: { message: 'Logout successful' } });
  });
  await fillLogin(page);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Signing in…' })).toBeDisabled();
  await expect.poll(() => Boolean(finishSignin)).toBe(true);
  finishSignin();
  await openAccount(page);
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(user.name);
  await expect(page.locator('header').getByText('Doctor', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await page.locator('.sidebar-footer').getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBeNull();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'User profile' })).toHaveCount(0);
});

test('refresh restores the account with its token and expired sessions remove it', async ({ page }) => {
  await allowLogin(page);
  await fillLogin(page);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await openAccount(page);
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(user.name);
  expect(await page.evaluate(() => ({ local: Object.keys(localStorage).sort(), session: Object.keys(sessionStorage) }))).toEqual({ local: ['hospital-rx-preferences', 'hospital-rx-session', 'hospital-rx-token'], session: [] });
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe('fictional-token');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(password);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('hospital-rx-preferences')))).toEqual({ theme: 'light', language: 'en' });
  await page.reload();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(user.name);

  await page.route('**/api/auth/me', route => route.fulfill({ status: 401, json: { message: 'Session expired' } }));
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBeNull();
});

test('restoration waits for the server and uses its current role instead of stored user data', async ({ page }) => {
  await allowLogin(page);
  await page.route('**/api/patients?*', route => route.fulfill({ json: { patients: [], pagination: { page: 1, totalPages: 0, total: 0 } } }));
  await page.goto('/login');
  await page.evaluate(() => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('user', JSON.stringify({ role: 'hospital_admin' }));
  });
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route('**/api/auth/me', async route => {
    await pending;
    await route.fulfill({ json: { user } });
  });
  await page.goto('/patients');
  await expect(page.getByText('Checking your session…')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toHaveCount(0);
  release();
  await expect(page.getByRole('link', { name: 'My account', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Register patient', exact: true })).toHaveCount(0);
});

test('temporary restore failures retain the token and retry without exposing protected content', async ({ page }) => {
  await allowLogin(page);
  await fillLogin(page);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await page.route('**/api/auth/me', route => route.fulfill({ status: 503, json: {} }));
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Unable to restore your session');
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe('fictional-token');
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user } }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
});

test('failed restore can return to login and blocked storage still allows memory login', async ({ page }) => {
  await allowLogin(page);
  await fillLogin(page);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await page.route('**/api/auth/me', route => route.fulfill({ status: 503, json: {} }));
  await page.reload();
  await page.getByRole('button', { name: 'Return to sign in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBeNull();
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new Error('Storage blocked'); };
    Storage.prototype.setItem = () => { throw new Error('Storage blocked'); };
  });
  await fillLogin(page);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
});

test('account loading and failed logout can be retried', async ({ page }) => {
  await allowLogin(page);
  await page.route('**/api/auth/me/profile', route => route.fulfill({ status: 503, json: {} }));
  await page.route('**/api/auth/logout', route => route.fulfill({ status: 503, json: {} }));
  await fillLogin(page);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await openAccount(page);
  await expect(page.getByRole('alert')).toContainText('Account change could not be confirmed');
  await page.route('**/api/auth/me/profile', route => route.fulfill({ json: { user } }));
  await page.getByRole('button', { name: 'Reload profile' }).click();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(user.name);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Unable to sign out');
  await expect(page).toHaveURL(/\/account$/);
  await page.route('**/api/auth/logout', route => route.fulfill({ json: {} }));
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('network errors stay on login and password visibility works on mobile', async ({ page }, testInfo) => {
  await page.goto('/login');
  await page.screenshot({ path: testInfo.outputPath('login-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route('**/api/auth/signin', route => route.abort('connectionrefused'));
  await fillLogin(page);
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password' }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Unable to connect');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('login-mobile.png'), fullPage: true });
  await allowLogin(page);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await openAccount(page);
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(user.name);
  await page.setViewportSize({ width: 320, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('signup validates input, handles duplicate email and creates an account', async ({ page }, testInfo) => {
  let requests = 0;
  await page.route('**/api/auth/signup', async route => {
    requests++;
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({ name: user.name, email: user.email, password });
    if (requests === 1) {
      await route.fulfill({ status: 409, json: { message: 'This email is already registered' } });
    } else {
      await route.fulfill({ status: 201, json: { message: 'Signup successful', user: { ...user, role: 'patient' } } });
    }
  });
  await page.goto('/login');
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page).toHaveURL(/\/signup$/);
  await expect(page.getByLabel('Account role')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('signup-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: testInfo.outputPath('signup-mobile.png'), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByText('Use at least 12 characters.')).toBeVisible();
  expect(requests).toBe(0);
  await page.getByLabel('Full name').fill(user.name);
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('This email is already registered');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Your account was created successfully');
  expect(requests).toBe(2);
  await page.getByRole('link', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel('Account role')).toHaveValue('patient');
});

test('login role mismatch stays on the form and can be corrected', async ({ page }) => {
  await allowLogin(page);
  await page.route('**/api/auth/signin', async route => {
    if (route.request().postDataJSON().role !== user.role) {
      await route.fulfill({ status: 401, json: { message: 'Invalid email or password' } });
      return;
    }
    await route.fulfill({ json: { token: 'fictional-token', user } });
  });
  await fillLogin(page);
  await page.getByLabel('Account role').selectOption('hospital_admin');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('alert')).toHaveText('Invalid email, password or role.');
  await page.getByLabel('Account role').selectOption('doctor');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await openAccount(page);
  await expect(page.locator('header').getByText('Doctor', { exact: true })).toBeVisible();
});
