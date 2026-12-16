import { test, expect } from '@playwright/test';
import { translations } from './translations.js';

const actor = '507f1f77bcf86cd799439001';
const settings = { hospitalName: 'Fictional teaching hospital', address: 'Fictional address', phone: '+93 700 123 456', email: 'clinic@example.test', timeZone: 'Asia/Kabul', version: 3, updatedAt: '2026-12-16T05:00:00Z' };
const event = { _id: '607f1f77bcf86cd799439001', actor, action: 'hospital_settings_updated', targetType: 'hospital_settings', targetId: 'hospital', at: '2026-12-16T05:00:00Z', previousVersion: 2, version: 3, reason: 'Fictional public contact review', changes: [{ field: 'hospitalName', before: 'Old fictional name', after: settings.hospitalName }] };
async function setup(page, role = 'hospital_admin', language = 'en') {
  await page.addInitScript(({ language }) => { localStorage.setItem('hospital-rx-token', 'fictional-token'); localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: language === 'en' ? 'light' : 'dark' })); }, { language });
  await page.route('**/api/**', route => route.fulfill({ status: 500, json: {} }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: actor, name: 'Fictional user', role } } }));
  await page.route('**/api/settings/hospital', route => route.fulfill({ json: { settings } }));
  await page.route('**/api/audit-logs?*', route => route.fulfill({ json: { logs: [event], pagination: { page: 1, totalPages: 1 } } }));
}
test('settings uses explicit version and changed fields only; optional contacts can be cleared', async ({ page }) => {
  await setup(page); const writes = [];
  await page.route('**/api/settings/hospital', route => {
    if (route.request().method() === 'PATCH') { const body = route.request().postDataJSON(); writes.push(body); return route.fulfill({ json: { settings: { ...settings, hospitalName: body.hospitalName, email: '', version: 4 } } }); }
    return route.fulfill({ json: { settings } });
  });
  await page.goto('/settings'); await page.getByLabel('Hospital name', { exact: true }).fill('New fictional hospital');
  await page.getByLabel('Email address', { exact: true }).fill(''); await page.getByLabel('Reason', { exact: true }).fill('Fictional contact update');
  await page.getByRole('button', { name: 'Save hospital settings', exact: true }).click();
  await expect(page.getByText('Version 4', { exact: true })).toBeVisible();
  expect(writes).toEqual([{ version: 3, reason: 'Fictional contact update', hospitalName: 'New fictional hospital', email: '' }]);
  await expect(page.getByLabel('Reason', { exact: true })).toHaveValue('');
});
test('settings blocks no-change, HTML, phone and contact validation without writes', async ({ page }) => {
  await setup(page); let writes = 0;
  await page.route('**/api/settings/hospital', route => { if (route.request().method() !== 'GET') writes++; return route.fulfill({ json: { settings } }); });
  await page.goto('/settings'); await page.getByLabel('Reason', { exact: true }).fill('Fictional review'); await page.getByRole('button', { name: 'Save hospital settings' }).click();
  await expect(page.getByText('Change at least one hospital contact field.')).toBeVisible();
  await page.getByLabel('Hospital name', { exact: true }).fill('<b>Bad name</b>'); await page.getByLabel('Phone number', { exact: true }).fill('abc');
  await page.getByRole('button', { name: 'Save hospital settings' }).click();
  await expect(page.getByText('Use a phone number with 7 to 15 digits.')).toBeVisible(); expect(writes).toBe(0);
});
for (const status of [403, 409, 500]) test('settings failure ' + status + ' reloads version and clears stale draft without retrying writes', async ({ page }) => {
  await setup(page); let writes = 0; let reads = 0;
  await page.route('**/api/settings/hospital', route => {
    if (route.request().method() === 'PATCH') { writes++; return route.fulfill({ status, json: {} }); }
    reads++; return route.fulfill({ json: { settings: { ...settings, version: reads > 1 ? 4 : 3 } } });
  });
  await page.goto('/settings'); await page.getByLabel('Hospital name', { exact: true }).fill('Stale fictional name'); await page.getByLabel('Reason', { exact: true }).fill('Fictional review');
  await page.getByRole('button', { name: 'Save hospital settings' }).click();
  await expect(page.getByText('Version 4', { exact: true })).toBeVisible(); await expect(page.getByLabel('Hospital name', { exact: true })).toHaveValue(settings.hospitalName); expect(writes).toBe(1);
});
for (const role of ['patient', 'doctor', 'receptionist', 'hospital_pharmacist', 'external_pharmacist']) test(role + ' can read contacts but cannot edit or access audit', async ({ page }) => {
  await setup(page, role); let reads = 0;
  await page.route('**/api/audit-logs?*', route => { reads++; return route.fulfill({ status: 403, json: {} }); });
  await page.goto('/settings'); await expect(page.getByText(settings.hospitalName, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save hospital settings' })).toHaveCount(0);
  await page.goto('/audit-logs'); await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible(); expect(reads).toBe(0);
});
test('audit filters are applied explicitly with bounded dates and actor user ID; pagination retains applied values', async ({ page }) => {
  await setup(page); const queries = [];
  await page.route('**/api/audit-logs?*', route => { queries.push(Object.fromEntries(new URL(route.request().url()).searchParams)); return route.fulfill({ json: { logs: [event], pagination: { page: 1, totalPages: 2 } } }); });
  await page.goto('/audit-logs'); await expect(page.getByRole('heading', { name: 'Hospital contacts updated' })).toBeVisible();
  await page.getByLabel('From date (Kabul)').fill('2026-12-01'); await page.getByLabel('To date (Kabul)').fill('2026-12-16');
  await page.getByLabel('Actor user account ID').fill(actor); await page.getByLabel('Event action').selectOption('hospital_settings_updated'); expect(queries).toHaveLength(1);
  await page.getByRole('button', { name: 'Apply filters' }).click(); await expect.poll(() => queries.length).toBe(2);
  await expect(page.getByRole('table')).toContainText('Old fictional name'); await expect(page.getByRole('table')).toContainText(settings.hospitalName);
  await page.getByLabel('Actor user account ID').fill('invalid draft'); await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect.poll(() => queries.length).toBe(3);
  expect(queries[2]).toEqual({ from: '2026-12-01', to: '2026-12-16', page: '2', limit: '10', action: 'hospital_settings_updated', actorId: actor });
});
test('invalid audit filters do not request data; empty response has read-only state', async ({ page }) => {
  await setup(page); let reads = 0;
  await page.route('**/api/audit-logs?*', route => { reads++; return route.fulfill({ json: { logs: [], pagination: { page: 1, totalPages: 0 } } }); });
  await page.goto('/audit-logs'); await expect(page.getByText('No recorded events for these filters.')).toBeVisible();
  await page.getByLabel('From date (Kabul)').fill('2026-01-01'); await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.getByText('Choose an ordered inclusive period of 1 to 90 days.')).toBeVisible(); expect(reads).toBe(1);
});
test('audit read failure hides stale records and can retry; session 401 logs out', async ({ page }) => {
  await setup(page); await page.goto('/audit-logs'); await expect(page.getByText('Old fictional name')).toBeVisible();
  await page.route('**/api/audit-logs?*', route => route.fulfill({ status: 500, json: {} }));
  await page.getByRole('button', { name: 'Refresh history' }).click(); await expect(page.getByRole('alert')).toContainText('Unable to load audit history'); await expect(page.getByText('Old fictional name')).toHaveCount(0);
  await page.route('**/api/audit-logs?*', route => route.fulfill({ status: 401, json: {} })); await page.getByRole('button', { name: 'Refresh history' }).click(); await expect(page).toHaveURL(/\/login$/);
});
for (const language of ['en', 'ps', 'fa']) test(language + ' settings and audit render in fixed LTR with dark mobile support', async ({ page }, info) => {
  await setup(page, 'hospital_admin', language); const t = key => translations[language]?.[key] || key;
  if (language !== 'en') await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/settings'); await expect(page.getByLabel(t('Hospital name'), { exact: true })).toHaveValue(settings.hospitalName);
  await page.screenshot({ path: info.outputPath('settings-' + language + '.png'), fullPage: true });
  await page.goto('/audit-logs'); await expect(page.getByText('Old fictional name')).toBeVisible();
  await page.screenshot({ path: info.outputPath('audit-' + language + '.png'), fullPage: true });
  expect(await page.locator('html').getAttribute('dir')).toBe('ltr'); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
