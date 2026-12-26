import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

const adminId = '507f1f77bcf86cd799439001';
const userId = '507f1f77bcf86cd799439002';
const currentId = '607f1f77bcf86cd799439001';
const otherId = '607f1f77bcf86cd799439002';
const accounts = [{ _id: adminId, name: 'Fictional admin', email: 'admin@example.test', role: 'hospital_admin', isActive: true, authVersion: 0 }, { _id: userId, name: 'Fictional patient', email: 'patient@example.test', role: 'patient', isActive: true, authVersion: 2 }];
async function setup(page, role = 'hospital_admin', language = 'en') {
  await page.addInitScript(({ language }) => { localStorage.setItem('hospital-rx-token', 'fictional-token'); localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: language === 'en' ? 'light' : 'dark' })); }, { language });
  await page.route(/^https?:\/\/[^/]+\/api\//, route => route.fulfill({ status: 500, json: {} }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: adminId, name: 'Fictional user', role } } }));
  await page.route('**/api/auth/users?*', route => route.fulfill({ json: { users: accounts, pagination: { page: 1, totalPages: 1, total: 2 } } }));
  await page.route('**/api/auth/sessions?*', route => route.fulfill({ json: { currentSessionId: currentId, sessions: [currentId, otherId].map(_id => ({ _id, createdAt: '2026-12-16T05:00:00Z', expiresAt: '2026-12-16T06:00:00Z' })), pagination: { page: 1, totalPages: 1, total: 2 } } }));
}
async function statusForm(page) {
  await page.goto('/users'); await page.getByRole('button', { name: 'Change status : Fictional patient' }).click();
  await page.getByLabel('Reason', { exact: true }).fill('Fictional account review');
  await page.getByLabel('Your current password').fill('ExamplePassphrase123!');
  await page.getByLabel('Confirm this account status change.').check();
}

test('administrator account creation validates, handles duplicate email and preserves the admin login', async ({ page }) => {
  await setup(page);
  let writes = 0;
  const created = { ...accounts[1], name: 'New Fictional Doctor', email: 'new-doctor@example.test', role: 'doctor' };
  await page.route('**/api/auth/users', async route => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({ name: created.name, email: created.email, password: 'ExamplePassphrase123!', role: 'doctor' });
    writes++;
    if (writes === 1) return route.fulfill({ status: 409, json: { message: 'This email is already registered' } });
    return route.fulfill({ status: 201, json: { user: { id: created._id, ...created } } });
  });
  await page.route('**/api/auth/users?*', route => route.fulfill({ json: { users: [...accounts, created], pagination: { page: 1, totalPages: 1, total: 3 } } }));
  await page.goto('/users/new');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByText('Use at least 12 characters.', { exact: true })).toBeVisible();
  expect(writes).toBe(0);
  await page.getByLabel('Account role', { exact: true }).selectOption('doctor');
  await page.getByLabel('Full name').fill(created.name);
  await page.getByLabel('Email address', { exact: true }).fill(created.email);
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Use another email.');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(/\/users$/);
  await expect(page.getByRole('table')).toContainText(created.email);
  expect(writes).toBe(2);
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe('fictional-token');
});

test('admin list uses bounded paging and local search, and protects administrator status', async ({ page }) => {
  await setup(page); const queries = [];
  await page.route('**/api/auth/users?*', route => { queries.push(Object.fromEntries(new URL(route.request().url()).searchParams)); return route.fulfill({ json: { users: accounts, pagination: { page: 1, totalPages: 2 } } }); });
  await page.goto('/users'); await expect(page.getByRole('table')).toContainText('Fictional patient');
  await expect(page.getByRole('button', { name: /Change status/ })).toHaveCount(1);
  await page.getByLabel('Search this page by name or email').fill('patient');
  await expect(page.getByRole('table')).not.toContainText('admin@example.test');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect.poll(() => queries.length).toBe(2);
  expect(queries).toEqual([{ page: '1', limit: '10' }, { page: '2', limit: '10' }]);
});
test('status change sends current version, explicit consent and password; blocks duplicate submission', async ({ page }) => {
  await setup(page); let body; let release; const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/api/auth/users/*/status', async route => { body = route.request().postDataJSON(); await gate; await route.fulfill({ json: { user: { ...accounts[1], isActive: false, authVersion: 3 } } }); });
  await statusForm(page); await page.getByRole('button', { name: 'Confirm status change' }).click();
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  expect(body).toEqual({ isActive: false, version: 2, reason: 'Fictional account review', password: 'ExamplePassphrase123!' }); release();
  await expect(page.getByText('Account status updated. Previous sessions are invalid.')).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('ExamplePassphrase');
});
test('wrong status approval password clears password without logging out, real 401 logs out', async ({ page }) => {
  await setup(page); await page.route('**/api/auth/users/*/status', route => route.fulfill({ status: 401, json: { message: 'Approval password is incorrect' } }));
  await statusForm(page); await page.getByRole('button', { name: 'Confirm status change' }).click();
  await expect(page.getByText('Approval password is incorrect. Try again.')).toBeVisible();
  await expect(page.getByLabel('Your current password')).toHaveValue('');
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe('fictional-token');
  await page.route('**/api/auth/users/*/status', route => route.fulfill({ status: 401, json: { message: 'Your session has ended' } }));
  await page.getByLabel('Your current password').fill('ExamplePassphrase123!'); await page.getByRole('button', { name: 'Confirm status change' }).click();
  await expect(page).toHaveURL(/\/login$/);
});
for (const status of [403, 409, 500]) test('status failure ' + status + ' clears form and reloads before another decision', async ({ page }) => {
  await setup(page); let writes = 0;
  await page.route('**/api/auth/users/*/status', route => { writes++; return route.fulfill({ status, json: {} }); });
  await statusForm(page); await page.getByRole('button', { name: 'Confirm status change' }).click();
  await expect(page.getByText('The change could not be confirmed. Reload users and review the current status before trying again.')).toBeVisible();
  await expect(page.getByLabel('Your current password')).toHaveCount(0); expect(writes).toBe(1);
});
test('create account sends selected role without replacing current token', async ({ page }) => {
  await setup(page); let body;
  await page.route('**/api/auth/users', route => { body = route.request().postDataJSON(); return route.fulfill({ status: 201, json: { user: { id: userId } } }); });
  await page.goto('/users/new'); await page.getByLabel('Account role').selectOption('receptionist');
  await page.getByLabel('Full name').fill('Fictional receptionist'); await page.getByLabel('Email address').fill('new@example.test'); await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(/\/users$/); expect(body.role).toBe('receptionist');
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe('fictional-token');
});
for (const role of ['patient', 'doctor', 'receptionist', 'hospital_pharmacist', 'external_pharmacist']) test(role + ' cannot open user administration but sees own sessions', async ({ page }) => {
  await setup(page, role); let userReads = 0;
  await page.route('**/api/auth/users?*', route => { userReads++; return route.fulfill({ status: 403, json: {} }); });
  await page.goto('/users'); await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible(); expect(userReads).toBe(0);
  await page.goto('/sessions'); await expect(page.getByRole('heading', { name: 'Current session', exact: true })).toBeVisible();
});
test('other session revocation requires confirmation and sends empty body; current logout clears token', async ({ page }) => {
  await setup(page); let revoked; let logout = 0;
  await page.route('**/api/auth/sessions/*/revoke', route => { revoked = { url: route.request().url(), body: route.request().postDataJSON() }; return route.fulfill({ json: {} }); });
  await page.route('**/api/auth/logout', route => { logout++; return route.fulfill({ json: {} }); });
  await page.goto('/sessions'); await page.getByRole('button', { name: 'Revoke session : ' + otherId }).click();
  expect(revoked).toBeUndefined(); await page.getByRole('button', { name: 'Confirm revocation' }).click();
  await expect(page.getByText('Session revoked.', { exact: true })).toBeVisible(); expect(revoked.body).toEqual({}); expect(revoked.url).toContain(otherId);
  await page.getByRole('button', { name: 'Sign out this session : ' + currentId }).click(); await page.getByRole('button', { name: 'Confirm revocation' }).click();
  await expect(page).toHaveURL(/\/login$/); expect(logout).toBe(1); expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBeNull();
});
for (const language of ['en', 'ps', 'fa']) test(language + ' accounts and sessions keep fixed LTR layout', async ({ page }, info) => {
  await setup(page, 'hospital_admin', language); const t = key => translations[language]?.[key] || key;
  if (language !== 'en') await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/users'); await expect(page.getByRole('table')).toContainText('patient@example.test');
  await expect(page.getByRole('heading', { name: t('Users'), exact: true })).toBeVisible();
  expect(await page.locator('html').getAttribute('dir')).toBe('ltr');
  await page.screenshot({ path: info.outputPath('users-' + language + '.png'), fullPage: true });
  await page.goto('/sessions'); await expect(page.getByRole('heading', { name: t('Current session'), exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
