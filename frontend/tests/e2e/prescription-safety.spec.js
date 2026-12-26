import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

// یوازې خیالي ځوابونه کاروو؛ اصلي database نه بدلوو.
const doctorId = '507f1f77bcf86cd799439011';
const rxId = '607f1f77bcf86cd799439022';
const checkId = '707f1f77bcf86cd799439033';
const patientId = '807f1f77bcf86cd799439044';
const base = '/api/prescriptions/' + rxId;
const rx = { _id: rxId, doctor: { _id: doctorId, name: 'Fictional doctor' }, patient: { _id: patientId, name: 'Fictional patient' }, appointment: patientId, format: 'catalog_v1', status: 'draft', revision: 3, diagnosis: 'Fictional diagnosis', medicines: [], updatedAt: '2026-12-13T04:00:00Z' };
const evidence = {
  _id: checkId, revision: 3, checkedBy: doctorId, checkedAt: '2026-12-13T04:00:00Z', status: 'warning', coverageComplete: false,
  mode: 'simulated', source: 'academic_demo_manual', sourceVersion: '1', algorithmVersion: 'academic_safety_v1',
  notice: 'Simulated safety check; unsuitable for actual patient care.', contentHash: 'a'.repeat(64), inputHash: 'b'.repeat(64),
  allergy: { status: 'warning', findings: [{ medicineName: 'Fictional Medicine', ingredientName: 'Fictional Ingredient A', substance: 'Fictional substance', reaction: 'Fictional reaction', kind: 'allergy', verificationStatus: 'unconfirmed', allergyId: patientId }], coverage: { complete: false, allergyReportsChecked: 2, issues: [{ code: 'unmapped_allergy', allergyId: patientId }] } },
  interaction: { status: 'warning', findings: [{ ingredientNames: ['Fictional Ingredient A', 'Fictional Ingredient B'], ruleId: patientId }], coverage: { complete: false, coveredPairCount: 1, pairCount: 3, issues: [{ code: 'uncovered_ingredient_pairs', count: 2 }] } },
};
function result(check = evidence, state = 'incomplete', reasons = ['incomplete_coverage']) { return { safetyCheck: check, freshness: { state, reasons }, usableForSigning: false }; }
async function setup(page, { role = 'doctor', prescription = rx, language = 'en', theme = 'light' } = {}) {
  const user = { id: doctorId, name: 'Fictional user', email: 'user@example.test', role };
  await page.addInitScript(({ language, theme }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme }));
  }, { language, theme });
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user } }));
  await page.route('**' + base, route => route.fulfill({ json: { prescription } }));
  await page.route('**' + base + '/safety-checks/latest', route => route.fulfill({ status: 404, json: { message: 'Safety check not found' } }));
  await page.route('**' + base + '/signature', route => route.fulfill({ status: 503, json: {} }));
}
async function open(page) {
  await page.goto('/prescriptions/' + rxId);
  await expect(page.getByRole('heading', { name: 'Prescription safety check', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Run new simulated check', exact: true })).toBeEnabled();
}

test('empty latest, single pending POST, immutable warning evidence and coverage are shown', async ({ page }, testInfo) => {
  await setup(page);
  await open(page);
  await expect(page.getByText('No saved safety check yet. Run a new simulated check for this draft.')).toBeVisible();
  let release;
  let writes = 0;
  await page.route('**' + base + '/check-safety', async route => {
    writes++;
    expect(route.request().method()).toBe('POST');
    expect(route.request().headers().authorization).toBe('Bearer fictional-token');
    expect(route.request().postDataJSON()).toEqual({ revision: 3 });
    expect(new URL(route.request().url()).search).toBe('');
    await new Promise(resolve => { release = resolve; });
    await route.fulfill({ status: 201, json: result() });
  });
  await page.getByRole('button', { name: 'Run new simulated check', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Read latest check', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Run new simulated check', exact: true })).toBeDisabled();
  await expect.poll(() => Boolean(release)).toBe(true);
  release();
  await expect(page.getByText('Simulated ingredient match', { exact: true })).toBeVisible();
  await expect(page.getByText('Fictional substance · Fictional reaction', { exact: true })).toBeVisible();
  await expect(page.getByText('Simulated ingredient pair warning', { exact: true })).toBeVisible();
  await expect(page.getByText('1 of 3 ingredient pairs covered')).toBeVisible();
  await expect(page.getByText('Affected count: 2')).toBeVisible();
  await expect(page.getByText('An allergy report has no ingredient mapping.')).toBeVisible();
  await page.getByText('Saved evidence metadata', { exact: true }).click();
  await expect(page.getByText('Content hash: ' + 'a'.repeat(64))).toBeVisible();
  await page.getByRole('region', { name: 'Prescription safety check' }).screenshot({ path: testInfo.outputPath('safety-desktop.png') });
  expect(writes).toBe(1);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('Fictional substance');
});

test('latest read updates freshness and saved-ID lookup preserves old revision without changing prescription', async ({ page }) => {
  await setup(page);
  let reads = 0;
  await page.route('**' + base + '/safety-checks/latest', route => {
    reads++;
    expect(route.request().method()).toBe('GET');
    expect(route.request().postData()).toBe(null);
    return route.fulfill({ json: result(evidence, 'stale', ['revision_changed', 'prescription_content_changed', 'safety_inputs_changed', 'catalog_snapshots_outdated', 'algorithm_changed']) });
  });
  await open(page);
  await expect(page.getByText('Outdated evidence', { exact: true })).toBeVisible();
  await expect(page.getByText('Refresh medicine snapshots in the draft before checking again.')).toBeVisible();
  await page.getByRole('button', { name: 'Read latest check', exact: true }).click();
  await expect.poll(() => reads).toBe(2);
  await expect(page.getByRole('button', { name: 'Read saved check', exact: true })).toBeEnabled();
  await page.getByLabel('Saved safety check ID', { exact: true }).fill('invalid');
  await page.getByRole('button', { name: 'Read saved check', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Enter a valid 24-character safety check ID.');
  await page.route('**' + base + '/safety-checks/' + checkId, route => route.fulfill({ json: result({ ...evidence, revision: 1 }, 'stale', ['revision_changed']) }));
  await page.getByLabel('Saved safety check ID', { exact: true }).fill(checkId);
  await page.getByRole('button', { name: 'Read saved check', exact: true }).click();
  await expect(page.getByText('Checked revision', { exact: true }).locator('..')).toContainText('1');
  await expect(page.getByText('Draft revision', { exact: true }).locator('..')).toContainText('3');
});

for (const status of [400, 403, 404, 409, 500]) {
  test('failed safety write ' + status + ' clears previous evidence and allows explicit recovery', async ({ page }) => {
    await setup(page);
    await page.route('**' + base + '/safety-checks/latest', route => route.fulfill({ json: result() }));
    await open(page);
    await expect(page.getByText('Simulated ingredient match', { exact: true })).toBeVisible();
    let writes = 0;
    await page.route('**' + base + '/check-safety', route => { writes++; return route.fulfill({ status, json: { message: 'Fictional failure' } }); });
    await page.getByRole('button', { name: 'Run new simulated check', exact: true }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByText('Simulated ingredient match', { exact: true })).toHaveCount(0);
    expect(writes).toBe(1);
    await page.getByRole('button', { name: 'Read latest check', exact: true }).click();
    await expect(page.getByText('Simulated ingredient match', { exact: true })).toBeVisible();
  });
}

test('read failures, absent patient and missing saved ID are not treated as an empty check', async ({ page }) => {
  await setup(page);
  await page.route('**' + base + '/safety-checks/latest', route => route.fulfill({ status: 404, json: { message: 'Patient record not found' } }));
  await open(page);
  await expect(page.getByRole('alert')).toContainText('unavailable');
  await expect(page.getByText('No saved safety check yet.', { exact: false })).toHaveCount(0);
  await page.route('**' + base + '/safety-checks/' + checkId, route => route.fulfill({ status: 404, json: { message: 'Safety check not found' } }));
  await page.getByLabel('Saved safety check ID', { exact: true }).fill(checkId);
  await page.getByRole('button', { name: 'Read saved check', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('unavailable');
  await page.route('**' + base + '/safety-checks/latest', route => route.fulfill({ status: 503, json: {} }));
  await page.getByRole('button', { name: 'Read latest check', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Unable to complete');
  await page.route('**' + base + '/safety-checks/latest', route => route.fulfill({ json: result() }));
  await page.getByRole('button', { name: 'Read latest check', exact: true }).click();
  await expect(page.getByText('Simulated ingredient match', { exact: true })).toBeVisible();
});

for (const status of ['clear', 'unknown']) {
  test(status + ' keeps demonstration limitations and missing-data reasons visible', async ({ page }) => {
    await setup(page);
    const check = structuredClone(evidence);
    check.status = status;
    for (const kind of ['allergy', 'interaction']) {
      check[kind].status = status;
      check[kind].findings = [];
      check[kind].coverage.complete = status === 'clear';
      check[kind].coverage.issues = status === 'clear' ? [] : [{ code: 'no_active_allergy_reports' }];
    }
    await page.route('**' + base + '/safety-checks/latest', route => route.fulfill({ json: result(check, status === 'clear' ? 'current' : 'incomplete', []) }));
    await open(page);
    await expect(page.getByText('Clear does not establish clinical safety', { exact: false })).toBeVisible();
    await expect(page.getByText('No findings were returned; review coverage and limitations.')).toHaveCount(2);
    await expect(page.getByRole('region', { name: 'Prescription safety check' }).getByRole('button', { name: /sign|dispense/i })).toHaveCount(0);
    if (status === 'unknown') await expect(page.getByText('No active allergy reports are available; this does not mean no allergies.')).toHaveCount(2);
    else await expect(page.getByText('Current at last read', { exact: true })).toBeVisible();
  });
}

for (const scenario of ['admin', 'other doctor', 'signed', 'legacy']) {
  test(scenario + ' has no safety controls or safety API calls', async ({ page }) => {
    let prescription = rx;
    let role = 'doctor';
    if (scenario === 'admin') role = 'hospital_admin';
    if (scenario === 'other doctor') prescription = { ...rx, doctor: { _id: patientId } };
    if (scenario === 'signed') prescription = { ...rx, status: 'signed' };
    if (scenario === 'legacy') prescription = { ...rx, format: undefined };
    await setup(page, { role, prescription });
    const safetyRequests = [];
    page.on('request', request => { if (/safety-checks|check-safety/.test(request.url())) safetyRequests.push(request.url()); });
    await page.goto('/prescriptions/' + rxId);
    await expect(page.getByRole('heading', { name: 'Prescription details', exact: true })).toBeVisible();
    await expect(page.getByText('Fictional diagnosis', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Prescription safety check', exact: true })).toHaveCount(0);
    expect(safetyRequests).toEqual([]);
  });
}

test('expired write clears session and protected safety evidence', async ({ page }) => {
  await setup(page);
  await open(page);
  await page.route('**' + base + '/check-safety', route => route.fulfill({ status: 401, json: {} }));
  await page.getByRole('button', { name: 'Run new simulated check', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe(null);
});

for (const language of ['ps', 'fa']) {
  test(language + ' dark mobile keeps LTR placement and original findings', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setup(page, { language, theme: 'dark' });
    await page.route('**' + base + '/safety-checks/latest', route => route.fulfill({ json: result() }));
    await page.goto('/prescriptions/' + rxId);
    const panel = page.getByRole('region', { name: translations[language]['Prescription safety check'] });
    await expect(panel.getByText('Fictional Medicine · Fictional Ingredient A', { exact: true })).toBeVisible();
    expect(await panel.evaluate(element => getComputedStyle(element).direction)).toBe('ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await panel.screenshot({ path: testInfo.outputPath('safety-' + language + '-mobile.png') });
  });
}
