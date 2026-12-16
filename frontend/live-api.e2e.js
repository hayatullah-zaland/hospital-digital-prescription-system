import { test, expect } from '@playwright/test';
import { startBrowserTestServer } from '../backend/browserTestServer.js';
import User from '../backend/models/User.js';
import AuthSession from '../backend/models/AuthSession.js';
import HospitalSettings from '../backend/models/HospitalSettings.js';
import Patient from '../backend/models/Patient.js';

const uiUrl = 'http://127.0.0.1:5181';
let live;
test.beforeAll(async () => { test.setTimeout(60000); live = await startBrowserTestServer(); });
test.beforeEach(async ({ page }) => {
  await live.reset();
  await page.addInitScript(() => localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language: 'en', theme: 'light' })));
});
test.afterAll(async () => { if (live) await live.stop(); });

async function login(page, role = 'hospital_admin', email = role + '@example.test') {
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(live.password);
  await page.getByLabel('Account role', { exact: true }).selectOption(role);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
}
async function token(page) { return page.evaluate(() => localStorage.getItem('hospital-rx-token')); }
async function apiLogin(page, role) {
  const response = await page.request.post('/api/auth/signin', { data: { email: role + '@example.test', password: live.password, role } });
  expect(response.status()).toBe(200);
  return response.json();
}
async function changeStatus(page, name) {
  await page.getByRole('button', { name: 'Change status : ' + name }).click();
  await page.getByLabel('Reason', { exact: true }).fill('Fictional browser account review');
  await page.getByLabel('Your current password').fill(live.password);
  await page.getByLabel('Confirm this account status change.').check();
  await page.getByRole('button', { name: 'Confirm status change' }).click();
  await expect(page.getByText('Account status updated. Previous sessions are invalid.')).toBeVisible();
}

// په دې فایل کې page.route یا mock ځواب نشته؛ browser → Vite → Express → MongoDB دی.
test('real login persists through reload and contacts GET does not write a default document', async ({ page }) => {
  await login(page);
  const first = await token(page);
  expect(await AuthSession.countDocuments()).toBe(1);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  expect(await token(page)).toBe(first);
  await page.goto('/settings');
  await expect(page.getByText('Version 0', { exact: true })).toBeVisible();
  expect(await HospitalSettings.countDocuments()).toBe(0);
  await page.goto('/users');
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(6);
});

test('admin account form creates a hashed login without a patient record or replacing admin session', async ({ page, browser }) => {
  await login(page);
  const originalToken = await token(page);
  await page.goto('/users/new');
  await page.getByLabel('Account role').selectOption('patient');
  await page.getByLabel('Full name').fill('Fictional browser patient');
  await page.getByLabel('Email address', { exact: true }).fill('browser-patient@example.test');
  await page.getByLabel('Password', { exact: true }).fill(live.password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(/\/users$/);
  await expect(page.getByRole('table')).toContainText('browser-patient@example.test');
  const stored = await User.findOne({ email: 'browser-patient@example.test' }).select('+password').lean();
  expect(stored.role).toBe('patient');
  expect(stored.password).not.toBe(live.password);
  expect(await Patient.countDocuments()).toBe(0);
  expect(await token(page)).toBe(originalToken);
  const context = await browser.newContext({ baseURL: uiUrl });
  try {
    const patientPage = await context.newPage();
    await login(patientPage, 'patient', stored.email);
    await patientPage.goto('/users');
    await expect(patientPage.getByRole('heading', { name: 'Access denied' })).toBeVisible();
  } finally { await context.close(); }
});

test('password approval, versioned deactivation and reactivation invalidate real older sessions', async ({ page }) => {
  const patientLogin = await apiLogin(page, 'patient');
  await login(page);
  const adminToken = await token(page);
  await page.goto('/users');
  await page.getByRole('button', { name: 'Change status : Fictional patient' }).click();
  await page.getByLabel('Reason', { exact: true }).fill('Fictional browser account review');
  await page.getByLabel('Your current password').fill('IncorrectBrowserPassword123!');
  await page.getByLabel('Confirm this account status change.').check();
  await page.getByRole('button', { name: 'Confirm status change' }).click();
  await expect(page.getByText('Approval password is incorrect. Try again.')).toBeVisible();
  expect(await token(page)).toBe(adminToken);
  await page.getByLabel('Your current password').fill(live.password);
  await page.getByRole('button', { name: 'Confirm status change' }).click();
  const row = page.getByRole('row').filter({ hasText: 'patient@example.test' });
  await expect(row).toContainText('Inactive');
  const headers = { Authorization: 'Bearer ' + patientLogin.token };
  expect((await page.request.get('/api/auth/me', { headers })).status()).toBe(401);
  await changeStatus(page, 'Fictional patient');
  await expect(row).toContainText('Active');
  expect((await page.request.get('/api/auth/me', { headers })).status()).toBe(401);
  await apiLogin(page, 'patient');
  const stored = await User.findOne({ email: 'patient@example.test' }).select('+history').lean();
  expect(stored.authVersion).toBe(2);
  expect(stored.history).toHaveLength(2);
  expect(JSON.stringify(stored.history)).not.toContain(live.password);
});

test('session UI revokes another real session and current logout clears browser and server state', async ({ page }) => {
  const earlier = await apiLogin(page, 'hospital_admin');
  const earlierId = JSON.parse(Buffer.from(earlier.token.split('.')[1], 'base64url').toString()).sid;
  await login(page);
  const currentToken = await token(page);
  const currentId = JSON.parse(Buffer.from(currentToken.split('.')[1], 'base64url').toString()).sid;
  await page.goto('/sessions');
  await expect(page.getByRole('heading', { name: 'Other session', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Revoke session : ' + earlierId }).click();
  await page.getByRole('button', { name: 'Confirm revocation' }).click();
  await expect(page.getByText('Session revoked.', { exact: true })).toBeVisible();
  expect((await AuthSession.findById(earlierId)).revokedAt).not.toBeNull();
  expect((await page.request.get('/api/auth/me', { headers: { Authorization: 'Bearer ' + earlier.token } })).status()).toBe(401);
  await page.getByRole('button', { name: 'Sign out this session : ' + currentId }).click();
  await page.getByRole('button', { name: 'Confirm revocation' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await token(page)).toBeNull();
  expect((await AuthSession.findById(currentId)).revokedAt).not.toBeNull();
});

test('two real administrator browsers reject stale settings and show atomic history through audit UI', async ({ page, browser }) => {
  await login(page); await page.goto('/settings');
  await expect(page.getByText('Version 0', { exact: true })).toBeVisible();
  const context = await browser.newContext({ baseURL: uiUrl });
  try {
    const other = await context.newPage();
    await login(other); await other.goto('/settings');
    await expect(other.getByText('Version 0', { exact: true })).toBeVisible();
    await page.getByLabel('Hospital name', { exact: true }).fill('Fictional browser hospital');
    await page.getByLabel('Reason', { exact: true }).fill('Fictional first contact setup');
    await page.getByRole('button', { name: 'Save hospital settings' }).click();
    await expect(page.getByText('Version 1', { exact: true })).toBeVisible();
    await other.getByLabel('Hospital name', { exact: true }).fill('Stale fictional name');
    await other.getByLabel('Reason', { exact: true }).fill('Fictional conflicting edit');
    await other.getByRole('button', { name: 'Save hospital settings' }).click();
    await expect(other.getByText('The update could not be confirmed. Review the reloaded settings before making another change.')).toBeVisible();
    await expect(other.getByText('Version 1', { exact: true })).toBeVisible();
    await expect(other.getByLabel('Hospital name', { exact: true })).toHaveValue('Fictional browser hospital');
    const stored = await HospitalSettings.findById('hospital').select('+history').lean();
    expect(stored.history).toHaveLength(1);
    expect(stored.version).toBe(1);
    await page.goto('/audit-logs');
    await page.getByLabel('Event action').selectOption('hospital_settings_updated');
    const admin = await User.findOne({ role: 'hospital_admin' });
    await page.getByLabel('Actor user account ID').fill(admin.id);
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page.getByRole('heading', { name: 'Hospital contacts updated' })).toHaveCount(1);
    await expect(page.getByRole('table')).toContainText('Fictional browser hospital');
    await expect(page.getByText('Fictional first contact setup', { exact: true })).toBeVisible();
  } finally { await context.close(); }
});

test('all five non-admin roles read public contacts but real APIs deny user administration and audit', async ({ browser }) => {
  for (const role of ['patient', 'doctor', 'receptionist', 'hospital_pharmacist', 'external_pharmacist']) {
    const context = await browser.newContext({ baseURL: uiUrl });
    try {
      const page = await context.newPage();
      await login(page, role); const headers = { Authorization: 'Bearer ' + await token(page) };
      await page.goto('/settings');
      await expect(page.getByText('Version 0', { exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Save hospital settings' })).toHaveCount(0);
      expect((await page.request.get('/api/auth/users', { headers })).status()).toBe(403);
      expect((await page.request.get('/api/audit-logs', { headers })).status()).toBe(403);
      expect((await page.request.patch('/api/settings/hospital', { headers, data: { version: 0, hospitalName: 'Forbidden name', reason: 'Fictional denial test' } })).status()).toBe(403);
      await page.goto('/audit-logs');
      await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
      const response = await page.request.get('/api/auth/sessions', { headers });
      expect(response.status()).toBe(200);
      expect((await response.json()).sessions).toHaveLength(1);
    } finally { await context.close(); }
  }
  expect(await HospitalSettings.countDocuments()).toBe(0);
});

async function openApiPage(page, route, apiPath, text) {
  const response = page.waitForResponse(response => new URL(response.url()).pathname === apiPath && response.request().method() === 'GET');
  await page.goto(route);
  expect((await response).status()).toBe(200);
  await expect(page.getByRole('main')).toContainText(text);
}

test('staff pages render real care records, catalog, rules, transmissions and audited report responses', async ({ page }) => {
  test.setTimeout(90000);
  const care = await live.seedCareRecords();
  await login(page);
  for (const [route, apiPath, text] of [
    ['/patients', '/api/patients', 'Fictional browser care patient'],
    ['/doctors', '/api/doctors', 'Fictional browser specialty'],
    ['/appointments', '/api/appointments', 'Fictional browser care patient'],
    ['/medicines', '/api/medicines', 'Fictional browser medicine'],
    ['/ingredients', '/api/ingredients', 'Fictional browser component A'],
    ['/interaction-rules', '/api/interaction-rules', 'No interaction in this fictional example'],
  ]) await openApiPage(page, route, apiPath, text);
  await page.goto('/reports');
  const reportResponse = page.waitForResponse(response => new URL(response.url()).pathname === '/api/reports/appointments');
  await page.getByRole('button', { name: 'Generate report', exact: true }).click();
  const response = await reportResponse;
  expect(response.status()).toBe(200); expect((await response.json()).report.total).toBe(1);
  await expect(page.getByRole('heading', { name: 'Displayed report', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await login(page, 'doctor');
  for (const [route, apiPath, text] of [
    ['/medical-records', '/api/medical-records', 'Fictional browser diagnosis'],
    ['/patients/' + care.patientId + '/allergies', '/api/patients/' + care.patientId + '/allergies', 'Fictional browser substance'],
    ['/prescriptions', '/api/prescriptions', 'Fictional browser legacy diagnosis'],
    ['/transmissions', '/api/prescription-transmissions', 'No transmissions match your access and filters.'],
  ]) await openApiPage(page, route, apiPath, text);
});

test('pharmacy and portal pages use real membership, verified patient link, stock and notification responses', async ({ page }) => {
  test.setTimeout(90000);
  const care = await live.seedCareRecords();
  const admin = await apiLogin(page, 'hospital_admin');
  const link = await page.request.post('/api/patients/' + care.patientId + '/account-link', {
    headers: { Authorization: 'Bearer ' + admin.token },
    data: { userId: care.patientUserId, version: 0, identityVerified: true, reason: 'Fictional browser verified identity' },
  });
  expect(link.status()).toBe(200);
  await login(page, 'hospital_pharmacist');
  await openApiPage(page, '/pharmacies', '/api/pharmacies', 'Fictional browser pharmacy');
  await openApiPage(page, '/pharmacies/' + care.pharmacyId + '/inventory', '/api/pharmacies/' + care.pharmacyId + '/inventory', 'DEMO-BROWSER-BATCH');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await login(page, 'patient');
  await openApiPage(page, '/portal', '/api/me/patient', 'Fictional browser care patient');
  await openApiPage(page, '/portal/history', '/api/me/history', 'Fictional browser diagnosis');
  await openApiPage(page, '/portal/allergies', '/api/me/allergies', 'Fictional browser substance');
  await openApiPage(page, '/notifications', '/api/notifications', 'Fictional browser announcement');
});
