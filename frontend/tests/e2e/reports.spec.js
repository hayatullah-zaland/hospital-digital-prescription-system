import { test, expect, isWorkspaceBackgroundRequest } from './browserTest.js';
import fs from 'node:fs/promises';
import { translations } from '../../src/locales/translations.js';
import { validReportDate, validReportPeriod } from '../../src/utils/reports.js';

test.use({ timezoneId: 'America/Los_Angeles' });
const pharmacyId = '507f1f77bcf86cd799439011';
const medicineId = '607f1f77bcf86cd799439022';
const pharmacy = { _id: pharmacyId, name: 'Fictional pharmacy', code: 'DEMO', type: 'hospital', isActive: true, approvalStatus: 'approved' };
const period = { from: '2026-12-01', to: '2026-12-15', timeZone: 'Asia/Kabul', days: 15 };
function report(type = 'appointments', scope = 'hospital_administration') {
  const byStatus = type === 'prescriptions' ? { draft: 1, signed: 2, legacy: 1, other: 0 } : type === 'safety-checks' ? { clear: 1, warning: 2, unknown: 1, other: 0 } : { scheduled: 1, completed: 2, cancelled: 1, other: 0 };
  const statuses = Object.keys(byStatus);
  return { report: { type, scope, period, generatedAt: '2026-12-15T06:00:00Z', total: 4, byStatus, rows: [{ date: '2026-12-01', status: statuses[0], count: 1 }, { date: '2026-12-01', status: statuses[1], count: 2 }, { date: '2026-12-02', status: statuses[2], count: 1 }], mode: type === 'safety-checks' ? 'simulated' : 'not_applicable', notice: 'Fictional simulated report' } };
}
const stock = { report: { type: 'inventory', scope: 'own_pharmacy_records', pharmacy: pharmacyId, generatedAt: '2026-12-15T06:00:00Z', rows: [{ _id: medicineId, batches: 2, totalUnits: 30, usableUnits: 20, expiredUnits: 10 }] }, catalog: { mode: 'simulated' } };
async function setup(page, role = 'hospital_admin', language = 'en') {
  const unexpected = [];
  await page.addInitScript(({ language }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: language === 'en' ? 'light' : 'dark' }));
  }, { language });
  // راپورونه هم mock دي؛ حقیقي DB او audit ته نه لیکو.
  await page.route(/^https?:\/\/[^/]+\/api\//, route => {
    if (isWorkspaceBackgroundRequest(route.request())) return route.fallback();
    const url = new URL(route.request().url());
    if (url.pathname === '/api/notifications' && url.searchParams.get('limit') === '1') return route.fallback();
    unexpected.push(route.request().url());
    return route.fulfill({ status: 500, json: {} });
  });
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: 'fictional-user', name: 'Fictional user', role } } }));
  await page.route('**/api/pharmacies?*', route => route.fulfill({ json: { pharmacies: [pharmacy, { ...pharmacy, _id: medicineId, name: 'Suspended pharmacy', approvalStatus: 'suspended' }], pagination: { page: 1, totalPages: 1 } } }));
  await page.route('**/api/reports/*?*', route => {
    const type = new URL(route.request().url()).pathname.split('/').at(-1);
    return route.fulfill({ json: type === 'inventory' ? stock : report(type, role === 'doctor' ? 'own_doctor_records' : 'hospital_administration') });
  });
  return unexpected;
}
async function generate(page) {
  await page.getByLabel('From date (Kabul)').fill(period.from);
  await page.getByLabel('To date (Kabul)').fill(period.to);
  await page.getByRole('button', { name: 'Generate report', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Displayed report', exact: true })).toBeVisible();
}

test('date validation rejects impossible dates and reversed or oversized inclusive periods', () => {
  expect(validReportDate('2026-02-30')).toBe(false); expect(validReportDate('2026-02-29')).toBe(false);
  expect(validReportDate('2028-02-29')).toBe(true);
  expect(validReportPeriod('2026-01-01', '2026-03-31')).toBe(true);
  expect(validReportPeriod('2026-01-01', '2026-04-01')).toBe(false);
  expect(validReportPeriod('2026-12-15', '2026-12-01')).toBe(false);
});

test('Kabul defaults ignore browser timezone and no report is requested until Generate', async ({ page }) => {
  const unexpected = await setup(page); let reads = 0;
  await page.clock.install({ time: new Date('2026-12-14T20:30:00Z') });
  await page.route('**/api/reports/*?*', route => { reads++; return route.fulfill({ json: report() }); });
  await page.goto('/reports'); await expect(page.getByLabel('From date (Kabul)')).toHaveValue('2026-11-16');
  await expect(page.getByLabel('To date (Kabul)')).toHaveValue('2026-12-15'); expect(reads).toBe(0);
  await page.getByLabel('From date (Kabul)').fill('2026-01-01');
  await page.getByRole('button', { name: 'Generate report', exact: true }).click();
  await expect(page.getByText('Choose an ordered inclusive period of 1 to 90 days.')).toBeVisible(); expect(reads).toBe(0);
  expect(unexpected).toEqual([]);
});

test('appointment aggregate charts and rows use explicit dates without scope identifiers', async ({ page }, testInfo) => {
  const unexpected = await setup(page); const queries = [];
  await page.route('**/api/reports/appointments?*', route => { expect(route.request().headers().authorization).toBe('Bearer fictional-token'); queries.push(Object.fromEntries(new URL(route.request().url()).searchParams)); return route.fulfill({ json: report() }); });
  await page.goto('/reports'); await generate(page);
  expect(queries).toEqual([{ from: period.from, to: period.to, format: 'json' }]);
  await expect(page.getByRole('heading', { name: 'Counts by status', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Daily totals chart' }).locator('li[title="2026-12-01: 3"]')).toHaveCount(1);
  await expect(page.getByRole('table')).toContainText('Completed');
  await expect(page.getByText('Hospital administration', { exact: true })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('reports-desktop.png'), fullPage: true });
  expect(unexpected).toEqual([]);
});

for (const [role, expected] of [
  ['hospital_admin', ['Appointment report', 'Prescription report', 'Historical safety check report', 'Inventory report']],
  ['doctor', ['Appointment report', 'Prescription report', 'Historical safety check report']],
  ['receptionist', ['Appointment report']], ['hospital_pharmacist', ['Inventory report']], ['external_pharmacist', ['Inventory report']],
]) test(role + ' sees only allowed report types', async ({ page }) => {
  const unexpected = await setup(page, role); await page.goto('/reports');
  await expect(page.getByLabel('Report type').locator('option')).toHaveText(expected);
  if (role === 'doctor') { await generate(page); await expect(page.getByText('Your own doctor records', { exact: true })).toBeVisible(); }
  expect(unexpected).toEqual([]);
});

test('patient cannot open Reports or issue report API requests', async ({ page }) => {
  const unexpected = await setup(page, 'patient'); let reads = 0;
  await page.route('**/api/reports/*?*', route => { reads++; return route.fulfill({ status: 403, json: {} }); });
  await page.goto('/reports'); await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
  await expect(page.locator('#app-sidebar').getByRole('link', { name: 'Reports', exact: true })).toHaveCount(0);
  expect(reads).toBe(0); expect(unexpected).toEqual([]);
});

for (const type of ['prescriptions', 'safety-checks']) test(type + ' retains academic and historical semantics', async ({ page }) => {
  await setup(page, 'doctor'); await page.goto('/reports'); await page.getByLabel('Report type').selectOption(type); await generate(page);
  if (type === 'safety-checks') {
    await expect(page.getByText('Historical check attempts', { exact: true })).toBeVisible();
    await expect(page.getByText('Historical simulated check attempts, not unique prescriptions or current safety. Unsuitable for actual patient care.')).toBeVisible();
  } else {
    await expect(page.getByText('Counts include signed academic simulations, cancelled signed prescriptions and legacy records. They do not establish clinical authorization.')).toBeVisible();
    await expect(page.getByRole('table')).toContainText('Signed academic record');
  }
});

test('empty reports show zero totals without invented chart rows', async ({ page }) => {
  await setup(page); const empty = report(); empty.report.total = 0; empty.report.rows = []; empty.report.byStatus = { scheduled: 0, other: 0 };
  await page.route('**/api/reports/appointments?*', route => route.fulfill({ json: empty }));
  await page.goto('/reports'); await generate(page); await expect(page.getByText('No records in this report.')).toHaveCount(2);
  await expect(page.locator('dl > div').filter({ has: page.locator('dt').getByText('Total records', { exact: true }) }).locator('dd').first()).toHaveText('0');
  await expect(page.getByRole('table')).toHaveCount(0);
});

test('table paging uses returned rows and does not request unsupported API pagination', async ({ page }) => {
  await setup(page); let reads = 0; const data = report(); data.report.rows = [];
  for (let day = 1; day <= 30; day++) data.report.rows.push({ date: '2026-12-' + String(day).padStart(2, '0'), status: 'completed', count: day });
  data.report.period = { ...period, from: '2026-12-01', to: '2026-12-30', days: 30 };
  await page.route('**/api/reports/appointments?*', route => { reads++; return route.fulfill({ json: data }); });
  await page.goto('/reports'); await generate(page); await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(25);
  await page.getByRole('button', { name: 'Next rows' }).click(); await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(5);
  expect(reads).toBe(1);
});

test('CSV downloads server bytes with applied filters and is disabled for edited filters', async ({ page }) => {
  const unexpected = await setup(page); const queries = [];
  const csv = 'row_type,report_type,scope,mode,notice,date,status,count\r\nsummary,appointments,hospital_administration,not_applicable,"",,all,4\r\n';
  await page.route('**/api/reports/appointments?*', route => { const params = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(params); return params.format === 'csv' ? route.fulfill({ contentType: 'text/csv; charset=utf-8', body: csv }) : route.fulfill({ json: report() }); });
  await page.goto('/reports'); await generate(page);
  await page.getByLabel('To date (Kabul)').fill('2026-12-16');
  await expect(page.getByRole('button', { name: 'Download CSV', exact: true })).toBeDisabled();
  await expect(page.locator('main').getByRole('status')).toContainText('Filters changed.');
  await page.getByLabel('To date (Kabul)').fill(period.to);
  await expect(page.getByRole('button', { name: 'Download CSV', exact: true })).toBeEnabled();
  const downloadPromise = page.waitForEvent('download'); await page.getByRole('button', { name: 'Download CSV', exact: true }).click(); const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('appointments-2026-12-01-2026-12-15.csv');
  expect(await fs.readFile(await download.path(), 'utf8')).toBe(csv);
  expect(queries).toEqual([{ from: period.from, to: period.to, format: 'json' }, { from: period.from, to: period.to, format: 'csv' }]);
  await expect(page.locator('main').getByRole('status')).toContainText('fresh server report'); expect(unexpected).toEqual([]);
});

for (const role of ['hospital_admin', 'hospital_pharmacist', 'external_pharmacist']) test(role + ' inventory uses only pharmacy scope with no historical dates or medicine lookups', async ({ page }) => {
  const unexpected = await setup(page, role); const queries = [];
  await page.route('**/api/reports/inventory?*', route => { queries.push(Object.fromEntries(new URL(route.request().url()).searchParams)); return route.fulfill({ json: stock }); });
  await page.goto('/reports'); await page.getByLabel('Report type').selectOption('inventory');
  await expect(page.getByLabel('From date (Kabul)')).toHaveCount(0);
  await expect(page.getByRole('option', { name: /Suspended pharmacy/ })).toHaveCount(0);
  await page.getByLabel('Choose pharmacy', { exact: true }).selectOption(pharmacyId);
  await page.getByRole('button', { name: 'Generate report', exact: true }).click();
  await expect(page.getByRole('table')).toContainText(medicineId);
  await expect(page.getByText('Your authorized pharmacy', { exact: true })).toBeVisible();
  expect(queries).toEqual([{ pharmacyId, format: 'json' }]);
  await expect(page.getByText('Current stock snapshot only; not a historical balance. Unexpired units do not establish medicine eligibility or clinical safety. Academic simulated inventory.')).toBeVisible();
  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })); expect(storage).not.toContain(medicineId);
  expect(unexpected).toEqual([]);
});

test('inventory CSV sends no date range and preserves server medicine IDs', async ({ page }) => {
  await setup(page, 'external_pharmacist'); let query;
  const csv = 'medicine_id,batches,total_units,usable_units,expired_units\r\n' + medicineId + ',2,30,20,10\r\n';
  await page.route('**/api/reports/inventory?*', route => { query = Object.fromEntries(new URL(route.request().url()).searchParams); return query.format === 'csv' ? route.fulfill({ contentType: 'text/csv', body: csv }) : route.fulfill({ json: stock }); });
  await page.goto('/reports'); await page.getByLabel('Choose pharmacy', { exact: true }).selectOption(pharmacyId);
  await page.getByRole('button', { name: 'Generate report', exact: true }).click(); await expect(page.getByRole('table')).toBeVisible();
  const waiting = page.waitForEvent('download'); await page.getByRole('button', { name: 'Download CSV', exact: true }).click(); const download = await waiting;
  expect(await fs.readFile(await download.path(), 'utf8')).toBe(csv); expect(query).toEqual({ pharmacyId, format: 'csv' });
});

for (const status of [403, 404, 409, 500]) test('report failure ' + status + ' hides stale data and supports a fresh request', async ({ page }) => {
  await setup(page); let failed = false;
  await page.route('**/api/reports/appointments?*', route => failed ? route.fulfill({ status, json: {} }) : route.fulfill({ json: report() }));
  await page.goto('/reports'); await generate(page); failed = true;
  await page.getByRole('button', { name: 'Generate report', exact: true }).click(); await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Displayed report' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download CSV', exact: true })).toBeDisabled();
  failed = false; await page.getByRole('button', { name: 'Generate report', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Displayed report' })).toBeVisible();
});

test('failed audit export and non-CSV responses never start a download; 403 clears the displayed report', async ({ page }) => {
  await setup(page); let csvStatus = 500; const downloads = [];
  page.on('download', download => downloads.push(download));
  await page.route('**/api/reports/appointments?*', route => new URL(route.request().url()).searchParams.get('format') === 'csv' ? route.fulfill({ status: csvStatus, json: {} }) : route.fulfill({ json: report() }));
  await page.goto('/reports'); await generate(page);
  for (const status of [500, 200, 403]) { csvStatus = status; await page.getByRole('button', { name: 'Download CSV', exact: true }).click(); await expect(page.getByRole('alert')).toBeVisible(); }
  expect(downloads).toHaveLength(0); await expect(page.getByRole('heading', { name: 'Displayed report' })).toHaveCount(0);
});

test('expired report session redirects to login', async ({ page }) => {
  await setup(page); await page.route('**/api/reports/appointments?*', route => route.fulfill({ status: 401, json: {} }));
  await page.goto('/reports'); await page.getByRole('button', { name: 'Generate report', exact: true }).click(); await expect(page).toHaveURL(/\/login$/);
});

for (const language of ['ps', 'fa']) test(language + ' report chart and table fit mobile with fixed LTR layout', async ({ page }, testInfo) => {
  await setup(page, 'hospital_admin', language); await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/reports'); await page.getByRole('button', { name: translations[language]['Generate report'], exact: true }).click();
  await expect(page.getByRole('heading', { name: translations[language]['Displayed report'], exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: testInfo.outputPath('reports-' + language + '-mobile.png'), fullPage: true });
});
