import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

// خیالي ځوابونه دي؛ اصلي database او اصلي پاسورډ نه کاروو.
const doctorId = '507f1f77bcf86cd799439011';
const rxId = '607f1f77bcf86cd799439022';
const checkId = '707f1f77bcf86cd799439033';
const medicineId = '807f1f77bcf86cd799439044';
const secondId = '907f1f77bcf86cd799439055';
const base = '/api/prescriptions/' + rxId;
const line = { medicine: medicineId, name: 'Fictional Medicine A', strength: '10 demo units', code: 'DEMO-A', form: 'tablet', catalogVersion: 1, ingredients: [], dosage: 'Fictional dose', frequency: 'Fictional frequency', duration: 'Fictional duration' };
const rx = { _id: rxId, doctor: { _id: doctorId, name: 'Fictional Doctor' }, patient: { _id: secondId, name: 'Fictional Patient' }, appointment: checkId, format: 'catalog_v1', status: 'draft', revision: 3, diagnosis: 'Fictional diagnosis', medicines: [line, { ...line, medicine: secondId, name: 'Fictional Medicine B' }], updatedAt: '2026-12-13T05:00:00Z' };
const check = { _id: checkId, mode: 'simulated', revision: 3, status: 'clear', coverageComplete: true, checkedAt: '2026-12-13T05:00:00Z', allergy: { status: 'clear', findings: [], coverage: { complete: true, allergyReportsChecked: 1, issues: [] } }, interaction: { status: 'clear', findings: [], coverage: { complete: true, pairCount: 1, coveredPairCount: 1, issues: [] } } };
const signature = { algorithm: 'HMAC-SHA256', keyId: 'academic_hmac_v1', payload: { mode: 'simulated', notice: 'Academic simulated approval; unsuitable for actual patient care.', signedAt: '2026-12-13T05:30:00Z', signedBy: doctorId, contentHash: 'a'.repeat(64), contentSnapshot: { revision: 3, medicines: rx.medicines }, patientSnapshot: { name: 'Snapshot Patient' }, doctorSnapshot: { name: 'Snapshot Doctor', registrationNumber: 'FICTIONAL-001' }, safetyEvidence: { id: checkId, checkedAt: '2026-12-13T05:00:00Z' }, dispensePlan: [{ medicine: medicineId, quantity: 10 }, { medicine: secondId, quantity: 20 }] } };
function safety(override = {}, freshness = 'current') { return { safetyCheck: { ...check, ...override }, freshness: { state: freshness, reasons: [] }, usableForSigning: false }; }
function verified(extra = {}) { return { verification: { integrity: 'valid', mode: 'simulated', usableForClinicalCare: false }, signature, cancellation: null, corrections: [], ...extra }; }
async function setup(page, { role = 'doctor', prescription = rx, language = 'en', theme = 'light' } = {}) {
  await page.addInitScript(({ language, theme }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme }));
  }, { language, theme });
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: doctorId, name: 'Fictional Doctor', role } } }));
  await page.route('**' + base, route => route.fulfill({ json: { prescription } }));
  await page.route('**' + base + '/safety-checks/latest', route => route.fulfill({ json: safety() }));
  await page.route('**' + base + '/signature', route => route.fulfill({ json: verified() }));
}
async function open(page) {
  await page.goto('/prescriptions/' + rxId);
  await expect(page.getByRole('button', { name: 'Sign academic prescription', exact: true })).toBeVisible();
}
async function fill(page) {
  await page.getByLabel('Total stock units for medicine 1', { exact: true }).fill('10');
  await page.getByLabel('Total stock units for medicine 2', { exact: true }).fill('20');
  await page.getByLabel('I acknowledge this approval is an academic simulation, unsuitable for actual patient care.', { exact: true }).check();
  await page.getByLabel('Confirm current password', { exact: true }).fill('FictionalPassword123!');
}

test('validated signing sends only ordered quantities, revision, check, password and explicit consent; then verifies fresh signed details', async ({ page }, testInfo) => {
  await setup(page);
  await open(page);
  let writes = 0;
  let finish;
  await page.route('**' + base + '/sign', async route => {
    writes++;
    expect(route.request().headers().authorization).toBe('Bearer fictional-token');
    expect(route.request().postDataJSON()).toEqual({ revision: 3, safetyCheckId: checkId, password: 'FictionalPassword123!', mode: 'simulated', acknowledgeSimulation: true, dispensePlan: [{ medicineId, quantity: 10 }, { medicineId: secondId, quantity: 20 }] });
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({ json: { prescription: { ...rx, status: 'signed', patient: secondId, doctor: doctorId } } });
  });
  await page.getByRole('button', { name: 'Sign academic prescription', exact: true }).click();
  await expect(page.getByText('Enter a whole quantity from 1 to 1000000.')).toHaveCount(2);
  await expect(page.getByText('Acknowledge the academic simulation before signing.')).toBeVisible();
  await expect(page.getByText('Enter your password.')).toBeVisible();
  expect(writes).toBe(0);
  await fill(page);
  await page.getByRole('button', { name: 'Sign academic prescription', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Signing…', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Refresh details', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Read latest check', exact: true })).toBeDisabled();
  await expect.poll(() => Boolean(finish)).toBe(true);
  await page.route('**' + base, route => route.fulfill({ json: { prescription: { ...rx, status: 'signed' } } }));
  finish();
  await expect(page.getByText('Prescription signed for academic simulation only.')).toBeVisible();
  await expect(page.getByText('Stored content integrity verified — academic simulation only')).toBeVisible();
  await expect(page.getByText('Snapshot Patient', { exact: true })).toBeVisible();
  await expect(page.getByText('10 stock units', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit prescription draft', exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Confirm current password', { exact: true })).toHaveCount(0);
  expect(writes).toBe(1);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('FictionalPassword');
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('signature-desktop.png'), fullPage: true });
});

test('fractional, zero, excessive quantities and long UTF8 passwords do not reach the server', async ({ page }) => {
  await setup(page);
  await open(page);
  await fill(page);
  let writes = 0;
  page.on('request', request => { if (request.url().endsWith('/sign')) writes++; });
  for (const quantity of ['0', '1.5', '1000001']) {
    await page.getByLabel('Total stock units for medicine 1', { exact: true }).fill(quantity);
    await page.getByRole('button', { name: 'Sign academic prescription', exact: true }).click();
    await expect(page.getByText('Enter a whole quantity from 1 to 1000000.')).toBeVisible();
  }
  await page.getByLabel('Total stock units for medicine 1', { exact: true }).fill('1');
  await page.getByLabel('Confirm current password', { exact: true }).fill('ع'.repeat(37));
  await page.getByRole('button', { name: 'Sign academic prescription', exact: true }).click();
  await expect(page.getByText('Password must be at most 72 UTF-8 bytes.')).toBeVisible();
  expect(writes).toBe(0);
});

for (const scenario of ['warning', 'unknown', 'stale', 'incomplete', 'wrong revision']) {
  test(scenario + ' evidence never opens signing controls', async ({ page }) => {
    await setup(page);
    let override = {};
    let freshness = 'current';
    if (scenario === 'warning' || scenario === 'unknown') override = { status: scenario };
    if (scenario === 'stale' || scenario === 'incomplete') freshness = scenario;
    if (scenario === 'wrong revision') override = { revision: 2 };
    await page.route('**' + base + '/safety-checks/latest', route => route.fulfill({ json: safety(override, freshness) }));
    await page.goto('/prescriptions/' + rxId);
    await expect(page.getByText('Academic signing requires a current, complete clear simulated check for this revision. Warnings and unknown results cannot be overridden.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign academic prescription', exact: true })).toHaveCount(0);
  });
}

test('wrong approval password retains login, clears password and preserves manually entered quantities', async ({ page }) => {
  await setup(page);
  await open(page);
  await fill(page);
  await page.route('**' + base + '/sign', route => route.fulfill({ status: 401, json: { message: 'Approval password is incorrect' } }));
  await page.getByRole('button', { name: 'Sign academic prescription', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Approval password is incorrect. Enter it again.');
  await expect(page.getByLabel('Confirm current password', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('Total stock units for medicine 2', { exact: true })).toHaveValue('20');
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe('fictional-token');
  await page.getByRole('button', { name: 'Read latest check', exact: true }).click();
  await expect(page.getByLabel('Confirm current password', { exact: true })).toBeVisible();
});

for (const status of [400, 403, 404, 409, 429, 503, 500]) {
  test('sign failure ' + status + ' clears password, keeps quantities and never retries automatically', async ({ page }) => {
    await setup(page);
    await open(page);
    await fill(page);
    let writes = 0;
    await page.route('**' + base + '/sign', route => { writes++; return route.fulfill({ status, json: {} }); });
    await page.getByRole('button', { name: 'Sign academic prescription', exact: true }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByLabel('Confirm current password', { exact: true })).toHaveValue('');
    await expect(page.getByLabel('Total stock units for medicine 1', { exact: true })).toHaveValue('10');
    expect(writes).toBe(1);
    await expect(page.getByRole('button', { name: 'Refresh details', exact: true })).toBeEnabled();
  });
}

test('expired sign session still logs out; approval message on another endpoint cannot bypass expiry', async ({ page }) => {
  await setup(page);
  await open(page);
  await fill(page);
  await page.route('**' + base + '/sign', route => route.fulfill({ status: 401, json: { message: 'Session expired' } }));
  await page.getByRole('button', { name: 'Sign academic prescription', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe(null);
  await setup(page, { prescription: { ...rx, status: 'signed' } });
  await page.route('**' + base + '/signature', route => route.fulfill({ status: 401, json: { message: 'Approval password is incorrect' } }));
  await page.goto('/prescriptions/' + rxId);
  await expect(page).toHaveURL(/\/login$/);
});

for (const role of ['doctor', 'hospital_admin']) {
  test(role + ' verifies signed snapshots and reads cancellation and correction without write controls', async ({ page }) => {
    await setup(page, { role, prescription: { ...rx, status: 'signed' } });
    await page.route('**' + base + '/signature', route => {
      expect(route.request().method()).toBe('GET');
      expect(route.request().postData()).toBe(null);
      return route.fulfill({ json: verified({ cancellation: { reason: 'Fictional cancellation', createdAt: '2026-12-13T06:00:00Z' }, corrections: [{ _id: medicineId, original: rxId, replacement: secondId, reason: 'Fictional correction' }] }) });
    });
    await page.goto('/prescriptions/' + rxId);
    await expect(page.getByText('This prescription has been cancelled.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Replacement prescription', exact: true })).toHaveAttribute('href', '/prescriptions/' + secondId);
    await expect(page.getByText('Snapshot Doctor · FICTIONAL-001', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign academic prescription', exact: true })).toHaveCount(0);
    await page.getByText('Verified signature metadata', { exact: true }).click();
    await expect(page.getByText('HMAC-SHA256 · academic_hmac_v1', { exact: true })).toBeVisible();
  });
}

test('verification refresh clears earlier verified evidence on invalid, unavailable, missing and failed responses', async ({ page }) => {
  await setup(page, { prescription: { ...rx, status: 'signed' } });
  await page.goto('/prescriptions/' + rxId);
  await expect(page.getByText('Stored content integrity verified — academic simulation only')).toBeVisible();
  for (const status of [409, 503, 404, 403, 500, 200]) {
    await page.route('**' + base + '/signature', route => route.fulfill({ status, json: verified({ verification: { integrity: 'invalid' } }) }));
    await page.getByRole('button', { name: 'Verify signature again', exact: true }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByText('Snapshot Patient', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Stored content integrity verified — academic simulation only')).toHaveCount(0);
  }
  await page.route('**' + base + '/signature', route => route.fulfill({ json: verified({ signature: { ...signature, payload: { ...signature.payload, dispensePlan: undefined } } }) }));
  await page.getByRole('button', { name: 'Verify signature again', exact: true }).click();
  await expect(page.getByText('This older signature has no quantity plan; it cannot be used for pharmacy transmission.')).toBeVisible();
});

for (const language of ['ps', 'fa']) {
  test(language + ' signing form keeps values and LTR placement on dark mobile', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setup(page, { language, theme: 'dark' });
    await page.goto('/prescriptions/' + rxId);
    const title = translations[language]['Academic prescription signing'];
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    const field = page.getByLabel(translations[language]['Total stock units for medicine {number}'].replace('{number}', '1'), { exact: true });
    await field.fill('12');
    await expect(field).toHaveValue('12');
    expect(await field.evaluate(element => getComputedStyle(element).direction)).toBe('ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath('signing-' + language + '-mobile.png'), fullPage: true });
  });
}
