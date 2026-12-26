import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

const id = '807f1f77bcf86cd799439044';
const pharmacyId = '707f1f77bcf86cd799439033';
const medicineId = '907f1f77bcf86cd799439055';
const userId = '507f1f77bcf86cd799439011';
const batchId = 'a07f1f77bcf86cd799439066';
const secondBatchId = 'b07f1f77bcf86cd799439077';
const base = '/api/prescription-transmissions/' + id;
const item = { _id: id, pharmacy: pharmacyId, prescription: '607f1f77bcf86cd799439022', doctor: userId, patient: medicineId, status: 'accepted', version: 2, lines: [{ medicine: medicineId, quantity: 10, dispensed: 0 }], mode: 'simulated', createdAt: '2026-12-14T05:00:00Z', updatedAt: '2026-12-14T05:00:00Z' };
const snapshot = { patientSnapshot: { name: 'Fictional Patient' }, doctorSnapshot: { name: 'Fictional Doctor' }, contentSnapshot: { diagnosis: 'Fictional diagnosis', medicines: [{ medicine: medicineId, name: 'Fictional Medicine', dosage: 'Fictional dose', frequency: 'Fictional frequency', duration: 'Fictional duration' }] } };
const batch = { _id: batchId, pharmacy: pharmacyId, medicine: medicineId, batchNumber: 'DEMO-LOT-A', quantity: 20, expiresAt: '2029-12-01T23:59:59Z', version: 0 };
function list(key, values, page = 1, total = values.length) { return { [key]: values, pagination: { page, limit: 10, total, totalPages: Math.ceil(total / 10) } }; }
function receipt(body) { return { _id: secondBatchId, transmission: id, pharmacy: pharmacyId, patient: medicineId, dispensedBy: userId, requestId: body.requestId, reason: body.reason, lines: body.lines.map(line => ({ batch: line.batchId, medicine: medicineId, quantity: line.quantity })), createdAt: '2026-12-14T05:30:00Z', mode: 'simulated' }; }
async function setup(page, { record = item, role = 'hospital_pharmacist', language = 'en', payload = snapshot } = {}) {
  await page.addInitScript(({ language }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: language === 'en' ? 'light' : 'dark' }));
  }, { language });
  // هېڅ غوښتنه د کاروونکي database ته نه ځي.
  await page.route(/^https?:\/\/[^/]+\/api\//, route => route.fulfill({ status: 500, json: { message: 'Unexpected mocked request' } }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: userId, role, name: 'Fictional pharmacist' } } }));
  await page.route('**' + base, route => route.fulfill({ json: { transmission: record, signedSnapshot: payload, notice: 'Academic simulation only.' } }));
  await page.route('**' + base + '/dispenses?*', route => route.fulfill({ json: list('dispenses', []) }));
  await page.route('**/api/pharmacies/' + pharmacyId + '/inventory?*', route => route.fulfill({ json: list('records', [batch, { ...batch, _id: secondBatchId, batchNumber: 'DEMO-LOT-B' }]) }));
}
async function open(page) { await page.goto('/transmissions/' + id); await expect(page.getByRole('heading', { name: 'Transmission details', exact: true })).toBeVisible(); }
async function allocate(page, quantity = '4') {
  await page.getByRole('button', { name: 'Allocate dispensing batches', exact: true }).click();
  await page.getByRole('button', { name: 'Add batch DEMO-LOT-A', exact: true }).click();
  await page.getByLabel('Stock units for batch 1', { exact: true }).fill(quantity);
  await page.getByLabel('Dispensing reason (2–500)', { exact: true }).fill('Fictional dispensing reason');
}
async function confirmDispense(page) { page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Confirm dispensing', exact: true }).click(); }

test('pharmacist acknowledges, accepts and records partial then full quantities using each new version', async ({ page }, testInfo) => {
  await setup(page, { record: { ...item, status: 'queued', version: 0 } });
  let current = { ...item, status: 'queued', version: 0 }; const history = []; const writes = [];
  await page.route('**' + base, route => route.fulfill({ json: { transmission: current, signedSnapshot: snapshot } }));
  await page.route('**' + base + '/dispenses?*', route => route.fulfill({ json: list('dispenses', history) }));
  for (const action of ['acknowledge', 'accept']) await page.route('**' + base + '/' + action, route => {
    const body = route.request().postDataJSON(); writes.push(body);
    expect(body).toEqual({ version: current.version, reason: 'Fictional processing reason' });
    expect(route.request().headers().authorization).toBe('Bearer fictional-token');
    current = { ...current, status: action === 'acknowledge' ? 'received' : 'accepted', version: current.version + 1 };
    return route.fulfill({ json: { transmission: current } });
  });
  await page.route('**' + base + '/dispense', route => {
    const body = route.request().postDataJSON(); writes.push(body);
    expect(Object.keys(body).sort()).toEqual(['lines', 'reason', 'requestId', 'version']);
    expect(body.version).toBe(current.version);
    expect(body.requestId).toMatch(/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i);
    const quantity = current.status === 'accepted' ? 4 : 6;
    expect(body.lines).toEqual([{ batchId, quantity }]);
    history.unshift({ ...receipt(body), _id: body.requestId });
    current = { ...current, status: quantity === 4 ? 'partially_dispensed' : 'dispensed', version: current.version + 1, lines: [{ medicine: medicineId, quantity: 10, dispensed: quantity === 4 ? 4 : 10 }] };
    return route.fulfill({ status: 201, json: { transmission: current, dispense: history[0], replayed: false } });
  });
  await open(page);
  await expect(page.getByLabel('Pharmacy action').locator('option')).toHaveCount(1);
  for (const expected of ['Received by pharmacy', 'Accepted by pharmacy']) {
    await page.getByLabel('Processing reason (2–500)').fill('Fictional processing reason');
    page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Confirm pharmacy action', exact: true }).click();
    await expect(page.getByText(expected, { exact: true })).toBeVisible();
  }
  await allocate(page, '4'); await confirmDispense(page);
  await expect(page.getByText('Partially dispensed', { exact: true })).toBeVisible();
  await allocate(page, '6'); await confirmDispense(page);
  await expect(page.getByText('Dispensed', { exact: true })).toBeVisible();
  await expect(page.getByText('2 dispensing records · Page 1 of 1')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Allocate dispensing batches', exact: true })).toHaveCount(0);
  expect(writes.map(body => body.version)).toEqual([0, 1, 2, 3]);
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toContain('Fictional dispensing');
  await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: testInfo.outputPath('processing-complete-desktop.png'), fullPage: true });
});

test('external pharmacist validates a rejection reason and confirmation before rejecting', async ({ page }) => {
  await setup(page, { role: 'external_pharmacist', record: { ...item, status: 'received', version: 1 } });
  let writes = 0;
  await page.route('**' + base + '/reject', route => {
    writes++; expect(route.request().postDataJSON()).toEqual({ version: 1, reason: 'Fictional rejection' });
    return route.fulfill({ json: { transmission: { ...item, status: 'rejected' } } });
  });
  await open(page); await page.getByLabel('Pharmacy action').selectOption('reject');
  await page.getByRole('button', { name: 'Confirm pharmacy action', exact: true }).click();
  await expect(page.getByText('Use plain text within the displayed length.')).toBeVisible(); expect(writes).toBe(0);
  await page.getByLabel('Processing reason (2–500)').fill('Fictional rejection');
  page.once('dialog', dialog => dialog.dismiss()); await page.getByRole('button', { name: 'Confirm pharmacy action', exact: true }).click(); expect(writes).toBe(0);
  page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Confirm pharmacy action', exact: true }).click();
  await expect(page.getByText('Rejected by pharmacy', { exact: true })).toBeVisible(); expect(writes).toBe(1);
});

for (const role of ['hospital_admin', 'doctor']) {
  test(role + ' reads dispensing history without pharmacist forms or stock requests', async ({ page }) => {
    await setup(page, { role }); let stock = 0;
    page.on('request', request => { if (request.url().includes('/inventory')) stock++; });
    await open(page); await expect(page.getByText('No dispensing records yet.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Pharmacy processing', exact: true })).toHaveCount(0); expect(stock).toBe(0);
  });
}
for (const status of ['rejected', 'cancelled', 'dispensed']) {
  test(status + ' has no new pharmacy action', async ({ page }) => {
    await setup(page, { record: { ...item, status } }); await open(page);
    await expect(page.getByText('No further pharmacy actions are available for this status.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Allocate dispensing batches', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Confirm pharmacy action', exact: true })).toHaveCount(0);
  });
}

test('batch selection excludes expired, empty, unrelated medicine and foreign pharmacy batches, retains rows over paging and retries', async ({ page }) => {
  await setup(page); let failed = true; const queries = [];
  await page.route('**/api/pharmacies/' + pharmacyId + '/inventory?*', route => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
    if (failed) return route.fulfill({ status: 500, json: {} });
    const records = query.page === '1' ? [batch, { ...batch, _id: userId, expiresAt: '2020-01-01T00:00:00Z' }, { ...batch, _id: medicineId, quantity: 0 }, { ...batch, _id: pharmacyId, medicine: pharmacyId }, { ...batch, _id: id, pharmacy: userId }] : [{ ...batch, _id: secondBatchId, batchNumber: 'DEMO-LOT-B' }];
    return route.fulfill({ json: list('records', records, Number(query.page), 11) });
  });
  await open(page); await page.getByRole('button', { name: 'Allocate dispensing batches', exact: true }).click();
  await expect(page.getByText('Unable to load dispensing batches.')).toBeVisible(); failed = false;
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Add batch / })).toHaveCount(1);
  await page.getByRole('button', { name: 'Add batch DEMO-LOT-A', exact: true }).click();
  await page.getByLabel('Stock units for batch 1').fill('3');
  await page.getByRole('button', { name: 'Next batches' }).click(); await page.getByRole('button', { name: 'Add batch DEMO-LOT-B', exact: true }).click();
  await expect(page.getByLabel('Stock units for batch 1')).toHaveValue('3');
  expect(queries.at(-1)).toEqual({ page: '2', limit: '10' });
});

test('whole quantity, batch stock and summed remaining prescription limits stop invalid dispensing', async ({ page }) => {
  await setup(page); let writes = 0;
  page.on('request', request => { if (request.url().endsWith('/dispense')) writes++; });
  await open(page); await allocate(page);
  for (const value of ['0', '1.5', '1000001']) {
    await page.getByLabel('Stock units for batch 1').fill(value); await page.getByRole('button', { name: 'Confirm dispensing', exact: true }).click();
    await expect(page.getByText('Enter a whole quantity from 1 to 1000000.')).toBeVisible();
  }
  await page.getByLabel('Stock units for batch 1').fill('21'); await page.getByRole('button', { name: 'Confirm dispensing', exact: true }).click();
  await expect(page.getByText('Refresh batches and select distinct unexpired batches with enough stock.')).toBeVisible();
  await page.getByLabel('Stock units for batch 1').fill('6'); await page.getByRole('button', { name: 'Add batch DEMO-LOT-B', exact: true }).click();
  await page.getByLabel('Stock units for batch 2').fill('5'); await page.getByRole('button', { name: 'Confirm dispensing', exact: true }).click();
  await expect(page.getByText('The selected quantities exceed a medicine’s prescribed remaining stock units.')).toBeVisible(); expect(writes).toBe(0);
});

test('unknown dispensing preserves the exact ordered body and old version across a detail reload and safe server replay', async ({ page }) => {
  await setup(page); const bodies = []; let current = item; let saved;
  await page.route('**' + base, route => route.fulfill({ json: { transmission: current, signedSnapshot: snapshot } }));
  await page.route('**' + base + '/dispenses?*', route => route.fulfill({ json: list('dispenses', saved ? [saved] : []) }));
  await page.route('**' + base + '/dispense', route => {
    bodies.push(route.request().postDataJSON()); saved = receipt(bodies[0]);
    current = { ...item, version: 3, status: 'dispensed', lines: [{ medicine: medicineId, quantity: 10, dispensed: 10 }] };
    return route.fulfill({ status: bodies.length === 1 ? 500 : 200, json: bodies.length === 1 ? {} : { transmission: current, dispense: saved, replayed: true } });
  });
  await open(page); await allocate(page, '4'); await page.getByRole('button', { name: 'Add batch DEMO-LOT-B', exact: true }).click();
  await page.getByLabel('Stock units for batch 2').fill('6'); await confirmDispense(page);
  await expect(page.getByRole('button', { name: 'Retry same dispensing request', exact: true })).toBeVisible();
  await expect(page.getByLabel('Dispensing reason (2–500)')).toBeDisabled(); expect(bodies).toHaveLength(1);
  await page.getByRole('button', { name: 'Reload transmission', exact: true }).click();
  await expect(page.getByText('Dispensed', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry same dispensing request', exact: true })).toBeVisible();
  page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Retry same dispensing request', exact: true }).click();
  await expect(page.getByText('Pharmacy action recorded successfully. Review the updated status and dispensing history.')).toBeVisible();
  expect(bodies[1]).toEqual(bodies[0]); expect(bodies[1].version).toBe(2);
  expect(bodies[1].lines).toEqual([{ batchId, quantity: 4 }, { batchId: secondBatchId, quantity: 6 }]);
});

test('pending dispensing disables mutation and detail refresh until its response arrives', async ({ page }) => {
  await setup(page); let finish;
  await page.route('**' + base + '/dispense', async route => {
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({ json: { transmission: { ...item, version: 3, status: 'partially_dispensed', lines: [{ medicine: medicineId, quantity: 10, dispensed: 4 }] } } });
  });
  await open(page); await allocate(page); await confirmDispense(page);
  await expect.poll(() => Boolean(finish)).toBe(true);
  await expect(page.getByRole('button', { name: 'Recording dispensing…', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Reload transmission', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled();
  finish(); await expect(page.getByText('Partially dispensed', { exact: true })).toBeVisible();
});

for (const status of [409, 404]) {
  test('dispensing rejection ' + status + ' keeps fields and requires reload before a new write', async ({ page }) => {
    await setup(page); let writes = 0;
    await page.route('**' + base + '/dispense', route => { writes++; return route.fulfill({ status, json: {} }); });
    await open(page); await allocate(page); await confirmDispense(page);
    await expect(page.getByRole('alert')).toBeVisible(); await expect(page.getByRole('button', { name: 'Confirm dispensing', exact: true })).toBeDisabled();
    await expect(page.getByLabel('Dispensing reason (2–500)')).toHaveValue('Fictional dispensing reason'); expect(writes).toBe(1);
    if (status === 404) {
      await page.route('**' + base, route => route.fulfill({ status: 404, json: {} }));
      await page.getByRole('button', { name: 'Reload transmission', exact: true }).click();
      await expect(page.getByText('Fictional Patient', { exact: true })).toHaveCount(0);
      await expect(page.getByRole('heading', { name: 'Dispensing history', exact: true })).toHaveCount(0);
    }
  });
}

test('unknown non-idempotent receipt change blocks another write until current status is reloaded', async ({ page }) => {
  await setup(page, { record: { ...item, status: 'queued', version: 0 } }); let writes = 0;
  await page.route('**' + base + '/acknowledge', route => { writes++; return route.fulfill({ status: 500, json: {} }); });
  await open(page); await page.getByLabel('Processing reason (2–500)').fill('Fictional receipt');
  page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Confirm pharmacy action', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Confirm pharmacy action', exact: true })).toBeDisabled(); expect(writes).toBe(1);
  await page.route('**' + base, route => route.fulfill({ json: { transmission: { ...item, status: 'received', version: 1 }, signedSnapshot: snapshot } }));
  await page.getByRole('button', { name: 'Reload transmission', exact: true }).click();
  await expect(page.getByLabel('Pharmacy action').locator('option')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Confirm pharmacy action', exact: true })).toBeEnabled();
});

test('history supports error retry, paging, immutable references and clears failed refresh data', async ({ page }) => {
  await setup(page, { role: 'doctor' }); let failed = true; const queries = [];
  const record = receipt({ requestId: 'a23dc51d-63c9-4145-a72b-051849c084e9', reason: 'Fictional historical dispensing', lines: [{ batchId, quantity: 4 }] });
  await page.route('**' + base + '/dispenses?*', route => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
    return failed ? route.fulfill({ status: 500, json: {} }) : route.fulfill({ json: list('dispenses', [record], Number(query.page), 11) });
  });
  await open(page); await expect(page.getByText('Unable to read dispensing history. Your current access may have changed.')).toBeVisible();
  failed = false; await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await page.getByRole('button', { name: 'Next dispensing records' }).click(); await expect(page.getByText('11 dispensing records · Page 2 of 2')).toBeVisible();
  expect(queries.at(-1)).toEqual({ page: '2', limit: '10' });
  await expect(page.getByRole('button', { name: /edit|delete/i })).toHaveCount(0);
  failed = true; await page.getByRole('button', { name: 'Refresh dispensing history' }).click();
  await expect(page.getByText('Unable to read dispensing history. Your current access may have changed.')).toBeVisible();
  await expect(page.getByText('Fictional historical dispensing', { exact: true })).toHaveCount(0);
});

test('missing snapshot blocks processing without guessing medicines', async ({ page }) => {
  await setup(page, { payload: null }); await open(page);
  await expect(page.getByText('Processing controls require a stored signed snapshot. Reload the record; missing information must not be guessed.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Allocate dispensing batches', exact: true })).toHaveCount(0);
});

test('expired mutation session clears the pharmacist workspace', async ({ page }) => {
  await setup(page);
  await page.route('**' + base + '/dispense', route => route.fulfill({ status: 401, json: {} }));
  await open(page); await allocate(page); await confirmDispense(page);
  await expect(page).toHaveURL('/login'); expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBeNull();
});

test('selecting twenty distinct batches disables further additions until a row is removed', async ({ page }) => {
  await setup(page);
  const records = [];
  for (let index = 1; index <= 21; index++) records.push({ ...batch, _id: index.toString(16).padStart(24, '0'), batchNumber: 'DEMO-LOT-' + index });
  await page.route('**/api/pharmacies/' + pharmacyId + '/inventory?*', route => {
    const pageNumber = Number(new URL(route.request().url()).searchParams.get('page'));
    return route.fulfill({ json: list('records', records.slice((pageNumber - 1) * 10, pageNumber * 10), pageNumber, 21) });
  });
  await open(page); await page.getByRole('button', { name: 'Allocate dispensing batches', exact: true }).click();
  for (let index = 1; index <= 20; index++) {
    if (index === 11) await page.getByRole('button', { name: 'Next batches' }).click();
    await page.getByRole('button', { name: 'Add batch DEMO-LOT-' + index, exact: true }).click();
  }
  await page.getByRole('button', { name: 'Next batches' }).click();
  await expect(page.getByRole('button', { name: 'Add batch DEMO-LOT-21', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Remove batch 1', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add batch DEMO-LOT-21', exact: true })).toBeEnabled();
});

for (const language of ['ps', 'fa']) {
  test(language + ' dark mobile dispensing form keeps original batch values and LTR', async ({ page }, testInfo) => {
    await setup(page, { language }); await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/transmissions/' + id);
    await page.getByRole('button', { name: translations[language]['Allocate dispensing batches'], exact: true }).click();
    const addLabel = translations[language]['Add batch {number}'].replace('{number}', 'DEMO-LOT-A');
    await page.getByRole('button', { name: addLabel, exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.getByText('Fictional Medicine', { exact: true })).toBeVisible();
    await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: testInfo.outputPath('processing-' + language + '-mobile.png'), fullPage: true });
  });
}
