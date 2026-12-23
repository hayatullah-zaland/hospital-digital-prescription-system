import { test, expect } from './browserTest.js';

// ازموینې خیالي ځوابونه کاروي؛ د کاروونکي database نه بدلوو.
const doctorId = '507f1f77bcf86cd799439011';
const patientId = '607f1f77bcf86cd799439022';
const appointmentId = '707f1f77bcf86cd799439033';
const recordId = '807f1f77bcf86cd799439044';
const correctionId = '907f1f77bcf86cd799439055';
const patient = { _id: patientId, name: 'Fictional Patient', phone: '+93700000000', dateOfBirth: '2000-01-01', gender: 'unspecified' };
const doctor = { _id: doctorId, name: 'Fictional Doctor' };
const appointment = { _id: appointmentId, patient, doctor, status: 'in_progress', startAt: '2026-01-01T04:30:00Z', endAt: '2026-01-01T05:00:00Z', history: [] };
const note = {
  _id: recordId, patient, doctor, appointment, status: 'draft', symptoms: 'Fictional symptoms', diagnosis: 'Fictional diagnosis',
  observations: 'Fictional observations', vitals: { temperatureC: 37, weightKg: 70 }, correctionOf: null, correctionReason: '',
  finalizedAt: null, finalizedBy: null, createdAt: '2026-01-01T05:00:00Z', updatedAt: '2026-01-01T05:00:00Z',
};
const finalNote = { ...note, status: 'finalized', finalizedAt: '2026-01-01T05:05:00Z', finalizedBy: doctorId };

function list(records = [note], page = 1, total = records.length) {
  return { medicalRecords: records, pagination: { page, limit: 10, total, totalPages: Math.ceil(total / 10) } };
}

async function login(page, role = 'doctor') {
  const user = { id: doctorId, name: 'Fictional Doctor', role, email: 'doctor@example.test' };
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { user, token: 'fictional-note-token' } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-12T04:00:00Z' } } }));
  await page.route('**/api/patients?*', route => route.fulfill({ json: { patients: [patient], pagination: { page: 1, limit: 10, total: 1, totalPages: 1 } } }));
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByLabel('Account role').selectOption(role);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
}

async function navigate(page, path) {
  await page.evaluate(path => { history.pushState(null, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
}

async function openNew(page) {
  await navigate(page, '/appointments/' + appointmentId + '/medical-record/new');
  await expect(page.getByRole('heading', { name: 'Create medical note', exact: true })).toBeVisible();
  await expect(page.getByLabel('Symptoms', { exact: true })).toBeVisible();
}

test('doctor filters own patient and visit notes, paginates and preserves missing references', async ({ page }) => {
  const queries = [];
  await page.route('**/api/medical-records?*', async route => {
    expect(route.request().headers().authorization).toBe('Bearer fictional-note-token');
    const query = Object.fromEntries(new URL(route.request().url()).searchParams);
    queries.push(query);
    await route.fulfill({ json: list([note, { ...finalNote, _id: correctionId, patient: null, appointment: null, correctionOf: recordId }], Number(query.page), 11) });
  });
  await login(page);
  await page.getByRole('link', { name: 'Medical records', exact: true }).click();
  await expect(page.getByRole('table')).toContainText('Fictional diagnosis');
  await expect(page.getByRole('table')).toContainText('Patient record unavailable');
  await expect(page.getByRole('table')).toContainText('Correction');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('11 notes · Page 2 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Filter by patient', exact: true }).click();
  await page.getByLabel('Choose patient', { exact: true }).selectOption(patientId);
  await page.getByLabel('Note status', { exact: true }).selectOption('finalized');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect.poll(() => queries.at(-1)).toEqual({ page: '1', limit: '10', patientId, status: 'finalized' });
  await navigate(page, '/medical-records?appointmentId=' + appointmentId);
  await expect.poll(() => queries.at(-1)).toEqual({ page: '1', limit: '10', appointmentId });
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect.poll(() => queries.at(-1)).toEqual({ page: '1', limit: '10' });
});

test('creates a validated note from the assigned visit with numeric optional measurements', async ({ page }) => {
  await page.route('**/api/medical-records?*', route => route.fulfill({ json: list() }));
  let writes = 0;
  let finish;
  await page.route('**/api/appointments/' + appointmentId, route => route.fulfill({ json: { appointment } }));
  await page.route('**/api/medical-records', async route => {
    writes++;
    expect(route.request().postDataJSON()).toEqual({ appointmentId, symptoms: note.symptoms, diagnosis: note.diagnosis, observations: '', vitals: { temperatureC: 37.2, weightKg: 70.5 } });
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({ status: 201, json: { medicalRecord: note } });
  });
  await page.route('**/api/medical-records/' + recordId, route => route.fulfill({ json: { medicalRecord: note } }));
  await login(page);
  await navigate(page, '/appointments/' + appointmentId);
  await page.getByRole('link', { name: 'Create medical note', exact: true }).click();
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await expect(page.getByText('Use 2 to 1000 characters.')).toBeVisible();
  expect(writes).toBe(0);
  await page.getByLabel('Symptoms', { exact: true }).fill('  ' + note.symptoms + '  ');
  await page.getByLabel('Diagnosis', { exact: true }).fill(note.diagnosis);
  await page.getByLabel('Weight (kg)', { exact: true }).fill('0');
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await expect(page.getByText('Enter a weight greater than zero in kilograms.')).toBeVisible();
  await page.getByLabel('Weight (kg)', { exact: true }).fill('70.5');
  await page.getByLabel('Temperature (°C)', { exact: true }).fill('37.2');
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled();
  await expect.poll(() => Boolean(finish)).toBe(true);
  finish();
  await expect(page.getByText('Medical note saved successfully.')).toBeVisible();
  await expect(page).toHaveURL(/\/medical-records$/);
  await page.getByRole('link', { name: 'View saved record', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Medical note details', exact: true })).toBeVisible();
  expect(writes).toBe(1);
});

test('duplicate and permission errors retain the draft and expose visit-note recovery', async ({ page }) => {
  let status = 409;
  let writes = 0;
  await page.route('**/api/appointments/' + appointmentId, route => route.fulfill({ json: { appointment } }));
  await page.route('**/api/medical-records', route => { writes++; return route.fulfill({ status, json: {} }); });
  await page.route('**/api/medical-records?*', route => route.fulfill({ json: list() }));
  await login(page);
  await openNew(page);
  await page.getByLabel('Symptoms', { exact: true }).fill(note.symptoms);
  await page.getByLabel('Diagnosis', { exact: true }).fill(note.diagnosis);
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('A note already exists');
  await expect(page.getByLabel('Symptoms', { exact: true })).toHaveValue(note.symptoms);
  status = 403;
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('An active doctor profile is required to write medical notes.');
  await page.getByRole('link', { name: 'View visit notes', exact: true }).click();
  await expect(page.getByRole('table')).toContainText(note.diagnosis);
  expect(writes).toBe(2);
});

test('editing sends a full measurement object and clears empty fields without identity metadata', async ({ page }) => {
  let stored = note;
  await page.route('**/api/medical-records/' + recordId, async route => {
    if (route.request().method() === 'PATCH') {
      const body = route.request().postDataJSON();
      expect(body).toEqual({ symptoms: note.symptoms, diagnosis: 'Updated fictional diagnosis', observations: '', vitals: {} });
      stored = { ...note, ...body };
    }
    await route.fulfill({ json: { medicalRecord: stored } });
  });
  await login(page);
  await navigate(page, '/medical-records/' + recordId + '/edit');
  await expect(page.getByLabel('Temperature (°C)', { exact: true })).toHaveValue('37');
  await page.getByLabel('Diagnosis', { exact: true }).fill('Updated fictional diagnosis');
  await page.getByLabel('Observations (optional)', { exact: true }).fill('');
  await page.getByLabel('Temperature (°C)', { exact: true }).fill('');
  await page.getByLabel('Weight (kg)', { exact: true }).fill('');
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await expect(page.getByText('Medical note saved successfully.')).toBeVisible();
  await expect(page.getByText('Updated fictional diagnosis', { exact: true })).toBeVisible();
});

test('finalization confirms, sends no body and locks direct editing', async ({ page }) => {
  let stored = note;
  let writes = 0;
  let finish;
  await page.route('**/api/medical-records/' + recordId, route => route.fulfill({ json: { medicalRecord: stored } }));
  await page.route('**/api/medical-records/' + recordId + '/finalize', async route => {
    writes++;
    expect(route.request().postData()).toBeNull();
    await new Promise(resolve => { finish = resolve; });
    stored = finalNote;
    await route.fulfill({ json: { medicalRecord: stored } });
  });
  await login(page);
  await navigate(page, '/medical-records/' + recordId);
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Finalize note', exact: true }).click();
  expect(writes).toBe(0);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Finalize note', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Refresh details', exact: true })).toBeDisabled();
  await expect.poll(() => Boolean(finish)).toBe(true);
  finish();
  await expect(page.getByText('Medical note finalized successfully.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit medical note', exact: true })).toHaveCount(0);
  await navigate(page, '/medical-records/' + recordId + '/edit');
  await expect(page.getByRole('alert')).toHaveText('Finalized notes can only be changed through a linked correction draft.');
  await expect(page.getByRole('button', { name: 'Save draft', exact: true })).toHaveCount(0);
});

test('correction requires a reason, keeps original intact and opens a separate editable draft', async ({ page }) => {
  let correction = { ...note, _id: correctionId, correctionOf: recordId, correctionReason: 'Correct a fictional entry' };
  let writes = 0;
  await page.route('**/api/medical-records/' + recordId, route => route.fulfill({ json: { medicalRecord: finalNote } }));
  await page.route('**/api/medical-records/' + correctionId, async route => {
    if (route.request().method() === 'PATCH') {
      writes++;
      correction = { ...correction, ...route.request().postDataJSON() };
    }
    await route.fulfill({ json: { medicalRecord: correction } });
  });
  await page.route('**/api/medical-records/' + correctionId + '/finalize', async route => {
    writes++;
    expect(route.request().postData()).toBeNull();
    correction = { ...correction, status: 'finalized', finalizedAt: finalNote.finalizedAt };
    await route.fulfill({ json: { medicalRecord: correction } });
  });
  await page.route('**/api/medical-records/' + recordId + '/corrections', async route => {
    writes++;
    expect(route.request().postDataJSON()).toEqual({ reason: 'Correct a fictional entry' });
    await route.fulfill({ status: 201, json: { medicalRecord: correction } });
  });
  await login(page);
  await navigate(page, '/medical-records/' + recordId);
  await page.getByRole('button', { name: 'Create correction draft', exact: true }).click();
  await expect(page.getByText('Give a correction reason with 3 to 500 characters.')).toBeVisible();
  expect(writes).toBe(0);
  await page.getByLabel('Correction reason', { exact: true }).fill('  Correct a fictional entry  ');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Create correction draft', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('/medical-records/' + correctionId + '$'));
  await expect(page.getByText('Linked correction', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'View original note', exact: true })).toHaveAttribute('href', '/medical-records/' + recordId);
  await page.getByRole('link', { name: 'Edit medical note', exact: true }).click();
  await page.getByLabel('Diagnosis', { exact: true }).fill('Corrected fictional diagnosis');
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await expect(page.getByText('Corrected fictional diagnosis', { exact: true })).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Finalize note', exact: true }).click();
  await expect(page.getByText('Medical note finalized successfully.')).toBeVisible();
  await page.getByRole('link', { name: 'View original note', exact: true }).click();
  await expect(page.getByText(note.diagnosis, { exact: true })).toBeVisible();
  await expect(page.getByLabel('Correction reason', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit medical note', exact: true })).toHaveCount(0);
  expect(writes).toBe(3);
});

test('stale finalization and existing correction conflicts recover by refreshing and viewing visit notes', async ({ page }) => {
  let stored = note;
  await page.route('**/api/medical-records/' + recordId, route => route.fulfill({ json: { medicalRecord: stored } }));
  await page.route('**/api/medical-records/' + recordId + '/finalize', async route => {
    stored = finalNote;
    await route.fulfill({ status: 409, json: {} });
  });
  await page.route('**/api/medical-records/' + recordId + '/corrections', route => route.fulfill({ status: 409, json: {} }));
  await page.route('**/api/medical-records?*', route => route.fulfill({ json: list([finalNote, { ...note, _id: correctionId, correctionOf: recordId }]) }));
  await login(page);
  await navigate(page, '/medical-records/' + recordId);
  page.on('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Finalize note', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('The note changed');
  await page.getByRole('button', { name: 'Refresh details', exact: true }).click();
  await page.getByLabel('Correction reason', { exact: true }).fill('Correct a fictional entry');
  await page.getByRole('button', { name: 'Create correction draft', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('correction already exists');
  await expect(page.getByLabel('Correction reason', { exact: true })).toHaveValue('Correct a fictional entry');
  await page.getByRole('link', { name: 'View visit notes', exact: true }).click();
  await expect(page.getByText('2 notes · Page 1 of 1')).toBeVisible();
});

test('scheduled visits and missing clinical relationships never show a blank medical form', async ({ page }) => {
  await page.route('**/api/appointments/' + appointmentId, route => route.fulfill({ json: { appointment: { ...appointment, status: 'scheduled' } } }));
  await page.route('**/api/medical-records/' + recordId, route => route.fulfill({ status: 404, json: {} }));
  await login(page);
  await navigate(page, '/appointments/' + appointmentId + '/medical-record/new');
  await expect(page.getByRole('alert')).toContainText('Choose your own started or completed visit');
  await expect(page.getByLabel('Symptoms', { exact: true })).toHaveCount(0);
  await navigate(page, '/medical-records/' + recordId);
  await expect(page.getByRole('alert')).toHaveText('The medical note was not found or is unavailable to your account.');
  await expect(page.getByRole('button', { name: 'Finalize note', exact: true })).toHaveCount(0);
  await page.route('**/api/medical-records/' + recordId, route => route.fulfill({ json: { medicalRecord: note } }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText(note.symptoms, { exact: true })).toBeVisible();
});

for (const role of ['hospital_admin', 'receptionist', 'patient', 'hospital_pharmacist', 'external_pharmacist']) {
  test(role + ' has no clinical note navigation or direct access', async ({ page }) => {
    let requests = 0;
    await page.route('**/api/medical-records**', route => { requests++; return route.abort(); });
    await login(page, role);
    await expect(page.getByRole('link', { name: 'Medical records', exact: true })).toHaveCount(0);
    for (const path of ['/medical-records', '/medical-records/' + recordId, '/medical-records/' + recordId + '/edit', '/appointments/' + appointmentId + '/medical-record/new']) {
      await navigate(page, path);
      await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
    }
    expect(requests).toBe(0);
  });
}

test('list retry, empty and invalid filter states and expired writes do not reveal stale records', async ({ page }) => {
  await page.route('**/api/medical-records?*', route => route.fulfill({ status: 503, json: {} }));
  await login(page);
  await navigate(page, '/medical-records');
  await expect(page.getByRole('alert')).toContainText('Unable to load medical notes');
  await page.route('**/api/medical-records?*', route => route.fulfill({ json: list([]) }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText('No medical notes found. Choose another filter or visit.')).toBeVisible();
  await navigate(page, '/medical-records?patientId=bad-id');
  await expect(page.getByRole('alert')).toContainText('Check the medical record filters');
  await page.route('**/api/medical-records/' + recordId, route => route.fulfill({ json: { medicalRecord: note } }));
  await page.route('**/api/medical-records/' + recordId + '/finalize', route => route.fulfill({ status: 401, json: {} }));
  await navigate(page, '/medical-records/' + recordId);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Finalize note', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('medical text stays unchanged across languages and mobile dark mode with fixed LTR fields', async ({ page }, testInfo) => {
  await page.route('**/api/medical-records/' + recordId, route => route.fulfill({ json: { medicalRecord: note } }));
  await login(page);
  await navigate(page, '/medical-records/' + recordId + '/edit');
  await page.getByLabel('Symptoms', { exact: true }).fill('Fictional text پاتې نښې');
  const x = (await page.locator('#note-temperature').boundingBox()).x;
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('medical-note-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
  for (const language of ['ps', 'fa']) {
    await page.locator('#ui-language').selectOption(language);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('#note-symptoms')).toHaveValue('Fictional text پاتې نښې');
    expect((await page.locator('#note-temperature').boundingBox()).x).toBe(x);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  if (await page.locator('#app-sidebar').isVisible()) await page.locator('button[aria-controls="app-sidebar"]').click();
  await page.evaluate(() => scrollTo(0, 0));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('medical-note-dari-mobile-dark.png'), fullPage: true });
  await page.locator('#ui-language').selectOption('ps');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath('medical-note-pashto-mobile-dark.png'), fullPage: true });
});
