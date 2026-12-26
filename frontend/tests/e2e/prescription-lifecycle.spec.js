import { test, expect, isWorkspaceBackgroundRequest } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

// خیالي API ځوابونه؛ د کاروونکي database نه بدلوو.
const doctorId = '507f1f77bcf86cd799439011';
const rxId = '607f1f77bcf86cd799439022';
const patientId = '707f1f77bcf86cd799439033';
const visitId = '807f1f77bcf86cd799439044';
const replacementId = '907f1f77bcf86cd799439055';
const medicineId = 'a07f1f77bcf86cd799439066';
const base = '/api/prescriptions/' + rxId;
const rx = { _id: rxId, doctor: { _id: doctorId, name: 'Fictional Doctor' }, patient: { _id: patientId, name: 'Fictional Patient' }, appointment: visitId, format: 'catalog_v1', status: 'signed', revision: 3, diagnosis: 'Fictional diagnosis', medicines: [{ medicine: medicineId, name: 'Fictional Medicine', strength: '10 demo units', code: 'DEMO', form: 'tablet', ingredients: [], dosage: 'Fictional dose', frequency: 'Fictional frequency', duration: 'Fictional duration', catalogVersion: 1 }], updatedAt: '2026-12-13T05:00:00Z' };
const visit = { _id: visitId, patient: rx.patient, doctor: rx.doctor, status: 'in_progress', startAt: '2026-01-01T05:00:00Z' };
const signature = { algorithm: 'HMAC-SHA256', keyId: 'academic_hmac_v1', payload: { contentSnapshot: { revision: 3, medicines: rx.medicines }, patientSnapshot: { id: patientId, name: 'Snapshot Patient' }, doctorSnapshot: { name: 'Snapshot Doctor' }, safetyEvidence: { id: visitId, checkedAt: '2026-12-13T04:00:00Z' }, signedAt: '2026-12-13T05:00:00Z', dispensePlan: [{ medicine: medicineId, quantity: 10 }] } };
function verified(extra = {}) {
  if (extra.cancellation && !extra.cancellation.createdAt) extra.cancellation.createdAt = '2026-12-13T06:00:00Z';
  return { verification: { integrity: 'valid', mode: 'simulated', usableForClinicalCare: false }, signature, cancellation: null, corrections: [], ...extra };
}
function visits(records = [visit], page = 1, totalPages = 1) { return { appointments: records, pagination: { page, totalPages, total: records.length } }; }
async function setup(page, { role = 'doctor', prescription = rx, evidence = verified(), language = 'en', theme = 'light' } = {}) {
  await page.addInitScript(({ language, theme }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme }));
  }, { language, theme });
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: doctorId, role, name: 'Fictional Doctor' } } }));
  await page.route('**' + base, route => route.fulfill({ json: { prescription } }));
  await page.route('**' + base + '/signature', route => route.fulfill({ json: evidence }));
  await page.route('**' + base + '/safety-checks/latest', route => route.fulfill({ status: 404, json: { message: 'Safety check not found' } }));
  await page.route('**/api/appointments?*', route => route.fulfill({ json: visits() }));
  await page.route('**/api/prescriptions/' + replacementId, route => route.fulfill({ json: { prescription: { ...rx, _id: replacementId, status: 'draft', revision: 1 } } }));
  await page.route('**/api/prescriptions/' + replacementId + '/safety-checks/latest', route => route.fulfill({ status: 404, json: { message: 'Safety check not found' } }));
}
async function open(page, action = 'cancel') {
  await page.goto('/prescriptions/' + rxId);
  await page.getByRole('button', { name: action === 'cancel' ? 'Cancel signed prescription' : 'Create prescription correction', exact: true }).click();
}
async function fill(page, correction = false) {
  await page.getByLabel('Reason for this prescription action', { exact: true }).fill(' Fictional reason ');
  if (correction) await page.getByLabel('Correction visit', { exact: true }).selectOption(visitId);
}

test('cancel validates plain text, permits dismissing confirmation and submits one pending request before re-reading status', async ({ page }, testInfo) => {
  await setup(page);
  await open(page);
  const button = page.getByRole('button', { name: 'Confirm prescription cancellation', exact: true });
  await button.click();
  await expect(page.getByRole('alert')).toHaveText('Give a plain-text reason with 2 to 500 characters.');
  await page.getByLabel('Reason for this prescription action', { exact: true }).fill('<unsafe>');
  await button.click();
  await expect(page.getByRole('alert')).toHaveText('Use plain text without brackets or control characters.');
  await fill(page);
  let writes = 0;
  let finish;
  await page.route('**' + base + '/cancel', async route => {
    writes++;
    const body = route.request().postDataJSON();
    expect(body).toEqual({ reason: 'Fictional reason', requestId: expect.stringMatching(/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i) });
    expect(route.request().headers().authorization).toBe('Bearer fictional-token');
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({ json: { cancellation: { reason: body.reason }, replayed: false } });
  });
  page.once('dialog', dialog => dialog.dismiss());
  await button.click();
  expect(writes).toBe(0);
  page.once('dialog', dialog => dialog.accept());
  await button.click();
  await expect(page.getByRole('button', { name: 'Saving…', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Refresh details', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Verify signature again', exact: true })).toBeDisabled();
  await expect.poll(() => Boolean(finish)).toBe(true);
  await page.route('**' + base + '/signature', route => route.fulfill({ json: verified({ cancellation: { reason: 'Fictional reason', createdAt: '2026-12-13T06:00:00Z' } }) }));
  finish();
  await expect(page.getByText('This prescription has been cancelled.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cancel signed prescription', exact: true })).toHaveCount(0);
  await expect(page.getByText('Signed academic record', { exact: true })).toBeVisible();
  await expect(page.getByText('Fictional diagnosis', { exact: true })).toBeVisible();
  expect(writes).toBe(1);
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('cancelled-desktop.png'), fullPage: true });
});

test('correction filters reached own same-patient visits, retains selection through paging and opens a separate draft', async ({ page }) => {
  await setup(page);
  const queries = [];
  await page.route('**/api/appointments?*', route => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
    return route.fulfill({ json: visits(query.page === '1' ? [visit, { ...visit, _id: doctorId, status: 'completed' }, { ...visit, _id: patientId, patient: null }, { ...visit, _id: medicineId, startAt: '2099-01-01T05:00:00Z' }, { ...visit, _id: rxId, doctor: { _id: patientId } }] : [], Number(query.page), 2) });
  });
  await open(page, 'corrections');
  await page.getByLabel('Reason for this prescription action', { exact: true }).fill('Fictional reason');
  await page.getByRole('button', { name: 'Confirm prescription correction', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Choose your reached in-progress visit for this patient.');
  expect(queries[0]).toEqual({ patientId, status: 'in_progress', page: '1', limit: '10' });
  await expect(page.getByLabel('Correction visit', { exact: true }).locator('option')).toHaveCount(2);
  await page.getByLabel('Correction visit', { exact: true }).selectOption(visitId);
  await page.getByRole('button', { name: 'Next visits', exact: true }).click();
  await expect(page.getByText('No reached in-progress visits on this page.')).toBeVisible();
  await expect(page.getByLabel('Correction visit', { exact: true })).toHaveValue(visitId);
  let writes = 0;
  await page.route('**' + base + '/corrections', route => {
    writes++;
    expect(route.request().postDataJSON()).toEqual({ requestId: expect.any(String), reason: 'Fictional reason', appointmentId: visitId });
    return route.fulfill({ status: 201, json: { prescription: { _id: replacementId }, correction: { original: rxId, replacement: replacementId }, replayed: false } });
  });
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Confirm prescription correction', exact: true }).click();
  await expect(page).toHaveURL('/prescriptions/' + replacementId);
  await expect(page.getByText('Correction draft created. Review and edit it, then run a new safety check and sign again.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit prescription draft', exact: true })).toHaveAttribute('href', '/prescriptions/' + replacementId + '/edit');
  await expect(page.getByText('Unsigned draft', { exact: true })).toBeVisible();
  expect(writes).toBe(1);
});

for (const action of ['cancel', 'corrections']) {
  test(action + ' unknown result reuses identical request after status refresh and accepts server replay', async ({ page }) => {
    await setup(page);
    await open(page, action);
    await fill(page, action === 'corrections');
    const bodies = [];
    await page.route('**' + base + '/' + action, route => {
      bodies.push(route.request().postDataJSON());
      if (bodies.length === 1) return route.fulfill({ status: 500, json: {} });
      return route.fulfill({ json: { replayed: true, prescription: { _id: replacementId }, cancellation: {} } });
    });
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: action === 'cancel' ? 'Confirm prescription cancellation' : 'Confirm prescription correction', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('outcome could not be confirmed');
    await expect(page.getByLabel('Reason for this prescription action', { exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Refresh details', exact: true })).toBeDisabled();
    await page.getByRole('button', { name: 'Check latest prescription status', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Retry same prescription request', exact: true })).toBeVisible();
    if (action === 'cancel') await page.route('**' + base + '/signature', route => route.fulfill({ json: verified({ cancellation: { reason: 'Fictional reason' } }) }));
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Retry same prescription request', exact: true }).click();
    await expect.poll(() => bodies.length).toBe(2);
    expect(bodies[0]).toEqual(bodies[1]);
    if (action === 'cancel') await expect(page.getByText('This prescription has been cancelled.')).toBeVisible();
    else await expect(page).toHaveURL('/prescriptions/' + replacementId);
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('Fictional reason');
  });
}

test('committed correction discovered by latest status hides mutation controls and opens existing replacement', async ({ page }) => {
  await setup(page);
  await open(page, 'corrections');
  await fill(page, true);
  await page.route('**' + base + '/corrections', route => route.abort());
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Confirm prescription correction', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.route('**' + base + '/signature', route => route.fulfill({ json: verified({ cancellation: { reason: 'Fictional reason' }, corrections: [{ _id: medicineId, original: rxId, replacement: replacementId, reason: 'Fictional reason' }] }) }));
  await page.getByRole('button', { name: 'Check latest prescription status', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Replacement prescription', exact: true })).toHaveAttribute('href', '/prescriptions/' + replacementId);
  await expect(page.getByRole('button', { name: 'Retry same prescription request', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Refresh details', exact: true })).toBeEnabled();
});

test('visit loading retry, empty pages and refresh retain reason and require selecting a visit again', async ({ page }) => {
  await setup(page);
  await page.route('**/api/appointments?*', route => route.fulfill({ status: 503, json: {} }));
  await open(page, 'corrections');
  await page.getByLabel('Reason for this prescription action', { exact: true }).fill('Fictional reason');
  await expect(page.getByText('Unable to load correction visits.')).toBeVisible();
  await page.route('**/api/appointments?*', route => route.fulfill({ json: visits([]) }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText('No reached in-progress visits on this page.')).toBeVisible();
  await page.route('**/api/appointments?*', route => route.fulfill({ json: visits() }));
  await page.getByRole('button', { name: 'Refresh correction visits', exact: true }).click();
  await page.getByLabel('Correction visit', { exact: true }).selectOption(visitId);
  await page.getByRole('button', { name: 'Refresh correction visits', exact: true }).click();
  await expect(page.getByLabel('Correction visit', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('Reason for this prescription action', { exact: true })).toHaveValue('Fictional reason');
});

for (const status of [400, 403, 404, 409, 503]) {
  test('action failure ' + status + ' does not invent cancellation and retains the reason', async ({ page }) => {
    await setup(page);
    await open(page);
    await fill(page);
    let writes = 0;
    await page.route('**' + base + '/cancel', route => { writes++; return route.fulfill({ status, json: {} }); });
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Confirm prescription cancellation', exact: true }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByLabel('Reason for this prescription action', { exact: true })).toHaveValue(' Fictional reason ');
    await expect(page.getByText('This prescription has been cancelled.')).toHaveCount(0);
    expect(writes).toBe(1);
  });
}

for (const scenario of ['admin', 'other doctor', 'cancelled', 'draft', 'legacy', 'invalid signature']) {
  test(scenario + ' has no cancellation or correction writes', async ({ page }) => {
    let prescription = rx;
    let role = 'doctor';
    let evidence = verified();
    if (scenario === 'admin') role = 'hospital_admin';
    if (scenario === 'other doctor') prescription = { ...rx, doctor: { _id: patientId } };
    if (scenario === 'cancelled') evidence = verified({ cancellation: { reason: 'Already cancelled' } });
    if (scenario === 'draft') prescription = { ...rx, status: 'draft' };
    if (scenario === 'legacy') prescription = { ...rx, format: undefined };
    if (scenario === 'invalid signature') evidence = verified({ verification: { integrity: 'invalid' } });
    await setup(page, { role, prescription, evidence });
    const writes = [];
    page.on('request', request => { if (request.method() === 'POST' && !isWorkspaceBackgroundRequest(request)) writes.push(request.url()); });
    await page.goto('/prescriptions/' + rxId);
    await expect(page.getByText('Fictional diagnosis', { exact: true })).toBeVisible();
    if (scenario === 'admin') await expect(page.getByText('Snapshot Patient', { exact: true })).toBeVisible();
    if (scenario === 'cancelled') await expect(page.getByText('This prescription has been cancelled.')).toBeVisible();
    if (scenario === 'invalid signature') await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel signed prescription', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Create prescription correction', exact: true })).toHaveCount(0);
    expect(writes).toEqual([]);
  });
}

test('expired mutation session clears protected data and login token', async ({ page }) => {
  await setup(page);
  await open(page);
  await fill(page);
  await page.route('**' + base + '/cancel', route => route.fulfill({ status: 401, json: {} }));
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Confirm prescription cancellation', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe(null);
});

test('a signed replacement can start its own later correction while preserving its incoming link', async ({ page }) => {
  await setup(page, { evidence: verified({ corrections: [{ _id: medicineId, original: medicineId, replacement: rxId, reason: 'Earlier fictional correction' }] }) });
  await open(page, 'corrections');
  await expect(page.getByRole('link', { name: 'Original prescription', exact: true })).toHaveAttribute('href', '/prescriptions/' + medicineId);
  await expect(page.getByLabel('Correction visit', { exact: true })).toBeVisible();
});

for (const language of ['ps', 'fa']) {
  test(language + ' correction form preserves reason and fixed LTR layout on dark mobile', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setup(page, { language, theme: 'dark' });
    await page.goto('/prescriptions/' + rxId);
    await page.getByRole('button', { name: translations[language]['Create prescription correction'], exact: true }).click();
    const reason = page.getByLabel(translations[language]['Reason for this prescription action'], { exact: true });
    await reason.fill('Fictional reason');
    await expect(reason).toHaveValue('Fictional reason');
    expect(await reason.evaluate(element => getComputedStyle(element).direction)).toBe('ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath('correction-' + language + '-mobile.png'), fullPage: true });
  });
}
