import { test, expect } from './browserTest.js';

// خیالي ځوابونه کاروو؛ د کاروونکي Database نه بدلوو.
const doctorId = '507f1f77bcf86cd799439011';
const patientId = '607f1f77bcf86cd799439022';
const visitId = '707f1f77bcf86cd799439033';
const medicineId = '807f1f77bcf86cd799439044';
const rxId = '907f1f77bcf86cd799439055';
const patient = { _id: patientId, name: 'Fictional Patient', phone: '+93700000000', gender: 'unspecified', dateOfBirth: '2000-01-01' };
const doctor = { _id: doctorId, name: 'Fictional Doctor' };
const visit = { _id: visitId, patient, doctor, status: 'in_progress', startAt: '2026-01-01T04:30:00Z', endAt: '2026-01-01T05:00:00Z', history: [] };
const medicine = { _id: medicineId, name: 'Fictional Medicine', code: 'DEMO-MED-A', strength: '10 demo units', form: 'tablet', version: 2, isActive: true };
const line = { medicine: medicineId, name: medicine.name, code: medicine.code, strength: medicine.strength, form: 'tablet', catalogVersion: 2, ingredients: [{ ingredient: doctorId, code: 'DEMO-ING', name: 'Fictional Ingredient' }], dosage: 'Fictional dose', frequency: 'Fictional frequency', duration: 'Fictional duration', instructions: 'Fictional instruction' };
const rx = { _id: rxId, patient, doctor, appointment: visitId, format: 'catalog_v1', status: 'draft', revision: 1, diagnosis: 'Fictional diagnosis', notes: 'Fictional notes', medicines: [line], createdAt: '2026-01-01T05:00:00Z', updatedAt: '2026-01-01T05:00:00Z', catalog: { mode: 'simulated', source: 'academic_demo_manual', sourceVersion: '1', notice: 'Simulated catalog data; unsuitable for actual patient care.' } };
function list(records = [rx], page = 1, total = records.length) { return { prescriptions: records, pagination: { page, limit: 10, total, totalPages: Math.ceil(total / 10) } }; }
async function navigate(page, path) { await page.evaluate(path => { history.pushState(null, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path); }
async function login(page, role = 'doctor') {
  const user = { id: doctorId, name: doctor.name, role, email: 'doctor@example.test' };
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { user, token: 'fictional-rx-token' } }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user } }));
  await page.route('**/api/auth/users?*', route => route.fulfill({ json: { users: [], pagination: { page: 1, totalPages: 0 } } }));
  await page.route('**/api/patients/' + patientId + '/account-link', route => route.fulfill({ json: { link: null, version: 0 } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-12T05:00:00Z' } } }));
  await page.route('**/api/appointments/' + visitId, route => route.fulfill({ json: { appointment: visit } }));
  await page.route('**/api/patients/' + patientId, route => route.fulfill({ json: { patient } }));
  await page.route('**/api/patients?*', route => route.fulfill({ json: { patients: [patient], pagination: { page: 1, totalPages: 1, total: 1 } } }));
  await page.route('**/api/medicines?*', route => route.fulfill({ json: { medicines: [medicine], pagination: { page: 1, totalPages: 1, total: 1 } } }));
  await page.route('**/api/prescriptions/' + rxId, route => route.fulfill({ json: { prescription: rx } }));
  await page.route('**/api/prescriptions/' + rxId + '/safety-checks/latest', route => route.fulfill({ status: 404, json: { message: 'Safety check not found' } }));
  await page.route('**/api/prescriptions/' + rxId + '/signature', route => route.fulfill({ status: 503, json: {} }));
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByLabel('Account role').selectOption(role);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
}
async function edit(page) {
  await navigate(page, '/prescriptions/' + rxId + '/edit');
  await expect(page.getByLabel('Diagnosis', { exact: true })).toHaveValue(rx.diagnosis);
}
async function newDraft(page) {
  await navigate(page, '/appointments/' + visitId + '/prescription/new');
  await expect(page.getByLabel('Diagnosis', { exact: true })).toBeVisible();
}

for (const role of ['doctor', 'hospital_admin']) {
  test(role + ' filters patient prescriptions, paginates and reads legacy and missing relationships', async ({ page }) => {
    await login(page, role);
    const queries = [];
    await page.route('**/api/prescriptions?*', route => {
      expect(route.request().headers().authorization).toBe('Bearer fictional-rx-token');
      const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
      return route.fulfill({ json: list([rx, { ...rx, _id: medicineId, patient: null, doctor: null, format: undefined, status: undefined }], Number(query.page), 11) });
    });
    await page.getByRole('link', { name: 'Prescriptions', exact: true }).click();
    await page.getByRole('button', { name: 'Filter by patient', exact: true }).click();
    await page.getByLabel('Choose patient', { exact: true }).selectOption(patientId);
    // د ناروغ picker پټوو، څو د نسخو paging تڼۍ روښانه وټاکل شي.
    await page.getByRole('button', { name: 'Filter by patient', exact: true }).click();
    await expect(page.getByText('11 prescriptions · Page 1 of 2')).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).last().click();
    await expect(page.getByText('11 prescriptions · Page 2 of 2')).toBeVisible();
    expect(queries.at(-1)).toEqual({ page: '2', limit: '10', patientId });
    await expect(page.getByRole('cell', { name: 'Legacy record', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Patient record unavailable', exact: true })).toBeVisible();
    await navigate(page, '/patients/' + patientId);
    await expect(page.getByRole('link', { name: 'Patient prescriptions', exact: true })).toHaveAttribute('href', '/prescriptions?patientId=' + patientId);
  });
}

test('doctor creates a validated structured draft from own visit with one pending write and accepted fields', async ({ page }) => {
  await page.route('**/api/prescriptions?*', route => route.fulfill({ json: list() }));
  await login(page);
  await navigate(page, '/appointments/' + visitId);
  await page.getByRole('link', { name: 'Create prescription draft', exact: true }).click();
  await page.getByRole('button', { name: 'Save prescription draft', exact: true }).click();
  await expect(page.getByText('Use 2 to 500 characters.')).toBeVisible();
  await expect(page.getByText('Include 1 to 20 distinct medicines.')).toBeVisible();
  await page.getByLabel('Diagnosis', { exact: true }).fill('  Fictional diagnosis  ');
  await page.getByLabel('Choose active medicine', { exact: true }).selectOption(medicineId);
  await page.getByRole('button', { name: 'Add medicine line', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add medicine line', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Save prescription draft', exact: true }).click();
  await expect(page.getByText('Use 1 to 100 characters.')).toHaveCount(3);
  for (const label of ['Dosage', 'Frequency', 'Duration']) await page.getByLabel(label, { exact: true }).fill(' Fictional ' + label.toLowerCase() + ' ');
  let finish;
  let writes = 0;
  await page.route('**/api/prescriptions/drafts', async route => {
    writes++;
    expect(route.request().postDataJSON()).toEqual({ appointmentId: visitId, diagnosis: rx.diagnosis, notes: '', medicines: [{ medicineId, dosage: 'Fictional dosage', frequency: line.frequency, duration: line.duration, instructions: '' }] });
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({ status: 201, json: { prescription: { ...rx, patient: patientId, doctor: doctorId } } });
  });
  await page.getByRole('button', { name: 'Save prescription draft', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled();
  await expect.poll(() => Boolean(finish)).toBe(true);
  finish();
  await expect(page.getByText('Prescription draft saved successfully.')).toBeVisible();
  await expect(page).toHaveURL(/\/prescriptions$/);
  await page.getByRole('link', { name: 'View saved record', exact: true }).click();
  await expect(page.getByRole('heading', { name: medicine.name, exact: true })).toBeVisible();
  expect(writes).toBe(1);
});

test('notes-only edit clears notes with numeric revision and preserves stored medicine snapshots', async ({ page }) => {
  await login(page);
  await edit(page);
  await page.route('**/api/prescriptions/' + rxId, route => {
    if (route.request().method() === 'PATCH') expect(route.request().postDataJSON()).toEqual({ notes: '', revision: 1 });
    return route.fulfill({ json: { prescription: { ...rx, notes: '', revision: 2 } } });
  });
  await page.getByLabel('Notes (optional)').fill('');
  await page.getByRole('button', { name: 'Save prescription draft', exact: true }).click();
  await expect(page.getByText('Prescription draft saved successfully.')).toBeVisible();
  await expect(page.getByText('Catalog version 2', { exact: false })).toBeVisible();
});

test('line edits replace the full medicine list and explicit refresh resends unchanged lines', async ({ page }) => {
  await login(page);
  await edit(page);
  const bodies = [];
  await page.route('**/api/prescriptions/' + rxId, route => { bodies.push(route.request().postDataJSON()); return route.fulfill({ status: 409, json: {} }); });
  await page.getByLabel('Dosage', { exact: true }).fill('Changed fictional dose');
  await page.getByRole('button', { name: 'Save prescription draft', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('revision or prescription state changed');
  expect(bodies[0]).toEqual({ revision: 1, medicines: [{ medicineId, dosage: 'Changed fictional dose', frequency: line.frequency, duration: line.duration, instructions: line.instructions }] });
  await page.getByLabel('Dosage', { exact: true }).fill(line.dosage);
  await page.getByRole('button', { name: 'Save prescription draft', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Change the draft');
  expect(bodies).toHaveLength(1);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Save prescription draft', exact: true }).click();
  await expect.poll(() => bodies.length).toBe(2);
  expect(bodies[1].medicines[0].dosage).toBe(line.dosage);
});

test('signed and legacy records remain read-only and direct edit routes show no form', async ({ page }) => {
  await login(page);
  for (const record of [{ ...rx, status: 'signed' }, { ...rx, format: undefined, status: undefined }]) {
    await page.route('**/api/prescriptions/' + rxId, route => route.fulfill({ json: { prescription: record } }));
    await navigate(page, '/prescriptions/' + rxId);
    await expect(page.getByRole('heading', { name: 'Prescription details', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Edit prescription draft', exact: true })).toHaveCount(0);
    await navigate(page, '/prescriptions/' + rxId + '/edit');
    await expect(page.getByRole('alert')).toContainText('Legacy and signed records are read-only');
    await expect(page.getByLabel('Diagnosis', { exact: true })).toHaveCount(0);
  }
});

test('ineligible, future, unavailable and other doctor visits do not open a draft form', async ({ page }) => {
  await login(page);
  let current = visit;
  await page.route('**/api/appointments/' + visitId, route => route.fulfill({ json: { appointment: current } }));
  const cases = [{ ...visit, status: 'scheduled' }, { ...visit, status: 'completed' }, { ...visit, startAt: '2099-01-01T00:00:00Z' }, { ...visit, patient: null }, { ...visit, doctor: { _id: medicineId } }];
  for (const [index, appointment] of cases.entries()) {
    current = appointment;
    if (index === 0) await navigate(page, '/appointments/' + visitId + '/prescription/new');
    else await page.getByRole('button', { name: 'Try again', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('original reached in-progress visit');
    await expect(page.getByRole('button', { name: 'Save prescription draft', exact: true })).toHaveCount(0);
  }
});

test('stale writes retain the draft and reloading the edit route uses the latest revision', async ({ page }) => {
  await login(page);
  await edit(page);
  const bodies = [];
  await page.route('**/api/prescriptions/' + rxId, route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { prescription: { ...rx, revision: 4 } } });
    bodies.push(route.request().postDataJSON()); return route.fulfill({ status: 409, json: {} });
  });
  await page.getByLabel('Diagnosis', { exact: true }).fill('Fictional revised diagnosis');
  await page.getByRole('button', { name: 'Save prescription draft', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Reload');
  await expect(page.getByLabel('Diagnosis', { exact: true })).toHaveValue('Fictional revised diagnosis');
  await page.getByRole('link', { name: 'Back to prescription', exact: true }).click();
  await page.getByRole('link', { name: 'Edit prescription draft', exact: true }).click();
  await page.getByLabel('Diagnosis', { exact: true }).fill('Fictional revised diagnosis');
  await page.getByRole('button', { name: 'Save prescription draft', exact: true }).click();
  await expect.poll(() => bodies.length).toBe(2);
  expect(bodies[1]).toEqual({ diagnosis: 'Fictional revised diagnosis', revision: 4 });
});

test('medicine search retry and paging retain choices and selected lines', async ({ page }) => {
  await login(page);
  await page.route('**/api/medicines?*', route => route.fulfill({ status: 503, json: {} }));
  await newDraft(page);
  await expect(page.getByText('Unable to load choices.')).toBeVisible();
  const queries = [];
  await page.route('**/api/medicines?*', route => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
    return route.fulfill({ json: { medicines: query.page === '1' ? [medicine] : [], pagination: { page: Number(query.page), totalPages: 2, total: 11 } } });
  });
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await page.getByLabel('Choose active medicine', { exact: true }).selectOption(medicineId);
  await page.getByRole('button', { name: 'Add medicine line', exact: true }).click();
  await page.getByLabel('Dosage', { exact: true }).fill('Fictional entered dose');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('No matching choices on this page.')).toBeVisible();
  await expect(page.getByLabel('Choose active medicine', { exact: true })).toHaveValue(medicineId);
  await page.getByLabel('Search active medicines').fill(' Fictional ');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect.poll(() => queries.at(-1).search).toBe('Fictional');
  expect(queries.at(-1).isActive).toBe('true');
  await expect(page.getByLabel('Dosage', { exact: true })).toHaveValue('Fictional entered dose');
});

test('medicine list is unique, limited to twenty and lines can be removed', async ({ page }) => {
  await login(page);
  const choices = [];
  for (let index = 1; index <= 21; index++) choices.push({ ...medicine, _id: index.toString(16).padStart(24, '0'), name: 'Fictional medicine ' + index });
  await page.route('**/api/medicines?*', route => {
    const currentPage = Number(new URL(route.request().url()).searchParams.get('page'));
    return route.fulfill({ json: { medicines: choices.slice((currentPage - 1) * 10, currentPage * 10), pagination: { page: currentPage, totalPages: 3, total: 21 } } });
  });
  await newDraft(page);
  for (const [index, item] of choices.slice(0, 20).entries()) {
    if (index === 10) await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.getByLabel('Choose active medicine', { exact: true }).selectOption(item._id);
    await page.getByRole('button', { name: 'Add medicine line', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Add medicine line', exact: true })).toBeDisabled();
  }
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByLabel('Choose active medicine', { exact: true }).selectOption(choices[20]._id);
  await expect(page.getByText('20 of 20 medicine lines')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add medicine line', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Remove medicine line 1', exact: true }).click();
  await page.getByRole('button', { name: 'Add medicine line', exact: true }).click();
  await expect(page.getByText('20 of 20 medicine lines')).toBeVisible();
});

test('administrator has read access but cannot create or edit drafts', async ({ page }) => {
  await login(page, 'hospital_admin');
  await navigate(page, '/prescriptions/' + rxId);
  await expect(page.getByRole('heading', { name: 'Prescription details' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit prescription draft', exact: true })).toHaveCount(0);
  for (const path of ['/prescriptions/' + rxId + '/edit', '/appointments/' + visitId + '/prescription/new']) {
    await navigate(page, path);
    await expect(page.getByRole('heading', { name: 'Access denied', exact: true })).toBeVisible();
  }
});

for (const role of ['receptionist', 'patient', 'hospital_pharmacist', 'external_pharmacist']) {
  test(role + ' cannot read or write through staff prescription routes', async ({ page }) => {
    await login(page, role);
    let requests = 0;
    await page.route('**/api/prescriptions**', route => { requests++; return route.abort(); });
    await expect(page.getByRole('link', { name: 'Prescriptions', exact: true })).toHaveCount(0);
    for (const path of ['/prescriptions', '/prescriptions/' + rxId, '/prescriptions/' + rxId + '/edit', '/appointments/' + visitId + '/prescription/new']) {
      await navigate(page, path);
      await expect(page.getByRole('heading', { name: 'Access denied', exact: true })).toBeVisible();
    }
    expect(requests).toBe(0);
  });
}

test('list failures retry, invalid filters and missing records hide data, and expired edits return to login', async ({ page }) => {
  await login(page);
  await page.route('**/api/prescriptions?*', route => route.fulfill({ status: 503, json: {} }));
  await navigate(page, '/prescriptions');
  await expect(page.getByRole('alert')).toContainText('Unable to complete');
  await page.route('**/api/prescriptions?*', route => route.fulfill({ json: list([]) }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText('No prescriptions match this patient filter.')).toBeVisible();
  await navigate(page, '/prescriptions?patientId=bad');
  await expect(page.getByRole('alert')).toContainText('Check the diagnosis');
  await edit(page);
  await page.route('**/api/prescriptions/' + rxId, route => route.fulfill({ status: 401, json: {} }));
  await page.getByLabel('Notes (optional)').fill('Fictional revised note');
  await page.getByRole('button', { name: 'Save prescription draft', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('unavailable original relationships and rejected writes keep clinical editing scoped to the visit', async ({ page }) => {
  await login(page);
  await page.route('**/api/appointments/' + visitId, route => route.fulfill({ json: { appointment: { ...visit, patient: { ...patient, _id: medicineId } } } }));
  await navigate(page, '/prescriptions/' + rxId + '/edit');
  await expect(page.getByRole('alert')).toContainText('original reached in-progress visit');
  await expect(page.getByLabel('Diagnosis', { exact: true })).toHaveCount(0);
  await page.route('**/api/prescriptions/' + rxId, route => route.fulfill({ status: 404, json: {} }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('unavailable');
  await page.route('**/api/prescriptions/' + rxId, route => route.fulfill({ json: { prescription: rx } }));
  await page.route('**/api/appointments/' + visitId, route => route.fulfill({ json: { appointment: visit } }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await page.getByLabel('Notes (optional)').fill('Fictional unsaved note');
  for (const status of [403, 404, 503]) {
    await page.route('**/api/prescriptions/' + rxId, route => route.fulfill({ status, json: {} }));
    await page.getByRole('button', { name: 'Save prescription draft', exact: true }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByLabel('Notes (optional)')).toHaveValue('Fictional unsaved note');
  }
});

test('draft line text survives languages and mobile dark appearance without layout mirroring', async ({ page }, testInfo) => {
  await login(page);
  await edit(page);
  await page.getByLabel('Dosage', { exact: true }).fill('Fictional دوز');
  const x = (await page.locator('#rx-0-dosage').boundingBox()).x;
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('prescription-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
  for (const language of ['ps', 'fa']) {
    await page.locator('#ui-language').selectOption(language);
    await expect(page.locator('#rx-0-dosage')).toHaveValue('Fictional دوز');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect((await page.locator('#rx-0-dosage').boundingBox()).x).toBe(x);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  if (await page.locator('#app-sidebar').isVisible()) await page.locator('button[aria-controls="app-sidebar"]').click();
  await page.evaluate(() => scrollTo(0, 0));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('prescription-dari-mobile-dark.png'), fullPage: true });
  await page.locator('#ui-language').selectOption('ps');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath('prescription-pashto-mobile-dark.png'), fullPage: true });
});
