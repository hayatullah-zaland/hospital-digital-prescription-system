import { test, expect } from './browserTest.js';

// یوازې خیالي API ځوابونه کاروو؛ عادي Database نه بدلوو.
const patientId = '607f1f77bcf86cd799439022';
const doctorId = '507f1f77bcf86cd799439011';
const appointmentId = '707f1f77bcf86cd799439033';
const allergyId = '807f1f77bcf86cd799439044';
const ingredientId = '907f1f77bcf86cd799439055';
const base = '/patients/' + patientId + '/allergies';
const patient = { _id: patientId, name: 'Fictional Patient', phone: '+93700000000', gender: 'unspecified', dateOfBirth: '2000-01-01' };
const snapshot = { substance: 'Fictional substance', kind: 'allergy', reaction: 'Fictional itching', source: 'patient_reported', notes: 'Fictional notes', verificationStatus: 'unconfirmed', ingredient: null, ingredientSnapshot: null, reviewedBy: null, reviewedAt: null };
const report = { ...snapshot, _id: allergyId, patient: patientId, recordedBy: doctorId, updatedBy: doctorId, version: 0, history: [{ action: 'created', actor: doctorId, appointment: appointmentId, reason: 'Initial allergy report', at: '2026-01-01T05:00:00Z', snapshot }] };
const ingredient = { _id: ingredientId, name: 'Fictional Ingredient', code: 'DEMO-A', mode: 'simulated', source: 'academic_demo', sourceVersion: '1', notice: 'Fictional simulated source only' };
function list(allergies = [report], page = 1, total = allergies.length) { return { allergies, pagination: { page, limit: 10, total, totalPages: Math.ceil(total / 10) } }; }
async function navigate(page, path) { await page.evaluate(path => { history.pushState(null, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path); }
async function login(page, role = 'doctor') {
  const user = { id: doctorId, name: 'Fictional Doctor', email: 'doctor@example.test', role };
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { user, token: 'fictional-allergy-token' } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-12T05:00:00Z' } } }));
  await page.route('**/api/patients/' + patientId, route => route.fulfill({ json: { patient } }));
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByLabel('Account role').selectOption(role);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
}
async function newReport(page) {
  await page.route('**/api' + base + '?*', route => route.fulfill({ json: list([]) }));
  await login(page);
  await navigate(page, base);
  await page.getByRole('button', { name: 'Record allergy report', exact: true }).click();
}
async function detail(page, record = report) {
  await page.route('**/api' + base + '/' + allergyId, route => route.fulfill({ json: { allergy: record } }));
  await login(page);
  await navigate(page, base + '/' + allergyId);
  await expect(page.getByRole('heading', { name: record.substance, exact: true })).toBeVisible();
}

test('doctor follows patient and visit links, filters and paginates patient-scoped reports', async ({ page }) => {
  const queries = [];
  await page.route('**/api' + base + '?*', route => {
    expect(route.request().headers().authorization).toBe('Bearer fictional-allergy-token');
    const query = Object.fromEntries(new URL(route.request().url()).searchParams);
    queries.push(query);
    return route.fulfill({ json: list([report], Number(query.page), 11) });
  });
  const appointment = { _id: appointmentId, patient, doctor: { _id: doctorId, name: 'Fictional Doctor' }, status: 'in_progress', startAt: '2026-01-01T04:30:00Z', endAt: '2026-01-01T05:00:00Z', history: [] };
  await page.route('**/api/appointments/' + appointmentId, route => route.fulfill({ json: { appointment } }));
  await login(page);
  await navigate(page, '/patients/' + patientId);
  await page.getByRole('link', { name: 'Patient allergies', exact: true }).click();
  await expect(page.getByRole('cell', { name: report.substance, exact: true })).toBeVisible();
  await page.getByLabel('Report kind', { exact: true }).selectOption('sensitivity');
  await expect(page).toHaveURL(/kind=sensitivity/);
  await expect.poll(() => queries.at(-1)?.kind).toBe('sensitivity');
  await page.getByLabel('Verification status', { exact: true }).selectOption('refuted');
  await expect.poll(() => queries.at(-1)).toEqual({ page: '1', limit: '10', kind: 'sensitivity', verificationStatus: 'refuted' });
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('11 reports · Page 2 of 2')).toBeVisible();
  expect(queries.at(-1)).toEqual({ page: '2', limit: '10', kind: 'sensitivity', verificationStatus: 'refuted' });
  await navigate(page, '/appointments/' + appointmentId);
  await expect(page.getByRole('link', { name: 'Patient allergies', exact: true })).toHaveAttribute('href', base);
});

test('create validates, starts unconfirmed, sends only accepted fields and disables pending writes', async ({ page }) => {
  let payload;
  let finish;
  await page.route('**/api' + base, async route => {
    payload = route.request().postDataJSON();
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({ status: 201, json: { allergy: report } });
  });
  await page.route('**/api' + base + '/' + allergyId, route => route.fulfill({ json: { allergy: report } }));
  await newReport(page);
  await page.getByRole('button', { name: 'Save allergy report', exact: true }).click();
  await expect(page.getByText('Use 2 to 150 characters.')).toBeVisible();
  await expect(page.getByText('Use 2 to 500 characters.')).toBeVisible();
  await expect(page.getByLabel('Clinical review', { exact: true })).toHaveCount(0);
  await page.getByLabel('Reported substance', { exact: true }).fill('  Fictional substance  ');
  await page.getByLabel('Reported reaction', { exact: true }).fill('  Fictional itching  ');
  await page.getByRole('button', { name: 'Save allergy report', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Refresh', exact: true })).toBeDisabled();
  await expect.poll(() => Boolean(finish)).toBe(true);
  expect(payload).toEqual({ substance: snapshot.substance, kind: 'allergy', reaction: snapshot.reaction, source: 'patient_reported', notes: '' });
  finish();
  await expect(page).toHaveURL(new RegExp(base + '$'));
  // د دې fixture لېست تش دی؛ تایید شوی ریکارډ بیا هم مستقیم لینک لري.
  await expect(page.getByRole('link', { name: 'View saved record', exact: true })).toHaveAttribute('href', base + '/' + allergyId);
  await page.getByRole('link', { name: 'View saved record', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(base + '/' + allergyId + '$'));
  await expect(page.getByText('Allergy report saved successfully.')).toBeVisible();
});

test('mapping search and paging retain explicit selection and create sends an ingredient ID only', async ({ page }) => {
  let body;
  const queries = [];
  await page.route('**/api/ingredients?*', route => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
    return route.fulfill({ json: { ingredients: query.page === '1' ? [ingredient] : [], pagination: { page: Number(query.page), totalPages: 2, total: 11 } } });
  });
  await page.route('**/api' + base, route => { body = route.request().postDataJSON(); return route.fulfill({ status: 409, json: {} }); });
  await newReport(page);
  await page.getByLabel('Reported substance', { exact: true }).fill(snapshot.substance);
  await page.getByLabel('Reported reaction', { exact: true }).fill(snapshot.reaction);
  await page.getByLabel('Optional ingredient mapping').selectOption('choose');
  await page.getByLabel('Choose simulated ingredient', { exact: true }).selectOption(ingredientId);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('No matching choices on this page.')).toBeVisible();
  await expect(page.getByLabel('Choose simulated ingredient', { exact: true })).toHaveValue(ingredientId);
  await page.getByLabel('Search simulated ingredients').fill('Fictional');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect.poll(() => queries.at(-1).search).toBe('Fictional');
  await page.getByRole('button', { name: 'Save allergy report', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('substance and kind already exist');
  expect(body.ingredientId).toBe(ingredientId);
  expect(body.ingredientSnapshot).toBeUndefined();
  await expect(page.getByLabel('Reported substance', { exact: true })).toHaveValue(snapshot.substance);
});

test('notes-only patch requires reason and sends current numeric version without implicit review', async ({ page }) => {
  let body;
  const confirmed = { ...report, verificationStatus: 'confirmed', version: 7 };
  await detail(page, confirmed);
  await page.route('**/api' + base + '/' + allergyId, route => {
    body = route.request().postDataJSON();
    return route.fulfill({ json: { allergy: { ...confirmed, notes: '', version: 8 } } });
  });
  await page.getByRole('button', { name: 'Edit or review report', exact: true }).click();
  await page.getByLabel('Notes (optional)', { exact: true }).fill('');
  await page.getByRole('button', { name: 'Save allergy report', exact: true }).click();
  await expect(page.getByText('Give an update reason with 3 to 500 characters.')).toBeVisible();
  await page.getByLabel('Update reason', { exact: true }).fill('  Clear fictional notes  ');
  await page.getByRole('button', { name: 'Save allergy report', exact: true }).click();
  await expect(page.getByText('Allergy report saved successfully.')).toBeVisible();
  expect(body).toEqual({ notes: '', reason: 'Clear fictional notes', version: 7 });
  await expect(page.getByText('Confirmed', { exact: true })).toBeVisible();
});

test('review confirms separately, sends new version and shows preserved historical snapshots', async ({ page }) => {
  await detail(page);
  let writes = 0;
  await page.route('**/api' + base + '/' + allergyId, route => {
    writes++;
    const body = route.request().postDataJSON();
    expect(body).toEqual({ verificationStatus: 'refuted', reason: 'Fictional review reason', version: 0 });
    const updated = { ...report, verificationStatus: 'refuted', version: 1, reviewedBy: doctorId, reviewedAt: '2026-01-01T05:10:00Z' };
    updated.history = [...report.history, { ...report.history[0], action: 'updated', reason: body.reason, snapshot: { ...snapshot, verificationStatus: 'refuted' } }];
    return route.fulfill({ json: { allergy: updated } });
  });
  await page.getByRole('button', { name: 'Edit or review report', exact: true }).click();
  await page.getByLabel('Clinical review', { exact: true }).selectOption('refuted');
  await page.getByLabel('Update reason', { exact: true }).fill('Fictional review reason');
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Save allergy report', exact: true }).click();
  expect(writes).toBe(0);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Save allergy report', exact: true }).click();
  await expect(page.getByText('Allergy report saved successfully.')).toBeVisible();
  await page.locator('summary').filter({ hasText: 'Initial report' }).click();
  await expect(page.locator('details').first().getByText('Unconfirmed', { exact: true })).toBeVisible();
  await page.locator('summary').filter({ hasText: 'Report updated' }).click();
  await expect(page.locator('details').last().getByText('Fictional review reason', { exact: true })).toBeVisible();
});

test('clinical edits omit implicit review and mapping, while explicit removal sends null', async ({ page }) => {
  const mapped = { ...report, ingredient: ingredientId, ingredientSnapshot: ingredient, verificationStatus: 'confirmed', version: 3 };
  await detail(page, mapped);
  const bodies = [];
  await page.route('**/api' + base + '/' + allergyId, route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { allergy: { ...mapped, version: 4 } } });
    bodies.push(route.request().postDataJSON());
    return route.fulfill({ status: 409, json: {} });
  });
  await page.getByRole('button', { name: 'Edit or review report', exact: true }).click();
  await page.getByLabel('Reported substance', { exact: true }).fill('Different fictional substance');
  await page.getByLabel('Update reason', { exact: true }).fill('Correct fictional substance');
  await page.getByRole('button', { name: 'Save allergy report', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Reload');
  expect(bodies[0]).toEqual({ substance: 'Different fictional substance', reason: 'Correct fictional substance', version: 3 });
  await page.getByLabel('Optional ingredient mapping').selectOption('remove');
  await page.getByRole('button', { name: 'Save allergy report', exact: true }).click();
  await expect.poll(() => bodies.length).toBe(2);
  expect(bodies[1].ingredientId).toBeNull();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Reload report', exact: true }).click();
  await expect(page.getByRole('heading', { name: mapped.substance, exact: true })).toBeVisible();
  await expect(page.getByLabel('Reported substance', { exact: true })).toHaveCount(0);
});

test('no-op update is rejected locally and stale refresh requires discarding entered changes', async ({ page }) => {
  await detail(page);
  await page.getByRole('button', { name: 'Edit or review report', exact: true }).click();
  await page.getByLabel('Update reason', { exact: true }).fill('Fictional reason');
  await page.getByRole('button', { name: 'Save allergy report', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Change at least one allergy field');
  await page.getByLabel('Reported reaction', { exact: true }).fill('Fictional changed reaction');
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Reload report', exact: true }).click();
  await expect(page.getByLabel('Reported reaction', { exact: true })).toHaveValue('Fictional changed reaction');
});

test('access loss clears loaded records and blocks forms; unavailable and expired requests recover safely', async ({ page }) => {
  await page.route('**/api' + base + '?*', route => route.fulfill({ json: list() }));
  await login(page);
  await navigate(page, base);
  await expect(page.getByRole('cell', { name: report.substance, exact: true })).toBeVisible();
  await page.route('**/api' + base + '?*', route => route.fulfill({ status: 403, json: {} }));
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('in-progress visit');
  await expect(page.getByText(report.substance, { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Record allergy report', exact: true })).toHaveCount(0);
  await page.route('**/api' + base + '?*', route => route.fulfill({ json: list([]) }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText('No reports match these filters. An empty list does not confirm the absence of allergies.')).toBeVisible();
  await page.route('**/api' + base + '/' + allergyId, route => route.fulfill({ status: 404, json: {} }));
  await navigate(page, base + '/' + allergyId);
  await expect(page.getByRole('alert')).toContainText('unavailable');
  await expect(page.getByRole('button', { name: 'Edit or review report', exact: true })).toHaveCount(0);
  await page.route('**/api' + base + '/' + allergyId, route => route.fulfill({ status: 401, json: {} }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('ingredient retry and failed writes preserve input without inventing a mapping', async ({ page }) => {
  let writes = 0;
  let status = 403;
  await page.route('**/api/ingredients?*', route => route.fulfill({ status: 503, json: {} }));
  await page.route('**/api' + base, route => { writes++; return route.fulfill({ status, json: {} }); });
  await newReport(page);
  await page.getByLabel('Reported substance', { exact: true }).fill(snapshot.substance);
  await page.getByLabel('Reported reaction', { exact: true }).fill(snapshot.reaction);
  await page.getByLabel('Optional ingredient mapping').selectOption('choose');
  await expect(page.getByText('Unable to load choices.')).toBeVisible();
  await page.getByRole('button', { name: 'Save allergy report', exact: true }).click();
  await expect(page.getByText('Choose an ingredient or leave the report unmapped.')).toBeVisible();
  expect(writes).toBe(0);
  await page.route('**/api/ingredients?*', route => route.fulfill({ json: { ingredients: [ingredient], pagination: { page: 1, totalPages: 1, total: 1 } } }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await page.getByLabel('Choose simulated ingredient', { exact: true }).selectOption(ingredientId);
  await page.getByRole('button', { name: 'Save allergy report', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('active doctor profile');
  await expect(page.getByLabel('Reported reaction', { exact: true })).toHaveValue(snapshot.reaction);
  status = 401;
  await page.getByRole('button', { name: 'Save allergy report', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('list failures support retry and invalid filters do not request patient allergy data', async ({ page }) => {
  let requests = 0;
  await page.route('**/api' + base + '?*', route => { requests++; return route.fulfill({ status: 503, json: {} }); });
  await login(page);
  await navigate(page, base);
  await expect(page.getByRole('alert')).toContainText('Unable to complete');
  await page.route('**/api' + base + '?*', route => { requests++; return route.fulfill({ json: list([]) }); });
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText('No reports match these filters. An empty list does not confirm the absence of allergies.')).toBeVisible();
  const before = requests;
  await navigate(page, base + '?kind=unknown&page=0');
  await expect(page.getByRole('alert')).toContainText('Check the allergy details');
  expect(requests).toBe(before);
});

for (const role of ['hospital_admin', 'receptionist', 'hospital_pharmacist', 'external_pharmacist', 'patient']) {
  test(role + ' cannot open allergy pages or request clinical data', async ({ page }) => {
    let requests = 0;
    await page.route('**/api' + base + '**', route => { requests++; return route.abort(); });
    await login(page, role);
    for (const path of [base, base + '/' + allergyId]) {
      await navigate(page, path);
      await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
    }
    expect(requests).toBe(0);
  });
}

test('language changes keep clinical inputs and fixed LTR positions with mobile dark appearance', async ({ page }, testInfo) => {
  await newReport(page);
  await page.getByLabel('Reported substance', { exact: true }).fill('Fictional ماده');
  await page.getByLabel('Reported reaction', { exact: true }).fill('Fictional غبرګون');
  const x = (await page.locator('#allergy-kind').boundingBox()).x;
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('allergy-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
  for (const language of ['ps', 'fa']) {
    await page.locator('#ui-language').selectOption(language);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('#allergy-substance')).toHaveValue('Fictional ماده');
    expect((await page.locator('#allergy-kind').boundingBox()).x).toBe(x);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  if (await page.locator('#app-sidebar').isVisible()) await page.locator('button[aria-controls="app-sidebar"]').click();
  await page.evaluate(() => scrollTo(0, 0));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('allergy-dari-mobile-dark.png'), fullPage: true });
  await page.locator('#ui-language').selectOption('ps');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath('allergy-pashto-mobile-dark.png'), fullPage: true });
});
