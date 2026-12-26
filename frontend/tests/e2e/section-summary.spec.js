import { test, expect, isWorkspaceBackgroundRequest } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

const id = '507f1f77bcf86cd799439011';
const pagination = { page: 1, limit: 10, total: 0, totalPages: 0 };

async function setup(page, role = 'hospital_admin') {
  await page.addInitScript(() => localStorage.setItem('hospital-rx-token', 'fictional-summary-token'));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id, name: 'Fictional Member', email: 'member@example.test', role } } }));
}

function summary(page) { return page.locator('dl.section-summary'); }
function value(page, label) { return summary(page).locator('div').filter({ has: page.locator('dt').getByText(label, { exact: true }) }).locator('dd').first(); }

// د هر لېست خالي حالت هم باید رښتینی صفر وښيي او پاڼه ماته نه شي.
for (const [path, endpoint, field, role] of [
  ['/patients', '/patients', 'patients'],
  ['/doctors', '/doctors', 'doctors'],
  ['/appointments', '/appointments', 'appointments'],
  ['/prescriptions', '/prescriptions', 'prescriptions'],
  ['/medical-records', '/medical-records', 'medicalRecords', 'doctor'],
  ['/medicines', '/medicines', 'medicines'],
  ['/ingredients', '/ingredients', 'ingredients'],
  ['/interaction-rules', '/interaction-rules', 'rules'],
  ['/pharmacies', '/pharmacies', 'pharmacies'],
  ['/transmissions', '/prescription-transmissions', 'transmissions'],
  ['/users', '/auth/users', 'users'],
  ['/sessions', '/auth/sessions', 'sessions'],
  ['/audit-logs', '/audit-logs', 'logs'],
  ['/portal/appointments', '/me/appointments', 'records', 'patient'],
  ['/portal/prescriptions', '/me/prescriptions', 'prescriptions', 'patient'],
  ['/patients/' + id + '/allergies', '/patients/' + id + '/allergies', 'allergies', 'doctor'],
]) test('section summary handles an empty authorized result: ' + path, async ({ page }) => {
  await setup(page, role);
  await page.route(/^https?:\/\/[^/]+\/api\//, route => {
    if (isWorkspaceBackgroundRequest(route.request())) return route.fallback();
    const url = new URL(route.request().url());
    if (url.pathname === '/api/notifications' && url.searchParams.get('limit') === '1') return route.fallback();
    if (url.pathname === '/api/auth/me') return route.fallback();
    if (url.pathname === '/api/patients' && field !== 'patients') return route.fulfill({ json: { patients: [], pagination } });
    if (url.pathname === '/api/patients/' + id) return route.fulfill({ json: { patient: { _id: id, name: 'Fictional Patient' } } });
    expect(url.pathname).toBe('/api' + endpoint);
    return route.fulfill({ json: { [field]: [], pagination } });
  });
  await page.goto(path);
  await expect(value(page, 'Server result total')).toHaveText('0');
  await expect(value(page, 'Shown on this page')).toHaveText('0');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('patient summary distinguishes server totals, page counts and filters in all languages', async ({ page }, info) => {
  await setup(page);
  const patients = [
    { _id: id, name: 'Fictional Patient', gender: 'male', phone: '+93 700 000 000', dateOfBirth: '1995-01-01' },
    { _id: '607f1f77bcf86cd799439012', name: 'Fictional Second Patient', gender: 'female', phone: '+93 700 000 001', dateOfBirth: '1998-01-01' },
  ];
  await page.route('**/api/patients?*', route => {
    const filtered = new URL(route.request().url()).searchParams.get('search');
    return route.fulfill({ json: { patients: filtered ? [patients[1]] : patients, pagination: { ...pagination, total: filtered ? 1 : 24, totalPages: filtered ? 1 : 3 } } });
  });
  await page.goto('/patients');
  await expect(value(page, 'Server result total')).toHaveText('24');
  await expect(value(page, 'Shown on this page')).toHaveText('2');
  await expect(value(page, 'Male patients · this page')).toHaveText('1');
  await page.getByLabel('Search by name or phone').fill('Second');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(value(page, 'Server result total')).toHaveText('1');
  await expect(value(page, 'Male patients · this page')).toHaveText('0');
  const initial = await summary(page).boundingBox();
  for (const language of ['ps', 'fa', 'en']) {
    await page.locator('#ui-language').selectOption(language);
    const label = translations[language]?.['Section summary'] || 'Section summary';
    await expect(summary(page)).toHaveAttribute('aria-label', label);
    const bounds = await summary(page).boundingBox();
    expect(bounds.x).toBe(initial.x);
    expect(bounds.width).toBe(initial.width);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  }
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.screenshot({ path: info.outputPath('patients-summary-dark.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  // په موبایل کې لومړی خلاصه منیو تړو، بیا د پاڼې تڼۍ ازمویو.
  const toggle = page.getByRole('button', { name: 'Toggle navigation', exact: true });
  if (await toggle.getAttribute('aria-expanded') === 'true') await toggle.click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath('patients-summary-mobile.png'), fullPage: true });
  await page.route('**/api/patients?*', route => route.fulfill({ status: 403, json: {} }));
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(summary(page)).toHaveCount(0);
});

test('prescription cards separate catalog drafts from signed and legacy records', async ({ page }) => {
  await setup(page);
  const prescriptions = [
    { _id: id, format: 'catalog_v1', status: 'draft' },
    { _id: '607f1f77bcf86cd799439012', format: 'catalog_v1', status: 'signed' },
    { _id: '707f1f77bcf86cd799439013', format: 'legacy', status: 'draft' },
  ];
  for (const record of prescriptions) record.createdAt = '2026-12-17T06:00:00Z';
  await page.route('**/api/prescriptions?*', route => route.fulfill({ json: { prescriptions, pagination: { ...pagination, total: 30, totalPages: 3 } } }));
  await page.goto('/prescriptions');
  await expect(value(page, 'Server result total')).toHaveText('30');
  await expect(value(page, 'Shown on this page')).toHaveText('3');
  await expect(value(page, 'Unsigned draft · this page')).toHaveText('1');
  await expect(value(page, 'Signed academic record · this page')).toHaveText('1');
});
