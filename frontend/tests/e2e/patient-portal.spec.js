import { test, expect, isWorkspaceBackgroundRequest } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

const patientId = '507f1f77bcf86cd799439011';
const userId = '607f1f77bcf86cd799439022';
const patient = { _id: patientId, name: 'Fictional Patient', dateOfBirth: '1990-01-02', gender: 'male', phone: '+93700000000', address: 'Fictional address' };
const user = { _id: userId, name: 'Fictional login', email: 'patient@example.test', role: 'patient' };
const blockedText = 'Ask the hospital administrator to verify and link your patient account. Access may have been revoked.';
const outcomeText = 'The outcome could not be confirmed. Reload the latest information before repeating a change.';
function list(records, page = 1, total = records.length) { return { records, pagination: { page, limit: 10, total, totalPages: Math.ceil(total / 10) } }; }
async function setup(page, role = 'patient', language = 'en') {
  const unexpected = [];
  await page.addInitScript(({ language }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: language === 'en' ? 'light' : 'dark' }));
  }, { language });
  await page.route(/^https?:\/\/[^/]+\/api\//, route => {
    if (isWorkspaceBackgroundRequest(route.request())) return route.fallback();
    const url = new URL(route.request().url());
    if (url.pathname === '/api/notifications' && url.searchParams.get('limit') === '1') return route.fallback();
    unexpected.push(route.request().url());
    return route.fulfill({ status: 500, json: {} });
  });
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { ...user, id: userId, role } } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-14T05:00:00Z' } } }));
  await page.route('**/api/me/patient', route => route.fulfill({ json: { patient } }));
  await page.route('**/api/patients/' + patientId, route => route.fulfill({ json: { patient } }));
  await page.route('**/api/patients/' + patientId + '/account-link', route => route.fulfill({ json: { link: null, version: 0 } }));
  await page.route('**/api/auth/users?*', route => route.fulfill({ json: { users: [user, { ...user, _id: patientId, name: 'Staff account', role: 'doctor' }], pagination: { totalPages: 1 } } }));
  return unexpected;
}
async function openAdmin(page) { await page.goto('/patients/' + patientId); await expect(page.getByRole('heading', { name: 'Patient portal access' })).toBeVisible(); }
async function fillLink(page) {
  await page.getByLabel('Patient login account', { exact: true }).selectOption(userId);
  await page.getByLabel('Reason', { exact: true }).fill('Fictional in-person identity check');
  await page.getByRole('checkbox').check();
}
async function confirm(page, name) { page.once('dialog', dialog => dialog.accept()); await page.getByRole('button', { name, exact: true }).click(); }

test('admin verifies identity, links version zero, revokes and explicitly relinks', async ({ page }, testInfo) => {
  const unexpected = await setup(page, 'hospital_admin');
  let link = null;
  const writes = [];
  await page.route('**/api/patients/' + patientId + '/account-*', async route => {
    const body = route.request().postDataJSON();
    if (route.request().method() === 'GET') return route.fulfill({ json: { link, version: link?.version || 0 } });
    writes.push(body);
    const unlink = route.request().url().endsWith('account-unlink');
    link = { _id: 'link', user: userId, patient: patientId, isActive: !unlink, version: (link?.version || 0) + 1, linkedAt: '2026-12-14T06:00:00Z', revokedAt: unlink ? '2026-12-14T07:00:00Z' : null };
    return route.fulfill({ json: { link } });
  });
  await openAdmin(page);
  await expect(page.getByRole('option', { name: /Staff account/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Link verified account', exact: true }).click();
  await expect(page.getByText('Confirm that you verified the patient identity.')).toBeVisible();
  expect(writes).toHaveLength(0);
  await fillLink(page); await confirm(page, 'Link verified account');
  await expect(page.getByText('Linked account', { exact: true })).toBeVisible();
  expect(writes[0]).toEqual({ userId, version: 0, identityVerified: true, reason: 'Fictional in-person identity check' });
  await expect(page.getByLabel('Patient login account', { exact: true })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('patient-link-admin.png'), fullPage: true });
  await page.getByLabel('Reason', { exact: true }).fill('Fictional request to revoke access');
  await confirm(page, 'Revoke access');
  await expect(page.getByText('No active patient account link')).toBeVisible();
  expect(writes[1]).toEqual({ version: 1, reason: 'Fictional request to revoke access' });
  await fillLink(page); await confirm(page, 'Link verified account');
  await expect(page.getByText('Linked account', { exact: true })).toBeVisible();
  expect(writes[2].version).toBe(2);
  expect(unexpected).toEqual([]);
});

for (const status of [409, 503]) test('admin blocks repeated link writes after ' + status + ' until a fresh read', async ({ page }) => {
  await setup(page, 'hospital_admin'); let posts = 0; let reads = 0;
  await page.route('**/api/patients/' + patientId + '/account-link', route => {
    if (route.request().method() === 'GET') { reads++; return route.fulfill({ json: { link: null, version: 0 } }); }
    posts++; return route.fulfill({ status, json: {} });
  });
  await openAdmin(page); await fillLink(page); await confirm(page, 'Link verified account');
  await expect(page.getByRole('button', { name: 'Link verified account', exact: true })).toBeDisabled();
  expect(posts).toBe(1);
  await page.getByRole('button', { name: 'Reload current access' }).click();
  await expect(page.getByRole('button', { name: 'Link verified account', exact: true })).toBeEnabled();
  expect(reads).toBe(2); expect(posts).toBe(1);
});

test('patient account picker pages without a role query and preserves selection', async ({ page }) => {
  await setup(page, 'hospital_admin'); const queries = [];
  await page.route('**/api/auth/users?*', route => {
    const params = new URL(route.request().url()).searchParams;
    queries.push(Object.fromEntries(params));
    return route.fulfill({ json: { users: params.get('page') === '1' ? [user] : [], pagination: { totalPages: 2 } } });
  });
  await openAdmin(page); await page.getByLabel('Patient login account', { exact: true }).selectOption(userId);
  await page.getByRole('button', { name: 'Next accounts' }).click();
  await expect(page.getByText('Account page 2 of 2')).toBeVisible();
  await expect(page.getByLabel('Patient login account', { exact: true })).toHaveValue(userId);
  expect(queries).toEqual([{ page: '1', limit: '50' }, { page: '2', limit: '50' }]);
});

for (const role of ['doctor', 'receptionist']) test(role + ' never reads admin account links', async ({ page }) => {
  const unexpected = await setup(page, role); let reads = 0;
  await page.route('**/api/patients/' + patientId + '/account-link', route => { reads++; return route.fulfill({ status: 403, json: {} }); });
  await page.goto('/patients/' + patientId);
  await expect(page.getByRole('heading', { name: patient.name })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Patient portal access' })).toHaveCount(0);
  expect(reads).toBe(0); expect(unexpected).toEqual([]);
});

test('unlinked patient sees verification guidance and no clinical information or contact form', async ({ page }) => {
  const unexpected = await setup(page);
  await page.route('**/api/me/patient', route => route.fulfill({ status: 403, json: {} }));
  await page.goto('/portal');
  await expect(page.getByRole('alert')).toHaveText(blockedText);
  await expect(page.getByRole('heading', { name: patient.name })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Save contact details' })).toHaveCount(0);
  expect(unexpected).toEqual([]);
});

test('contact validates and sends only own phone/address, including clearing address', async ({ page }) => {
  const unexpected = await setup(page); let body; let latest = patient;
  await page.route('**/api/me/patient', route => route.fulfill({ json: { patient: latest } }));
  await page.route('**/api/me/patient/contact', route => { body = route.request().postDataJSON(); latest = { ...patient, ...body }; return route.fulfill({ json: { patient: latest } }); });
  await page.goto('/portal');
  await page.getByLabel('Phone number', { exact: true }).fill('wrong');
  await page.getByRole('button', { name: 'Save contact details' }).click();
  await expect(page.getByText('Enter 7 to 15 digits, with an optional country code.')).toBeVisible();
  expect(body).toBeUndefined();
  await page.getByLabel('Phone number', { exact: true }).fill('+93 (700) 000-001');
  await page.getByLabel('Address', { exact: true }).fill('');
  await page.getByRole('button', { name: 'Save contact details' }).click();
  await expect(page.getByText('Contact details updated.')).toBeVisible();
  expect(body).toEqual({ phone: '+93 (700) 000-001', address: '' });
  expect(unexpected).toEqual([]);
  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(storage).not.toContain(patient.name); expect(storage).not.toContain(patient.phone);
});

test('unknown contact outcome blocks retry until current contact is read again', async ({ page }) => {
  await setup(page); let writes = 0;
  await page.route('**/api/me/patient/contact', route => { writes++; return route.abort('failed'); });
  await page.goto('/portal'); await page.getByRole('button', { name: 'Save contact details' }).click();
  await expect(page.getByRole('alert')).toHaveText(outcomeText);
  await expect(page.getByRole('button', { name: 'Save contact details' })).toBeDisabled();
  await page.getByRole('button', { name: 'Reload and review', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Save contact details' })).toBeEnabled(); expect(writes).toBe(1);
});

const recordFixtures = {
  appointments: { _id: 'appointment', doctor: userId, startAt: '2026-12-14T06:00:00Z', endAt: '2026-12-14T06:30:00Z', status: 'completed' },
  history: { _id: 'history', doctor: userId, symptoms: 'Fictional symptoms', diagnosis: 'Fictional diagnosis', observations: 'Fictional observations', vitals: { temperatureC: 37, weightKg: 70 }, finalizedAt: '2026-12-14T06:00:00Z', correctionOf: 'previous-note' },
  allergies: { _id: 'allergy', substance: 'Fictional substance', kind: 'allergy', reaction: 'Fictional reaction', source: 'patient_reported', verificationStatus: 'unconfirmed', ingredient: null },
  dispenses: { _id: 'dispense', transmission: 'transmission-id', pharmacy: 'pharmacy-id', createdAt: '2026-12-14T06:00:00Z', mode: 'simulated', lines: [{ medicine: 'medicine-id', batch: 'batch-id', quantity: 2 }] },
};
for (const section of Object.keys(recordFixtures)) test('own ' + section + ' is paginated with no patient filters or staff detail requests', async ({ page }) => {
  const unexpected = await setup(page); const queries = [];
  await page.route('**/api/me/' + section + '?*', route => {
    expect(route.request().headers().authorization).toBe('Bearer fictional-token');
    const params = new URL(route.request().url()).searchParams; queries.push(Object.fromEntries(params));
    return route.fulfill({ json: list(params.get('page') === '1' ? [recordFixtures[section]] : [], Number(params.get('page')), 11) });
  });
  await page.goto('/portal/' + section); await expect(page.getByRole('article')).toHaveCount(1);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('No records on this page.')).toBeVisible();
  expect(queries).toEqual([{ page: '1', limit: '10' }, { page: '2', limit: '10' }]);
  expect(unexpected).toEqual([]);
  const links = await page.locator('main a').evaluateAll(elements => elements.map(element => element.getAttribute('href')));
  expect(links.every(link => link.startsWith('/portal'))).toBe(true);
  if (section !== 'appointments') return;
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await page.getByRole('link', { name: 'Appointments', exact: true }).first().click();
  await expect(page.getByText('Page 1 of 2')).toBeVisible();
});

test('prescriptions gate content by valid integrity and retain cancellation, corrections and delivery', async ({ page }, testInfo) => {
  const unexpected = await setup(page);
  const payload = { signedAt: '2026-12-14T06:00:00Z', patientSnapshot: { name: patient.name }, doctorSnapshot: { name: 'Fictional doctor' }, contentSnapshot: { diagnosis: 'Fictional signed diagnosis', medicines: [{ name: 'Fictional medicine', strength: 'demo', form: 'tablet', dosage: 'demo dose', frequency: 'demo frequency', duration: 'demo duration' }] }, dispensePlan: [{ medicine: 'medicine-id', quantity: 3 }] };
  await page.route('**/api/me/prescriptions?*', route => route.fulfill({ json: { ...list([]), prescriptions: [
    { _id: 'valid-rx', integrity: 'valid', signedSnapshot: payload, cancellation: { reason: 'Fictional cancellation', createdAt: payload.signedAt }, delivery: { pharmacy: 'pharmacy-id', status: 'partially_dispensed', lines: [{ medicine: 'medicine-id', quantity: 3, dispensed: 1 }] }, corrections: [{ _id: 'correction', original: 'valid-rx', replacement: 'draft-replacement-id', reason: 'Fictional correction' }] },
    { _id: 'bad-rx', integrity: 'invalid', signedSnapshot: { contentSnapshot: { diagnosis: 'SECRET INVALID CONTENT' } }, corrections: [] },
    { _id: 'unavailable-rx', integrity: 'unavailable', signedSnapshot: { contentSnapshot: { diagnosis: 'SECRET UNAVAILABLE CONTENT' } }, corrections: [] },
  ] } }));
  await page.goto('/portal/prescriptions');
  await expect(page.getByText('Fictional signed diagnosis', { exact: true })).toBeVisible();
  await expect(page.getByText('Prescription cancelled', { exact: true })).toBeVisible();
  await expect(page.getByText('Partially dispensed', { exact: true })).toBeVisible();
  await expect(page.getByText('draft-replacement-id', { exact: true })).toBeVisible();
  await expect(page.getByText(/SECRET/)).toHaveCount(0);
  await expect(page.getByText('Signature integrity is invalid or unavailable. Signed content is hidden.')).toHaveCount(2);
  await expect(page.locator('main a[href^="/prescriptions"]')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('portal-prescriptions-desktop.png'), fullPage: true });
  expect(unexpected).toEqual([]);
});

test('self-report sends only allowed fields and remains unconfirmed', async ({ page }) => {
  const unexpected = await setup(page); let records = []; let body;
  await page.route('**/api/me/allergies?*', route => route.fulfill({ json: list(records) }));
  await page.route('**/api/me/allergy-reports', route => { body = route.request().postDataJSON(); records = [{ ...recordFixtures.allergies, ...body }]; return route.fulfill({ status: 201, json: { allergy: records[0] } }); });
  await page.goto('/portal/allergies');
  await page.getByRole('button', { name: 'Submit unconfirmed report' }).click();
  await expect(page.getByText('Use plain text with 2 to 150 characters.')).toBeVisible(); expect(body).toBeUndefined();
  await page.getByLabel('Substance', { exact: true }).fill('  Fictional substance  ');
  await page.getByLabel('Kind', { exact: true }).selectOption('sensitivity');
  await page.getByLabel('Reaction', { exact: true }).fill('Fictional reaction');
  await page.getByRole('button', { name: 'Submit unconfirmed report' }).click();
  await expect(page.getByText('Unconfirmed report saved. A clinician must review it.')).toBeVisible();
  await expect(page.getByText('Unconfirmed', { exact: true })).toBeVisible();
  expect(body).toEqual({ substance: 'Fictional substance', kind: 'sensitivity', reaction: 'Fictional reaction' }); expect(unexpected).toEqual([]);
});

test('revoked access clears visible allergy records after rejected write', async ({ page }) => {
  await setup(page);
  await page.route('**/api/me/allergies?*', route => route.fulfill({ json: list([recordFixtures.allergies]) }));
  await page.route('**/api/me/allergy-reports', route => route.fulfill({ status: 403, json: {} }));
  await page.goto('/portal/allergies'); await expect(page.getByRole('article')).toHaveCount(1);
  await page.getByLabel('Substance', { exact: true }).fill('Another fictional substance'); await page.getByLabel('Reaction', { exact: true }).fill('Fictional reaction');
  await page.getByRole('button', { name: 'Submit unconfirmed report' }).click();
  await expect(page.getByRole('alert')).toHaveText(blockedText);
  await expect(page.getByRole('article')).toHaveCount(0); await expect(page.getByRole('form')).toHaveCount(0);
});

for (const language of ['ps', 'fa']) test(language + ' portal stays LTR and fits a mobile screen', async ({ page }, testInfo) => {
  await setup(page, 'patient', language); await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/portal'); await expect(page.getByRole('heading', { name: patient.name })).toBeVisible();
  await expect(page.getByRole('heading', { name: translations[language]['My health overview'] })).toBeVisible();
  await expect(page.getByRole('link', { name: translations[language]['Overview'], exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('portal-' + language + '-mobile.png'), fullPage: true });
});

for (const status of [409, 503]) test('allergy report failure ' + status + ' requires a list review before another write', async ({ page }) => {
  await setup(page); let writes = 0; let reads = 0;
  await page.route('**/api/me/allergies?*', route => { reads++; return route.fulfill({ json: list([]) }); });
  await page.route('**/api/me/allergy-reports', route => { writes++; return route.fulfill({ status, json: {} }); });
  await page.goto('/portal/allergies');
  await page.getByLabel('Substance', { exact: true }).fill('Fictional substance');
  await page.getByLabel('Reaction', { exact: true }).fill('Fictional reaction');
  await page.getByRole('button', { name: 'Submit unconfirmed report' }).click();
  await expect(page.getByRole('button', { name: 'Submit unconfirmed report' })).toBeDisabled();
  await expect(page.getByLabel('Substance', { exact: true })).toHaveValue('Fictional substance');
  expect(writes).toBe(1);
  await page.getByRole('button', { name: 'Reload and review', exact: true }).last().click();
  await expect(page.getByRole('button', { name: 'Submit unconfirmed report' })).toBeEnabled();
  expect(reads).toBe(2); expect(writes).toBe(1);
});

test('revocation on refreshed history hides previously visible clinical content', async ({ page }) => {
  await setup(page); let revoked = false;
  await page.route('**/api/me/history?*', route => revoked ? route.fulfill({ status: 403, json: {} }) : route.fulfill({ json: list([recordFixtures.history]) }));
  await page.goto('/portal/history'); await expect(page.getByText('Fictional diagnosis', { exact: true })).toBeVisible();
  revoked = true; await page.getByRole('button', { name: 'Reload and review', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText(blockedText);
  await expect(page.getByText('Fictional diagnosis', { exact: true })).toHaveCount(0);
});

test('expired patient session redirects to login', async ({ page }) => {
  await setup(page); await page.route('**/api/me/patient', route => route.fulfill({ status: 401, json: {} }));
  await page.goto('/portal'); await expect(page).toHaveURL(/\/login$/);
});

test('staff cannot open the patient portal', async ({ page }) => {
  await setup(page, 'hospital_admin'); let reads = 0;
  await page.route('**/api/me/patient', route => { reads++; return route.fulfill({ status: 403, json: {} }); });
  await page.goto('/portal'); await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible(); expect(reads).toBe(0);
});
