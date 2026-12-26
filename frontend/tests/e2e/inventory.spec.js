import { test, expect } from './browserTest.js';
import { inventoryExpiry } from '../../src/utils/inventory.js';
import { translations } from '../../src/locales/translations.js';

// د کابل محاسبه د browser له وخت سیمې خپلواکه ازمویو.
test.use({ timezoneId: 'America/Los_Angeles' });
const id = '707f1f77bcf86cd799439033';
const medicineId = '907f1f77bcf86cd799439055';
const batchId = 'a07f1f77bcf86cd799439066';
const userId = '507f1f77bcf86cd799439011';
const base = '/api/pharmacies/' + id + '/inventory';
const batch = { _id: batchId, pharmacy: id, medicine: medicineId, batchNumber: 'DEMO-LOT-A', quantity: 20, expiresAt: '2029-01-01T07:30:00.000Z', version: 2 };
const pharmacy = { _id: id, name: 'Fictional Pharmacy', code: 'DEMO-PHARM', type: 'hospital', isActive: true, approvalStatus: 'approved', version: 1, address: '', phone: '', email: '', mode: 'simulated' };
function list(records, page = 1, total = records.length) { return { records, pagination: { page, limit: 10, total, totalPages: Math.ceil(total / 10) } }; }
async function setup(page, role = 'hospital_admin', language = 'en') {
  await page.addInitScript(({ language }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: language === 'en' ? 'light' : 'dark' }));
  }, { language });
  // Mock ځوابونه دي؛ اصلي database ته نه لیکو.
  await page.route(/^https?:\/\/[^/]+\/api\//, route => route.fulfill({ status: 500, json: {} }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: userId, role, name: 'Fictional user' } } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-14T05:00:00Z' } } }));
  await page.route('**/api/pharmacies?*', route => route.fulfill({ json: { pharmacies: [pharmacy], pagination: { page: 1, limit: 10, total: 1, totalPages: 1 } } }));
  await page.route('**/api/pharmacies/' + id, route => route.fulfill({ json: { pharmacy } }));
  await page.route('**/api/pharmacies/' + id + '/memberships?*', route => route.fulfill({ json: { ...list([]), memberships: [], version: 1 } }));
  await page.route('**' + base + '?*', route => route.fulfill({ json: list([batch]) }));
  await page.route('**' + base + '/summary', route => route.fulfill({ json: { summary: { batches: 1, units: 20, usableUnits: 20, expiredUnits: 0 }, checkedAt: '2026-12-14T05:00:00Z' } }));
  await page.route('**' + base + '/movements?*', route => route.fulfill({ json: list([]) }));
  await page.route('**/api/medicines?*', route => route.fulfill({ json: { medicines: [{ _id: medicineId, name: 'Fictional Medicine', code: 'DEMO-A', strength: '10 demo units', isActive: true }], pagination: { page: 1, limit: 10, total: 1, totalPages: 1 } } }));
}
async function open(page) { await page.goto('/pharmacies/' + id + '/inventory'); await expect(page.getByRole('button', { name: 'Receive stock batch', exact: true })).toBeVisible(); }
async function receive(page, external = false) {
  await page.getByRole('button', { name: 'Receive stock batch', exact: true }).click();
  if (external) await page.getByLabel('Catalog medicine reference', { exact: true }).fill(medicineId);
  else { await page.getByLabel('Choose active medicine', { exact: true }).selectOption(medicineId); await page.getByRole('button', { name: 'Use this medicine', exact: true }).click(); }
  await page.getByLabel('Batch number (2–80)').fill('DEMO-LOT-NEW');
  await page.getByLabel('Exact expiry time (Asia/Kabul)').fill('2029-01-01T12:00');
  await page.getByLabel('Received stock units (1–1000000)').fill('100');
  await page.getByLabel('Stock change reason (2–500)').fill('Fictional stock receipt');
}
async function confirm(page) { page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Confirm stock change', exact: true }).click(); }

test('repeat receipt retains its intent and request ID after an uncertain result, then starts a fresh batch', async ({ page }) => {
  await setup(page, 'external_pharmacist');
  const requests = [];
  await page.route('**' + base + '/batches', route => {
    requests.push(route.request().postDataJSON());
    if (requests.length === 1) return route.fulfill({ status: 500, json: {} });
    return route.fulfill({ status: 201, json: { batch } });
  });
  await open(page);
  await receive(page, true);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Save and add another', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Retry same stock request', exact: true })).toBeVisible();
  await expect(page.getByLabel('Batch number (2–80)')).toHaveValue('DEMO-LOT-NEW');
  await expect(page.getByLabel('Batch number (2–80)')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Save and add another', exact: true })).toHaveCount(0);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Retry same stock request', exact: true }).click();
  await expect(page.getByText('Inventory change recorded. Review refreshed batches, summary and movements.')).toBeVisible();
  await expect(page.getByLabel('Batch number (2–80)')).toHaveValue('');
  await expect(page.getByLabel('Catalog medicine reference', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('Received stock units (1–1000000)')).toHaveValue('');
  expect(requests[1]).toEqual(requests[0]);
  await page.getByLabel('Catalog medicine reference', { exact: true }).fill(medicineId);
  await page.getByLabel('Batch number (2–80)').fill('DEMO-LOT-NEXT');
  await page.getByLabel('Exact expiry time (Asia/Kabul)').fill('2029-01-01T12:00');
  await page.getByLabel('Received stock units (1–1000000)').fill('100');
  await page.getByLabel('Stock change reason (2–500)').fill('Fictional next receipt');
  await confirm(page);
  await expect(page.getByRole('button', { name: 'Receive stock batch', exact: true })).toBeVisible();
  expect(requests.length).toBe(3);
  expect(requests[2].requestId).not.toBe(requests[0].requestId);
  await expect(page.locator('tbody tr.bg-success-soft')).toHaveCount(1);
});

for (const role of ['hospital_admin', 'hospital_pharmacist', 'external_pharmacist']) {
  test(role + ' opens scoped stock from sidebar and independently pages batches and movements', async ({ page }) => {
    await setup(page, role); const queries = [];
    await page.route('**' + base + '?*', route => {
      const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
      expect(route.request().headers().authorization).toBe('Bearer fictional-token');
      return route.fulfill({ json: list([batch], Number(query.page), 11) });
    });
    await page.goto('/'); await page.getByRole('link', { name: 'Medicine inventory', exact: true }).click();
    await page.getByLabel('Choose pharmacy', { exact: true }).selectOption(id);
    await page.getByRole('button', { name: 'Open pharmacy inventory', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Medicine inventory', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('link', { name: 'Pharmacies', exact: true })).not.toHaveAttribute('aria-current', 'page');
    await expect(page.getByText('DEMO-LOT-A', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next batches', exact: true }).click();
    await expect(page.getByText('11 batches · Page 2 of 2')).toBeVisible();
    expect(queries.at(-1)).toEqual({ page: '2', limit: '10' });
    await expect(page.getByText('No stock movements yet.')).toBeVisible();
  });
}
for (const role of ['doctor', 'patient', 'receptionist']) {
  test(role + ' cannot read inventory or see its sidebar item', async ({ page }) => {
    await setup(page, role); let calls = 0;
    page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/') && request.url().includes('/inventory')) calls++; });
    await page.goto('/pharmacies/' + id + '/inventory');
    await expect(page.getByRole('heading', { name: 'Access denied', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Medicine inventory', exact: true })).toHaveCount(0); expect(calls).toBe(0);
  });
}

test('administrator receives a confirmed batch with exact Kabul expiry and allowed fields, and locks pending controls', async ({ page }, testInfo) => {
  await setup(page); let finish; let writes = 0; let recorded = false;
  await page.route('**' + base + '?*', route => route.fulfill({ json: list(recorded ? [batch, { ...batch, _id: userId, batchNumber: 'DEMO-LOT-NEW', quantity: 100 }] : [batch]) }));
  await page.route('**' + base + '/summary', route => route.fulfill({ json: { summary: { batches: recorded ? 2 : 1, units: recorded ? 120 : 20, usableUnits: recorded ? 120 : 20, expiredUnits: 0 }, checkedAt: '2026-12-14T05:00:00Z' } }));
  await page.route('**' + base + '/movements?*', route => route.fulfill({ json: list(recorded ? [{ _id: userId, kind: 'receipt', delta: 100, balance: 100, actor: userId, batch: userId, medicine: medicineId, requestId: 'fictional-receipt-request', reason: 'Fictional recorded stock receipt', createdAt: '2026-12-14T05:00:00Z' }] : []) }));
  await page.route('**' + base + '/batches', async route => {
    writes++; const body = route.request().postDataJSON();
    expect(body).toEqual({ medicineId, batchNumber: 'DEMO-LOT-NEW', expiresAt: '2029-01-01T07:30:00.000Z', quantity: 100, reason: 'Fictional stock receipt', requestId: expect.stringMatching(/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i) });
    await new Promise(resolve => { finish = resolve; });
    recorded = true;
    await route.fulfill({ status: 201, json: { batch: { ...batch, batchNumber: 'DEMO-LOT-NEW', quantity: 100 }, replayed: false } });
  });
  await open(page); await receive(page);
  page.once('dialog', dialog => dialog.dismiss()); await page.getByRole('button', { name: 'Confirm stock change', exact: true }).click(); expect(writes).toBe(0);
  await confirm(page); await expect.poll(() => Boolean(finish)).toBe(true);
  await expect(page.getByRole('button', { name: 'Saving stock…', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Reload inventory', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled();
  finish(); await expect(page.getByText('Inventory change recorded. Review refreshed batches, summary and movements.')).toBeVisible(); expect(writes).toBe(1);
  await expect(page.getByText('DEMO-LOT-NEW', { exact: true })).toBeVisible();
  await expect(page.getByText('Fictional recorded stock receipt', { exact: true })).toBeVisible();
  await expect(page.locator('dl > div').filter({ has: page.locator('dt').getByText('Total stock units', { exact: true }) }).locator('dd')).toHaveText('120');
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toContain('Fictional stock receipt');
  await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: testInfo.outputPath('inventory-desktop.png'), fullPage: true });
});

test('external pharmacist uses administrator-supplied medicine ID without calling the catalog', async ({ page }) => {
  await setup(page, 'external_pharmacist'); let catalog = 0;
  page.on('request', request => { if (request.url().includes('/api/medicines')) catalog++; });
  await page.route('**' + base + '/batches', route => route.fulfill({ status: 201, json: { batch } }));
  await open(page); await receive(page, true); await confirm(page);
  await expect(page.getByText('Inventory change recorded. Review refreshed batches, summary and movements.')).toBeVisible(); expect(catalog).toBe(0);
});

for (const [name, delta, expired] of [['increase', '5', false], ['decrease', '-20', false], ['expired write-off', '-20', true]]) {
  test('batch ' + name + ' sends only current version, delta, reason and UUID', async ({ page }) => {
    await setup(page);
    if (expired) await page.route('**' + base + '?*', route => route.fulfill({ json: list([{ ...batch, expiresAt: '2020-01-01T00:00:00Z' }]) }));
    await page.route('**/api/inventory-batches/' + batchId + '/adjustments', route => {
      const body = route.request().postDataJSON();
      expect(body).toEqual({ delta: Number(delta), version: 2, reason: 'Fictional stock reconciliation', requestId: expect.any(String) });
      return route.fulfill({ json: { batch: { ...batch, quantity: 20 + Number(delta), version: 3 } } });
    });
    await open(page); await page.getByRole('button', { name: 'Adjust batch DEMO-LOT-A', exact: true }).click();
    await page.getByLabel('Stock change (−1000000 to 1000000, excluding 0)').fill(delta);
    await page.getByLabel('Stock change reason (2–500)').fill('Fictional stock reconciliation'); await confirm(page);
    await expect(page.getByText('Inventory change recorded. Review refreshed batches, summary and movements.')).toBeVisible();
  });
}

test('invalid receipt fields, impossible or past expiry and fractional stock do not send writes', async ({ page }) => {
  await setup(page, 'external_pharmacist'); let writes = 0;
  page.on('request', request => { if (request.method() === 'POST') writes++; });
  await open(page); await page.getByRole('button', { name: 'Receive stock batch', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm stock change', exact: true }).click();
  await expect(page.getByText('Choose or enter a valid catalog medicine reference.')).toBeVisible();
  await page.getByLabel('Catalog medicine reference').fill(medicineId);
  await page.getByLabel('Batch number (2–80)').fill('DEMO-LOT');
  await page.getByLabel('Exact expiry time (Asia/Kabul)').fill('2020-01-01T12:00');
  await page.getByLabel('Received stock units (1–1000000)').fill('1.5');
  await page.getByLabel('Stock change reason (2–500)').fill('Fictional receipt');
  await page.getByRole('button', { name: 'Confirm stock change', exact: true }).click();
  await expect(page.getByText('Enter a whole stock quantity within the displayed limits.')).toBeVisible();
  await page.getByLabel('Received stock units (1–1000000)').fill('100');
  await page.getByRole('button', { name: 'Confirm stock change', exact: true }).click();
  await expect(page.getByText('Expiry must be a future exact instant.')).toBeVisible();
  expect(inventoryExpiry('2029-02-30T12:00')).toBe(''); expect(inventoryExpiry('2029-01-01T12:00')).toBe('2029-01-01T07:30:00.000Z'); expect(writes).toBe(0);
});

test('adjustment bounds, nonzero delta and expired positive adjustments are rejected locally', async ({ page }) => {
  await setup(page); let writes = 0;
  await page.route('**' + base + '?*', route => route.fulfill({ json: list([{ ...batch, expiresAt: '2020-01-01T00:00:00Z' }]) }));
  page.on('request', request => { if (request.method() === 'POST') writes++; });
  await open(page); await page.getByRole('button', { name: 'Adjust batch DEMO-LOT-A', exact: true }).click();
  const input = page.getByLabel('Stock change (−1000000 to 1000000, excluding 0)');
  await page.getByLabel('Stock change reason (2–500)').fill('Fictional adjustment');
  for (const [value, message] of [['0', 'Enter a nonzero stock adjustment.'], ['-21', 'The resulting balance must be between 0 and 1000000 stock units.'], ['1000000', 'The resulting balance must be between 0 and 1000000 stock units.'], ['1', 'Expired batches cannot receive additional stock. Use a negative adjustment for write-off.']]) {
    await input.fill(value); await page.getByRole('button', { name: 'Confirm stock change', exact: true }).click(); await expect(page.getByText(message)).toBeVisible();
  }
  expect(writes).toBe(0);
});

for (const kind of ['receipt', 'adjustment']) {
  test(kind + ' unknown outcome replays the same locked body after inventory reload', async ({ page }) => {
    await setup(page, 'external_pharmacist'); const bodies = [];
    const url = kind === 'receipt' ? '**' + base + '/batches' : '**/api/inventory-batches/' + batchId + '/adjustments';
    await page.route(url, route => { bodies.push(route.request().postDataJSON()); return route.fulfill({ status: bodies.length === 1 ? 500 : 200, json: bodies.length === 1 ? {} : { batch: { ...batch, version: 3 }, replayed: true } }); });
    await open(page);
    if (kind === 'receipt') await receive(page, true);
    else { await page.getByRole('button', { name: 'Adjust batch DEMO-LOT-A', exact: true }).click(); await page.getByLabel('Stock change (−1000000 to 1000000, excluding 0)').fill('5'); await page.getByLabel('Stock change reason (2–500)').fill('Fictional adjustment'); }
    await confirm(page); await expect(page.getByRole('button', { name: 'Retry same stock request', exact: true })).toBeVisible();
    await expect(page.getByText(bodies[0].requestId, { exact: true })).toBeVisible();
    await expect(page.getByLabel('Stock change reason (2–500)')).toBeDisabled();
    await page.route('**' + base + '?*', route => route.fulfill({ json: list([{ ...batch, quantity: 25, version: 3 }]) }));
    await page.getByRole('button', { name: 'Reload inventory', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Retry same stock request', exact: true })).toBeVisible();
    page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Retry same stock request', exact: true }).click();
    await expect(page.getByText('Inventory change recorded. Review refreshed batches, summary and movements.')).toBeVisible();
    expect(bodies).toHaveLength(2); expect(bodies[1]).toEqual(bodies[0]); if (kind === 'adjustment') expect(bodies[1].version).toBe(2);
  });
}

test('a conflicting receipt preserves its fields and blocks new writes until reload', async ({ page }) => {
  await setup(page, 'external_pharmacist'); let writes = 0; let requestId;
  await page.route('**' + base + '/batches', route => { writes++; requestId = route.request().postDataJSON().requestId; return route.fulfill({ status: 409, json: {} }); });
  await open(page); await receive(page, true); await confirm(page);
  await expect(page.getByRole('button', { name: 'Confirm stock change', exact: true })).toBeDisabled();
  await expect(page.getByLabel('Batch number (2–80)')).toHaveValue('DEMO-LOT-NEW'); expect(writes).toBe(1);
  await expect(page.getByText(requestId, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reload inventory', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Receive stock batch', exact: true })).toBeVisible();
});

test('summary and movements have independent retry and historical balances with exact paging queries', async ({ page }) => {
  await setup(page); let failed = true; const queries = [];
  await page.route('**' + base + '/summary', route => failed ? route.fulfill({ status: 500, json: {} }) : route.fulfill({ json: { summary: { batches: 3, units: 30, usableUnits: 25, expiredUnits: 5 }, checkedAt: '2026-12-14T05:00:00Z' } }));
  await page.route('**' + base + '/movements?*', route => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
    return failed ? route.fulfill({ status: 500, json: {} }) : route.fulfill({ json: list([{ _id: userId, kind: 'adjustment', delta: -2, balance: 18, actor: userId, medicine: medicineId, batch: batchId, requestId: 'fictional-request', reason: 'Fictional historical adjustment', createdAt: '2026-12-14T05:00:00Z' }], Number(query.page), 11) });
  });
  await open(page); await expect(page.getByText('Unable to read inventory summary.')).toBeVisible(); await expect(page.getByText('Unable to read stock movements.')).toBeVisible();
  failed = false; await page.getByRole('button', { name: 'Retry summary' }).click(); await page.getByRole('button', { name: 'Retry movements' }).click();
  await expect(page.getByText('Fictional historical adjustment')).toBeVisible();
  await page.getByRole('button', { name: 'Next movements' }).click(); await expect(page.getByText('11 movements · Page 2 of 2')).toBeVisible();
  expect(queries.at(-1)).toEqual({ page: '2', limit: '10' });
  await expect(page.getByRole('button', { name: /edit|delete/i })).toHaveCount(0);
});

test('failed batch reads hide old stock and recover to an empty directory', async ({ page }) => {
  await setup(page); await open(page);
  await page.route('**' + base + '?*', route => route.fulfill({ status: 404, json: {} }));
  await page.getByRole('button', { name: 'Reload inventory', exact: true }).click();
  await expect(page.getByText('The active pharmacy, batch or eligible medicine is unavailable to your account.')).toBeVisible();
  await expect(page.getByText('DEMO-LOT-A', { exact: true })).toHaveCount(0);
  await page.route('**' + base + '?*', route => route.fulfill({ json: list([]) }));
  await page.getByRole('button', { name: 'Reload inventory', exact: true }).click(); await expect(page.getByText('No inventory batches yet.')).toBeVisible();
});

test('invalid pharmacy ID avoids stock calls and expired sessions redirect to login', async ({ page }) => {
  await setup(page); let calls = 0;
  page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/') && request.url().includes('/inventory')) calls++; });
  await page.goto('/pharmacies/bad/inventory'); await expect(page.getByRole('alert')).toBeVisible(); expect(calls).toBe(0);
  await page.route('**' + base + '?*', route => route.fulfill({ status: 401, json: {} }));
  await page.goto('/pharmacies/' + id + '/inventory'); await expect(page).toHaveURL('/login');
});

test('approved pharmacy details exposes the inventory entry link', async ({ page }) => {
  await setup(page, 'hospital_pharmacist'); await page.goto('/pharmacies/' + id);
  await page.getByRole('link', { name: 'Manage pharmacy inventory', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Receive stock batch', exact: true })).toBeVisible();
});

for (const language of ['ps', 'fa']) {
  test(language + ' dark mobile inventory preserves LTR and original batch values', async ({ page }, testInfo) => {
    await setup(page, 'external_pharmacist', language); await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/pharmacies/' + id + '/inventory');
    await expect(page.getByText('DEMO-LOT-A', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: translations[language]['Receive stock batch'], exact: true }).click();
    await expect(page.getByLabel(translations[language]['Catalog medicine reference'], { exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: testInfo.outputPath('inventory-' + language + '-mobile.png'), fullPage: true });
  });
}


test('inventory displays server-calculated stock and expiry alerts using the saved limits', async ({ page }) => {
  await setup(page, 'hospital_pharmacist');
  await page.route('**' + base + '?*', route => route.fulfill({ json: { ...list([{ ...batch, alerts: { lowStock: true, expiringSoon: true } }]), alertSettings: { lowStockThreshold: 25, expiryWarningDays: 14 } } }));
  await open(page);
  const row = page.locator('tbody tr').filter({ hasText: batch.batchNumber });
  await expect(row.getByText('Low stock', { exact: true })).toBeVisible();
  await expect(row.getByText('Expiring soon', { exact: true })).toBeVisible();
  await expect(page.getByText('Low stock: 25 units or fewer per usable batch. Expiry warning: the next 14 days.', { exact: true })).toBeVisible();
  await page.route('**' + base + '?*', route => route.fulfill({ json: { ...list([{ ...batch, alerts: { lowStock: false, expiringSoon: false } }]), alertSettings: { lowStockThreshold: 5, expiryWarningDays: 1 } } }));
  await page.getByRole('button', { name: 'Reload inventory', exact: true }).click();
  await expect(row.getByText('Low stock', { exact: true })).toHaveCount(0);
  await expect(row.getByText('Expiring soon', { exact: true })).toHaveCount(0);
});
