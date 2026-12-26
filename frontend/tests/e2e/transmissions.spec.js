import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

const doctorId = '507f1f77bcf86cd799439011';
const rxId = '607f1f77bcf86cd799439022';
const pharmacyId = '707f1f77bcf86cd799439033';
const transmissionId = '807f1f77bcf86cd799439044';
const medicineId = '907f1f77bcf86cd799439055';
const rx = { _id: rxId, doctor: { _id: doctorId, name: 'Current fictional doctor' }, patient: { _id: medicineId, name: 'Current fictional patient' }, appointment: pharmacyId, format: 'catalog_v1', status: 'signed', revision: 1, diagnosis: 'Fictional diagnosis', medicines: [{ medicine: medicineId, name: 'Stored Fictional Medicine', code: 'DEMO-A', strength: 'Fictional strength', form: 'tablet', catalogVersion: 1, dosage: 'Fictional dosage', frequency: 'Fictional frequency', duration: 'Fictional duration', instructions: 'Fictional instruction' }], updatedAt: '2026-12-14T05:00:00Z' };
const payload = { mode: 'simulated', notice: 'Academic simulation only.', signedAt: '2026-12-14T05:00:00Z', signedBy: doctorId, contentHash: 'a'.repeat(64), contentSnapshot: { revision: 1, medicines: rx.medicines, diagnosis: 'Stored fictional diagnosis', notes: 'Stored fictional note' }, patientSnapshot: { name: 'Signed Fictional Patient' }, doctorSnapshot: { name: 'Signed Fictional Doctor', registrationNumber: 'DEMO-001' }, safetyEvidence: { id: medicineId, checkedAt: '2026-12-14T04:30:00Z' }, dispensePlan: [{ medicine: medicineId, quantity: 10 }] };
const verification = { signature: { algorithm: 'HMAC-SHA256', keyId: 'academic_hmac_v1', payload }, verification: { integrity: 'valid' }, cancellation: null, corrections: [] };
const pharmacy = { _id: pharmacyId, code: 'DEMO-PHARM', name: 'Fictional Teaching Pharmacy', type: 'hospital', approvalStatus: 'approved', isActive: true, version: 1, address: '', phone: '', email: '', mode: 'simulated' };
const transmission = { _id: transmissionId, prescription: rxId, pharmacy: pharmacyId, patient: medicineId, doctor: doctorId, requestId: 'a23dc51d-63c9-4145-a72b-051849c084e9', lines: [{ medicine: medicineId, quantity: 10, dispensed: 0 }], status: 'queued', version: 0, mode: 'simulated', createdAt: '2026-12-14T05:05:00Z', updatedAt: '2026-12-14T05:05:00Z' };
function list(key, items, page = 1, total = items.length) { return { [key]: items, pagination: { page, limit: 10, total, totalPages: Math.ceil(total / 10) } }; }
async function setup(page, role = 'doctor', language = 'en') {
  await page.addInitScript(({ language }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: language === 'en' ? 'light' : 'dark' }));
  }, { language });
  // ټول requests خیالي ځوابونه لري؛ اصلي DB ته نه ځي.
  await page.route(/^https?:\/\/[^/]+\/api\//, route => route.fulfill({ status: 500, json: { message: 'Unexpected mock request' } }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: doctorId, role, name: 'Fictional user' } } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-14T05:00:00Z' } } }));
  await page.route('**/api/prescriptions/' + rxId, route => route.fulfill({ json: { prescription: rx } }));
  await page.route('**/api/prescriptions/' + rxId + '/signature', route => route.fulfill({ json: verification }));
  await page.route('**/api/pharmacies?*', route => route.fulfill({ json: list('pharmacies', [pharmacy]) }));
  await page.route('**/api/pharmacies/' + pharmacyId, route => route.fulfill({ json: { pharmacy } }));
  await page.route('**/api/prescription-transmissions?*', route => route.fulfill({ json: list('transmissions', [transmission]) }));
  await page.route('**/api/prescription-transmissions/' + transmissionId, route => route.fulfill({ json: { transmission, signedSnapshot: payload, notice: 'Academic simulation only.', usableForClinicalCare: false } }));
  await page.route('**/api/prescription-transmissions/' + transmissionId + '/dispenses?*', route => route.fulfill({ json: list('dispenses', []) }));
}
async function openSend(page) {
  await page.goto('/prescriptions/' + rxId);
  await page.getByRole('button', { name: 'Choose destination pharmacy', exact: true }).click();
}
async function choose(page) { await page.getByLabel('Choose pharmacy', { exact: true }).selectOption(pharmacyId); }

test('doctor sends confirmed signed quantities with only destination and UUID, locks pending actions and opens fresh detail', async ({ page }, testInfo) => {
  await setup(page); await openSend(page);
  let writes = 0; let finish;
  await page.route('**/api/prescriptions/' + rxId + '/transmissions', async route => {
    writes++;
    const body = route.request().postDataJSON();
    expect(Object.keys(body).sort()).toEqual(['pharmacyId', 'requestId']);
    expect(body.pharmacyId).toBe(pharmacyId);
    expect(body.requestId).toMatch(/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i);
    expect(route.request().headers().authorization).toBe('Bearer fictional-token');
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({ status: 201, json: { transmission, replayed: false } });
  });
  await page.getByRole('button', { name: 'Confirm prescription transmission' }).click();
  await expect(page.getByText('Choose an approved active pharmacy.', { exact: true })).toBeVisible(); expect(writes).toBe(0);
  await choose(page);
  page.once('dialog', dialog => dialog.dismiss()); await page.getByRole('button', { name: 'Confirm prescription transmission' }).click(); expect(writes).toBe(0);
  page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Confirm prescription transmission' }).click();
  await expect.poll(() => Boolean(finish)).toBe(true);
  await expect(page.getByRole('button', { name: 'Sending prescription…', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Refresh details', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Verify signature again', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cancel signed prescription', exact: true })).toBeDisabled();
  finish();
  await expect(page).toHaveURL('/transmissions/' + transmissionId);
  await expect(page.getByRole('heading', { name: 'Transmission details', exact: true })).toBeVisible();
  await expect(page.getByText('Signed Fictional Patient', { exact: true })).toBeVisible();
  await expect(page.getByText('Stored Fictional Medicine', { exact: true })).toBeVisible();
  await expect(page.getByText('Queued for pharmacy', { exact: true })).toBeVisible(); expect(writes).toBe(1);
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toContain('Fictional Patient');
  await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: testInfo.outputPath('transmission-desktop.png'), fullPage: true });
});

test('leaving a pending send does not allow its late response to navigate away from the chosen page', async ({ page }) => {
  await setup(page);
  let finish; let completed;
  const settled = new Promise(resolve => { completed = resolve; });
  await page.route('**/api/prescriptions/' + rxId + '/transmissions', async route => {
    await new Promise(resolve => { finish = resolve; });
    try { await route.fulfill({ status: 201, json: { transmission, replayed: false } }); }
    catch { /* د وتلو پر وخت لغوه شوې browser غوښتنه ځواب نه اخلي. */ }
    finally { completed(); }
  });
  await openSend(page); await choose(page);
  page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Confirm prescription transmission' }).click();
  await expect.poll(() => Boolean(finish)).toBe(true);
  await page.getByRole('link', { name: 'Review transmissions', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Prescription transmissions', exact: true })).toBeVisible();
  finish(); await settled;
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect(page).toHaveURL('/transmissions');
});

test('an unresolved cancellation blocks sending the same prescription', async ({ page }) => {
  await setup(page);
  await page.route('**/api/prescriptions/' + rxId + '/cancel', route => route.fulfill({ status: 500, json: {} }));
  await page.goto('/prescriptions/' + rxId);
  await page.getByRole('button', { name: 'Cancel signed prescription', exact: true }).click();
  await page.getByLabel('Reason for this prescription action', { exact: true }).fill('Fictional cancellation reason');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Confirm prescription cancellation', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Retry same prescription request', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Choose destination pharmacy', exact: true })).toBeDisabled();
});

test('unknown send failure retains the exact request for an explicit replay and locks destination and lifecycle', async ({ page }) => {
  await setup(page); const bodies = [];
  await page.route('**/api/prescriptions/' + rxId + '/transmissions', route => {
    bodies.push(route.request().postDataJSON());
    return route.fulfill({ status: bodies.length === 1 ? 500 : 200, json: bodies.length === 1 ? {} : { transmission, replayed: true } });
  });
  await openSend(page); await choose(page);
  page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Confirm prescription transmission' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByLabel('Choose pharmacy', { exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Verify signature again', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cancel signed prescription', exact: true })).toBeDisabled();
  expect(bodies).toHaveLength(1);
  page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Retry same transmission request' }).click();
  await expect(page).toHaveURL('/transmissions/' + transmissionId);
  expect(bodies).toHaveLength(2); expect(bodies[1]).toEqual(bodies[0]);
});

for (const status of [404, 409, 503]) {
  test('send failure ' + status + ' gives feedback and never retries automatically', async ({ page }) => {
    await setup(page); let writes = 0;
    await page.route('**/api/prescriptions/' + rxId + '/transmissions', route => { writes++; return route.fulfill({ status, json: {} }); });
    await openSend(page); await choose(page);
    page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Confirm prescription transmission' }).click();
    await expect(page.getByRole('alert')).toBeVisible(); expect(writes).toBe(1);
    if (status === 503) await expect(page.getByLabel('Choose pharmacy', { exact: true })).toBeDisabled();
    else await expect(page.getByLabel('Choose pharmacy', { exact: true })).toBeEnabled();
    await expect(page.getByRole('link', { name: 'Review transmissions', exact: true })).toHaveAttribute('href', '/transmissions');
  });
}

test('pharmacy picker supports search, retry, approved choices and retained selection across pages', async ({ page }) => {
  await setup(page); let failed = true; const queries = [];
  await page.route('**/api/pharmacies?*', route => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
    if (failed) return route.fulfill({ status: 500, json: {} });
    const choices = query.page === '1' ? [pharmacy, { ...pharmacy, _id: medicineId, isActive: false, approvalStatus: 'suspended' }] : [];
    return route.fulfill({ json: list('pharmacies', choices, Number(query.page), 11) });
  });
  await openSend(page); await expect(page.getByText('Unable to load pharmacy choices.')).toBeVisible();
  failed = false; await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await choose(page); await expect(page.getByLabel('Choose pharmacy').locator('option')).toHaveCount(2);
  await page.getByLabel('Search pharmacy name or code').fill('DEMO'); await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('button', { name: 'Next pharmacies' }).click();
  await expect(page.getByText('Page 2 of 2', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Choose pharmacy', { exact: true })).toHaveValue(pharmacyId);
  expect(queries.at(-1)).toEqual({ search: 'DEMO', page: '2', limit: '10' });
});

for (const scenario of ['admin', 'cancelled', 'invalid integrity', 'no quantity plan', 'correction', 'other doctor', 'draft']) {
  test(scenario + ' does not offer sending', async ({ page }) => {
    await setup(page, scenario === 'admin' ? 'hospital_admin' : 'doctor');
    let result = structuredClone(verification); let record = structuredClone(rx);
    if (scenario === 'cancelled') result.cancellation = { reason: 'Fictional cancellation', createdAt: '2026-12-14T05:00:00Z' };
    if (scenario === 'invalid integrity') result.verification.integrity = 'invalid';
    if (scenario === 'no quantity plan') delete result.signature.payload.dispensePlan;
    if (scenario === 'correction') result.corrections = [{ _id: medicineId, original: rxId, replacement: pharmacyId, reason: 'Fictional correction' }];
    if (scenario === 'other doctor') record.doctor._id = medicineId;
    if (scenario === 'draft') record.status = 'draft';
    await page.route('**/api/prescriptions/' + rxId, route => route.fulfill({ json: { prescription: record } }));
    await page.route('**/api/prescriptions/' + rxId + '/signature', route => route.fulfill({ json: result }));
    await page.goto('/prescriptions/' + rxId);
    await expect(page.getByRole('heading', { name: 'Prescription details', exact: true })).toBeVisible();
    if (!['other doctor', 'draft'].includes(scenario)) await expect(page.getByRole('button', { name: 'Verify signature again', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Choose destination pharmacy', exact: true })).toHaveCount(0);
  });
}

for (const role of ['doctor', 'hospital_admin', 'hospital_pharmacist', 'external_pharmacist']) {
  test(role + ' reads scoped list, filters, pages and stored detail without processing writes', async ({ page }) => {
    await setup(page, role); const queries = [];
    await page.route('**/api/prescription-transmissions?*', route => {
      const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
      return route.fulfill({ json: list('transmissions', [transmission], Number(query.page), 11) });
    });
    await page.goto('/'); await page.getByRole('link', { name: 'Prescription transmissions', exact: true }).click();
    await page.getByLabel('Transmission status', { exact: true }).selectOption('queued');
    await page.getByRole('button', { name: 'Filter by pharmacy', exact: true }).click(); await choose(page);
    await page.getByRole('button', { name: 'Next transmissions' }).click();
    await expect(page.getByText('11 transmissions · Page 2 of 2')).toBeVisible();
    expect(queries.at(-1)).toEqual({ page: '2', limit: '10', pharmacyId, status: 'queued' });
    await page.getByRole('link', { name: 'View transmission ' + transmissionId, exact: true }).click();
    await expect(page.getByText('Signed Fictional Patient', { exact: true })).toBeVisible();
    if (role.endsWith('_pharmacist')) await expect(page.getByRole('button', { name: 'Confirm pharmacy action', exact: true })).toBeVisible();
    else await expect(page.getByRole('heading', { name: 'Pharmacy processing', exact: true })).toHaveCount(0);
    if (role.endsWith('_pharmacist')) await expect(page.getByRole('link', { name: 'View prescription', exact: true })).toHaveCount(0);
    else await expect(page.getByRole('link', { name: 'View prescription', exact: true })).toHaveAttribute('href', '/prescriptions/' + rxId);
  });
}

for (const role of ['patient', 'receptionist']) {
  test(role + ' is denied transmission pages without an API read', async ({ page }) => {
    await setup(page, role); let calls = 0;
    page.on('request', request => { if (request.url().includes('/api/prescription-transmissions')) calls++; });
    await page.goto('/transmissions/' + transmissionId);
    await expect(page.getByRole('heading', { name: 'Access denied', exact: true })).toBeVisible(); expect(calls).toBe(0);
  });
}

test('detail refresh hides stale snapshot after membership loss and missing snapshot retains only raw line references', async ({ page }) => {
  await setup(page, 'hospital_pharmacist'); let missing = false;
  await page.route('**/api/prescription-transmissions/' + transmissionId, route => route.fulfill({ json: { transmission: { ...transmission, status: 'partially_dispensed', lines: [{ medicine: medicineId, quantity: 10, dispensed: 4 }] }, signedSnapshot: missing ? undefined : payload } }));
  await page.goto('/transmissions/' + transmissionId);
  await expect(page.getByText('Partially dispensed', { exact: true })).toBeVisible();
  await expect(page.locator('dl > div').filter({ has: page.locator('dt').getByText('Remaining stock units', { exact: true }) }).locator('dd')).toHaveText('6');
  missing = true; await page.getByRole('button', { name: 'Reload transmission' }).click();
  await expect(page.getByText('The signed snapshot is unavailable. Do not infer missing prescription information.')).toBeVisible();
  await expect(page.getByText('Stored Fictional Medicine', { exact: true })).toHaveCount(0);
  await page.route('**/api/prescription-transmissions/' + transmissionId, route => route.fulfill({ status: 404, json: {} }));
  await page.getByRole('button', { name: 'Reload transmission' }).click();
  await expect(page.getByRole('alert')).toBeVisible(); await expect(page.getByText('Remaining stock units', { exact: true })).toHaveCount(0);
});

test('empty, failed, invalid filters and invalid detail IDs do not expose stale data', async ({ page }) => {
  await setup(page);
  await page.route('**/api/prescription-transmissions?*', route => route.fulfill({ json: list('transmissions', []) }));
  await page.goto('/transmissions'); await expect(page.getByText('No transmissions match your access and filters.')).toBeVisible();
  await page.route('**/api/prescription-transmissions?*', route => route.fulfill({ status: 500, json: {} }));
  await page.getByRole('button', { name: 'Refresh transmissions' }).click(); await expect(page.getByRole('alert')).toBeVisible();
  let calls = 0; page.on('request', request => { if (request.url().includes('/api/prescription-transmissions')) calls++; });
  for (const url of ['/transmissions?page=1000001', '/transmissions?status=toString', '/transmissions?pharmacyId=bad', '/transmissions/bad']) {
    await page.goto(url); await expect(page.getByRole('alert')).toBeVisible();
  }
  expect(calls).toBe(0);
});

test('expired transmission session returns to login', async ({ page }) => {
  await setup(page);
  await page.route('**/api/prescription-transmissions/' + transmissionId, route => route.fulfill({ status: 401, json: {} }));
  await page.goto('/transmissions/' + transmissionId); await expect(page).toHaveURL('/login');
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBeNull();
});

for (const language of ['ps', 'fa']) {
  test(language + ' dark mobile displays translated snapshot without reversing layout or medical values', async ({ page }, testInfo) => {
    await setup(page, 'hospital_pharmacist', language); await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/transmissions/' + transmissionId);
    await expect(page.getByRole('heading', { name: translations[language]['Transmission details'], exact: true })).toBeVisible();
    await expect(page.getByText('Signed Fictional Patient', { exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: testInfo.outputPath('transmission-' + language + '-mobile.png'), fullPage: true });
  });
}
