import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

const id = '507f1f77bcf86cd799439011';
const userId = '607f1f77bcf86cd799439022';
const memberId = '707f1f77bcf86cd799439033';
const pharmacy = { _id: id, code: 'DEMO-PHARM-A', name: 'Fictional Teaching Pharmacy', type: 'hospital', address: 'Fictional Street', phone: '+93700000001', email: 'pharmacy@example.test', approvalStatus: 'approved', isActive: true, version: 1, mode: 'simulated', notice: 'Fictional academic use only.', createdAt: '2026-12-13T05:00:00Z', updatedAt: '2026-12-13T05:00:00Z' };
const member = { _id: memberId, user: userId, role: 'hospital_pharmacist', isActive: true, grantedBy: id, grantedAt: '2026-12-13T05:00:00Z', revokedBy: null, revokedAt: null };
function paginated(key, values, page = 1, total = values.length, limit = 10) { return { [key]: values, pagination: { page, total, limit, totalPages: Math.ceil(total / limit) } }; }
async function setup(page, role = 'hospital_admin', record = pharmacy, language = 'en') {
  await page.addInitScript(({ language }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: language === 'en' ? 'light' : 'dark' }));
  }, { language });
  // د عادي database پر ځای یوازې خیالي ځوابونه ورکوو.
  await page.route(/^https?:\/\/[^/]+\/api\//, route => route.fulfill({ status: 500, json: { message: 'Unexpected mocked request' } }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: userId, name: 'Fictional user', role } } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-13T05:00:00Z' } } }));
  await page.route('**/api/pharmacies?*', route => route.fulfill({ json: paginated('pharmacies', [record]) }));
  await page.route('**/api/pharmacies/' + id, route => route.fulfill({ json: { pharmacy: record } }));
  await page.route('**/api/pharmacies/' + id + '/memberships?*', route => route.fulfill({ json: { ...paginated('memberships', [member]), pharmacyId: id, version: record.version } }));
  await page.route('**/api/auth/users?*', route => route.fulfill({ json: paginated('users', [{ _id: userId, name: 'Fictional pharmacist', email: 'member@example.test', role: 'hospital_pharmacist' }, { _id: id, name: 'Wrong role doctor', email: 'doctor@example.test', role: 'doctor' }], 1, 2, 50) }));
}
async function detail(page) { await page.goto('/pharmacies/' + id); await expect(page.getByRole('heading', { name: pharmacy.name })).toBeVisible(); }
async function grantForm(page) { await page.getByRole('button', { name: 'Grant membership', exact: true }).click(); await page.getByLabel('Pharmacist login account', { exact: true }).selectOption(userId); await page.getByLabel('Membership reason (2–500)', { exact: true }).fill('Fictional teaching access'); }

test('admin directory uses supported filters, pagination and direct authenticated requests', async ({ page }) => {
  await setup(page);
  const queries = [];
  await page.route('**/api/pharmacies?*', route => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
    expect(route.request().headers().authorization).toBe('Bearer fictional-token');
    return route.fulfill({ json: paginated('pharmacies', [pharmacy], Number(query.page), 11) });
  });
  await page.goto('/');
  await page.getByRole('link', { name: 'Pharmacies', exact: true }).click();
  await page.getByLabel('Search pharmacy name or code').fill('DEMO');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByLabel('Pharmacy type', { exact: true }).selectOption('hospital');
  await page.getByLabel('Approval status', { exact: true }).selectOption('approved');
  await page.getByRole('button', { name: 'Next pharmacies' }).click();
  await expect(page.getByText('11 pharmacies · Page 2 of 2')).toBeVisible();
  expect(queries.at(-1)).toEqual({ page: '2', limit: '10', search: 'DEMO', type: 'hospital', approvalStatus: 'approved' });
  await page.getByRole('link', { name: 'View pharmacy' }).click();
  await expect(page.getByRole('heading', { name: pharmacy.name })).toBeVisible();
});

for (const role of ['doctor', 'hospital_pharmacist', 'external_pharmacist']) {
  test(role + ' reads scoped directory without administrative forms or membership requests', async ({ page }) => {
    await setup(page, role);
    let roster = 0;
    page.on('request', request => { if (request.url().includes('/memberships')) roster++; });
    await page.goto('/pharmacies');
    await expect(page.getByRole('button', { name: 'Register pharmacy' })).toHaveCount(0);
    await expect(page.getByLabel('Approval status')).toHaveCount(0);
    if (role.endsWith('_pharmacist')) await expect(page.getByLabel('Pharmacy type').locator('option')).toHaveCount(2);
    await page.getByRole('link', { name: 'View pharmacy' }).click();
    await expect(page.getByRole('heading', { name: pharmacy.name })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit pharmacy contacts' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Pharmacy memberships' })).toHaveCount(0);
    expect(roster).toBe(0);
  });
}
for (const role of ['patient', 'receptionist']) {
  test(role + ' cannot open pharmacy pages', async ({ page }) => {
    await setup(page, role); let requests = 0;
    page.on('request', request => { if (request.url().includes('/api/pharmacies')) requests++; });
    await page.goto('/pharmacies/' + id);
    await expect(page.getByRole('heading', { name: 'Access denied', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: pharmacy.name })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Pharmacies', exact: true })).toHaveCount(0);
    expect(requests).toBe(0);
  });
}

test('registration validates and sends only allowed fields, then shows pending approval', async ({ page }) => {
  await setup(page, 'hospital_admin', { ...pharmacy, approvalStatus: 'pending', isActive: false, version: 0 });
  let writes = 0;
  await page.route('**/api/pharmacies', route => {
    writes++;
    expect(route.request().postDataJSON()).toEqual({ code: 'DEMO-PHARM-A', type: 'external', name: pharmacy.name, address: '', phone: '', email: '', reason: 'Fictional registration' });
    return route.fulfill({ status: 201, json: { pharmacy: { ...pharmacy, approvalStatus: 'pending', isActive: false, version: 0 } } });
  });
  await page.goto('/pharmacies');
  await page.getByRole('button', { name: 'Register pharmacy', exact: true }).click();
  await page.getByRole('button', { name: 'Register pharmacy', exact: true }).click();
  await expect(page.getByRole('alert').first()).toBeVisible(); expect(writes).toBe(0);
  await page.getByLabel('Pharmacy code', { exact: true }).fill('DEMO-PHARM-A');
  await page.getByLabel('Pharmacy type', { exact: true }).selectOption('external');
  await page.getByLabel('Pharmacy name (2–100)').fill(pharmacy.name);
  await page.getByLabel('Reason (2–500)', { exact: true }).fill('Fictional registration');
  await page.getByRole('button', { name: 'Register pharmacy', exact: true }).click();
  await expect(page.getByRole('table').getByText('Pending approval', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/pharmacies$/);
  await expect(page.getByText('Pharmacy registered successfully.')).toBeVisible();
  await page.getByRole('link', { name: 'View saved record', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Grant membership', exact: true })).toBeDisabled(); expect(writes).toBe(1);
});

test('contact edit keeps immutable fields and numeric version, with pending controls', async ({ page }) => {
  await setup(page);
  let finish;
  await page.route('**/api/pharmacies/' + id, async route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { pharmacy } });
    expect(route.request().method()).toBe('PATCH');
    expect(route.request().postDataJSON()).toEqual({ name: pharmacy.name, address: 'Corrected fictional street', phone: pharmacy.phone, email: '', reason: 'Correct fictional contacts', version: 1 });
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({ json: { pharmacy: { ...pharmacy, address: 'Corrected fictional street', email: '', version: 2 } } });
  });
  await detail(page);
  await page.getByRole('button', { name: 'Edit pharmacy contacts' }).click();
  await expect(page.getByLabel('Pharmacy code', { exact: true })).toHaveAttribute('readonly', '');
  await expect(page.getByLabel('Pharmacy type', { exact: true })).toBeDisabled();
  await page.getByLabel('Address (up to 300)').fill('Corrected fictional street');
  await page.getByLabel('Contact email (up to 100)').fill('');
  await page.getByLabel('Reason (2–500)', { exact: true }).fill('Correct fictional contacts');
  await page.getByRole('button', { name: 'Save pharmacy contacts' }).click();
  await expect.poll(() => Boolean(finish)).toBe(true);
  await expect(page.getByRole('button', { name: 'Reload pharmacy' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled();
  finish();
  await expect(page.getByText('Pharmacy contacts updated successfully.')).toBeVisible();
  await expect(page.getByText('Corrected fictional street', { exact: true })).toBeVisible();
});

for (const status of ['pending', 'approved', 'suspended']) {
  test('approval transition from ' + status + ' requires reason, confirmation and current version', async ({ page }) => {
    const record = { ...pharmacy, approvalStatus: status, isActive: status === 'approved' };
    await setup(page, 'hospital_admin', record); let writes = 0;
    const action = status === 'approved' ? 'suspend' : 'approve';
    await page.route('**/api/pharmacies/' + id + '/' + action, route => {
      writes++; expect(route.request().postDataJSON()).toEqual({ version: 1, reason: 'Fictional approval reason' });
      return route.fulfill({ json: { pharmacy: { ...record, approvalStatus: action === 'approve' ? 'approved' : 'suspended', isActive: action === 'approve', version: 2 } } });
    });
    await detail(page);
    const button = page.getByRole('button', { name: action === 'approve' ? 'Approve pharmacy' : 'Suspend pharmacy', exact: true });
    await button.click(); await expect(page.getByRole('alert')).toBeVisible(); expect(writes).toBe(0);
    await page.getByLabel('Approval reason (2–500)').fill('Fictional approval reason');
    page.once('dialog', dialog => dialog.dismiss()); await button.click(); expect(writes).toBe(0);
    page.once('dialog', dialog => dialog.accept()); await button.click();
    await expect(page.getByText('Pharmacy approval updated successfully.')).toBeVisible(); expect(writes).toBe(1);
  });
}

test('grant, revoke and regrant retain membership identity and use each new shared version', async ({ page }, testInfo) => {
  await setup(page);
  let current = { ...pharmacy }; let currentMember = null; const writes = [];
  await page.route('**/api/pharmacies/' + id + '/memberships?*', route => route.fulfill({ json: { ...paginated('memberships', currentMember ? [currentMember] : []), version: current.version } }));
  await page.route('**/api/pharmacies/' + id + '/memberships', route => {
    const body = route.request().postDataJSON(); writes.push(body);
    expect(body).toEqual({ version: current.version, userId, reason: 'Fictional teaching access' });
    current.version++; currentMember = { ...member };
    return route.fulfill({ status: 201, json: { pharmacy: current, membership: currentMember } });
  });
  await page.route('**/api/pharmacies/' + id + '/memberships/' + memberId + '/revoke', route => {
    const body = route.request().postDataJSON(); writes.push(body);
    expect(body).toEqual({ version: 2, reason: 'Fictional revoke reason' });
    current.version++; currentMember = { ...member, isActive: false, revokedAt: '2026-12-13T06:00:00Z' };
    return route.fulfill({ json: { pharmacy: current, membership: currentMember } });
  });
  await detail(page); await grantForm(page);
  await expect(page.getByLabel('Pharmacist login account').locator('option')).toHaveCount(2);
  page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Confirm membership change' }).click();
  await expect(page.getByText('Active membership', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Revoke membership ' + memberId, exact: true }).click();
  await page.getByLabel('Membership reason (2–500)').fill('Fictional revoke reason');
  page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Confirm membership change' }).click();
  await expect(page.getByText('Revoked membership', { exact: true })).toBeVisible();
  await grantForm(page); page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Confirm membership change' }).click();
  await expect(page.getByText('Active membership', { exact: true })).toBeVisible();
  expect(writes.map(body => body.version)).toEqual([1, 2, 3]);
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('pharmacy-admin-desktop.png'), fullPage: true });
});

test('account selection survives paging, filters type and membership body never trusts a supplied role', async ({ page }) => {
  await setup(page, 'hospital_admin', { ...pharmacy, type: 'external' });
  await page.route('**/api/auth/users?*', route => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams);
    expect(Object.keys(query).sort()).toEqual(['limit', 'page']);
    const accounts = query.page === '1' ? [{ _id: userId, name: 'External fictional member', email: 'external@example.test', role: 'external_pharmacist' }, { _id: id, name: 'Wrong hospital role', role: 'hospital_pharmacist' }] : [];
    return route.fulfill({ json: paginated('users', accounts, Number(query.page), 51, 50) });
  });
  await detail(page); await page.getByRole('button', { name: 'Grant membership', exact: true }).click();
  await page.getByLabel('Pharmacist login account').selectOption(userId);
  await expect(page.getByLabel('Pharmacist login account').locator('option')).toHaveCount(2);
  await page.getByRole('button', { name: 'Next accounts' }).click();
  await expect(page.getByText('Account page 2 of 2')).toBeVisible();
  await expect(page.getByLabel('Pharmacist login account')).toHaveValue(userId);
});

test('membership roster filters and pages with the supported parameters', async ({ page }) => {
  await setup(page); const queries = [];
  await page.route('**/api/pharmacies/' + id + '/memberships?*', route => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
    return route.fulfill({ json: { ...paginated('memberships', [{ ...member, isActive: false }], Number(query.page), 11), version: 1 } });
  });
  await detail(page);
  await page.getByLabel('Membership status').selectOption('false');
  await page.getByRole('button', { name: 'Next memberships' }).click();
  await expect(page.getByText('11 memberships · Page 2 of 2')).toBeVisible();
  expect(queries.at(-1)).toEqual({ page: '2', limit: '10', active: 'false' });
});

test('mismatched roster version blocks membership changes until an explicit reload', async ({ page }) => {
  await setup(page);
  await page.route('**/api/pharmacies/' + id + '/memberships?*', route => route.fulfill({ json: { ...paginated('memberships', [member]), version: 2 } }));
  await detail(page);
  await expect(page.getByText('Pharmacy changed. Reload its current version')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Grant membership', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Revoke membership ' + memberId, exact: true })).toBeDisabled();
});

for (const status of [409, 500]) {
  test('failed grant ' + status + ' retains fields and does not automatically retry', async ({ page }) => {
    await setup(page); let writes = 0;
    await page.route('**/api/pharmacies/' + id + '/memberships', route => { writes++; return route.fulfill({ status, json: { message: 'Fictional failure' } }); });
    await detail(page); await grantForm(page);
    page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name: 'Confirm membership change' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByLabel('Membership reason (2–500)')).toHaveValue('Fictional teaching access');
    await expect(page.getByLabel('Pharmacist login account')).toHaveValue(userId); expect(writes).toBe(1);
  });
}

test('directory empty and failure states support an explicit retry', async ({ page }) => {
  await setup(page); let fail = true;
  await page.route('**/api/pharmacies?*', route => fail ? route.fulfill({ status: 500, json: {} }) : route.fulfill({ json: paginated('pharmacies', []) }));
  await page.goto('/pharmacies'); await expect(page.getByRole('alert')).toBeVisible();
  fail = false; await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText('No pharmacies are available for these filters and your account.')).toBeVisible();
});

test('invalid detail ID does not call pharmacy API', async ({ page }) => {
  await setup(page); let calls = 0;
  page.on('request', request => { if (request.url().includes('/api/pharmacies')) calls++; });
  await page.goto('/pharmacies/not-an-id');
  await expect(page.getByText('The pharmacy or pharmacist account is unavailable.')).toBeVisible(); expect(calls).toBe(0);
});

for (const language of ['ps', 'fa']) {
  test(language + ' dark mobile pharmacy screen keeps LTR placement and original record values', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setup(page, 'hospital_admin', pharmacy, language);
    await detail(page);
    await expect(page.getByRole('heading', { name: translations[language]['Pharmacy memberships'], exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.getByText(pharmacy.code, { exact: true })).toBeVisible();
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath('pharmacy-' + language + '-mobile.png'), fullPage: true });
  });
}
