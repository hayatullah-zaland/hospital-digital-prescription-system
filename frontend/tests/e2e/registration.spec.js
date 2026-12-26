import { test, expect, isWorkspaceBackgroundRequest } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

// خیالي API ځوابونه کاروو؛ دا ازموینې اصلي database نه بدلوي.
const doctorId = '507f1f77bcf86cd799439011';
const otherDoctorId = '507f1f77bcf86cd799439012';
const patientId = '607f1f77bcf86cd799439022';
const visitId = '707f1f77bcf86cd799439033';
const ingredientId = '807f1f77bcf86cd799439044';
const secondIngredientId = '807f1f77bcf86cd799439045';
const thirdIngredientId = '807f1f77bcf86cd799439046';
const medicineId = '907f1f77bcf86cd799439055';
const date = '2099-05-04';
const patient = { _id: patientId, name: 'Fictional Patient', phone: '+93700000000' };
const doctor = { _id: doctorId, name: 'Fictional Doctor' };
const visit = { _id: visitId, patient, doctor, status: 'in_progress', startAt: '2026-01-01T04:30:00Z', endAt: '2026-01-01T05:00:00Z' };
const ingredients = [ingredientId, secondIngredientId, thirdIngredientId].map((_id, index) => ({ _id, code: 'DEMO-' + index, name: 'Fictional Ingredient ' + index }));
const medicine = { _id: medicineId, code: 'DEMO-MED', name: 'Fictional Medicine', isActive: true, strength: '10 demo units', form: 'tablet', ingredients: [ingredients[0]] };
function list(key, records) { return { [key]: records, pagination: { page: 1, limit: 10, total: records.length, totalPages: Math.ceil(records.length / 10) } }; }
const scenarios = [
  { name: 'users', path: '/users/new', base: '/auth/users', key: 'users', result: 'user', save: 'Create account', fields: { name: 'Full name', email: 'Email address', password: 'Password' } },
  { name: 'doctors', path: '/doctors/new', base: '/doctors', key: 'doctors', result: 'doctor', save: 'Save profile', fields: { specialization: 'Specialization', department: 'Department', registrationNumber: 'Registration number' } },
  { name: 'ingredients', path: '/ingredients', open: 'Register ingredient', base: '/ingredients', key: 'ingredients', result: 'ingredient', save: 'Save catalog record', fields: { code: 'Catalog code', name: 'Catalog name' } },
  { name: 'medicines', path: '/medicines', open: 'Register medicine', base: '/medicines', key: 'medicines', result: 'medicine', save: 'Save catalog record', fields: { code: 'Catalog code', name: 'Catalog name', strength: 'Strength' } },
  { name: 'pharmacies', path: '/pharmacies', open: 'Register pharmacy', base: '/pharmacies', key: 'pharmacies', result: 'pharmacy', save: 'Register pharmacy', fields: { code: 'Pharmacy code', name: 'Pharmacy name (2–100)', reason: 'Reason (2–500)' } },
  { name: 'allergies', path: '/patients/' + patientId + '/allergies', open: 'Record allergy report', base: '/patients/' + patientId + '/allergies', key: 'allergies', result: 'allergy', save: 'Save allergy report', role: 'doctor', fields: { substance: 'Reported substance', reaction: 'Reported reaction' } },
  { name: 'rules', path: '/interaction-rules', open: 'Register interaction rule', base: '/interaction-rules', key: 'rules', result: 'rule', save: 'Register interaction rule', fields: {} },
  { name: 'appointments', path: '/appointments/new', base: '/appointments', key: 'appointments', result: 'appointment', save: 'Book appointment', fields: {} },
];

async function setup(page, scenario, language = 'en') {
  const writes = [];
  const records = [];
  const users = [doctorId, otherDoctorId].map((_id, index) => ({ _id, name: 'Fictional Doctor ' + index, email: 'doctor' + index + '@example.test', role: 'doctor', isActive: true }));
  await page.addInitScript(({ language }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-registration-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: 'dark' }));
  }, { language });
  await page.route(/^https?:\/\/[^/]+\/api\//, async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api', '');
    if (isWorkspaceBackgroundRequest(request) || path === '/notifications') return route.fallback();
    if (path === '/auth/me') return route.fulfill({ json: { user: { id: doctorId, name: 'Fictional Staff', role: scenario.role || 'hospital_admin' } } });
    if (path === scenario.base && request.method() === 'POST') {
      const body = request.postDataJSON();
      writes.push(body);
      const record = { ...body, _id: String(writes.length).padStart(24, '0'), createdAt: new Date().toISOString(), version: 0 };
      if (scenario.result === 'user') { record.id = record._id; record.isActive = true; delete record.password; }
      if (scenario.result === 'doctor') record.user = users.find(user => user._id === body.userId);
      if (scenario.result === 'medicine') record.ingredients = [ingredients[0]];
      if (scenario.result === 'pharmacy') record.approvalStatus = 'pending';
      if (scenario.result === 'allergy') record.verificationStatus = 'unconfirmed';
      if (scenario.result === 'rule') record.ingredients = body.ingredientIds;
      if (scenario.result === 'appointment') Object.assign(record, { patient, doctor, status: 'scheduled', startAt: date + 'T04:30:00Z' });
      records.unshift(record);
      return route.fulfill({ status: 201, json: { [scenario.result]: record } });
    }
    if (path === scenario.base && request.method() === 'GET') return route.fulfill({ json: list(scenario.key, records) });
    const choices = {
      '/auth/users': list('users', users), '/patients': list('patients', [patient]),
      '/doctors': list('doctors', [{ _id: visitId, user: doctor, specialization: 'General Medicine' }]),
      '/ingredients': list('ingredients', ingredients), '/medicines': list('medicines', [medicine]),
      ['/patients/' + patientId]: { patient }, ['/appointments/' + visitId]: { appointment: visit },
      '/appointments': list('appointments', [visit]), '/medical-records': list('medicalRecords', records), '/prescriptions': list('prescriptions', records),
    };
    if (path.endsWith('/slots')) return route.fulfill({ json: { slots: [{ startTime: '09:00', endAt: date + 'T05:00:00Z' }, { startTime: '09:30', endAt: date + 'T05:30:00Z' }] } });
    if (choices[path]) return route.fulfill({ json: choices[path] });
    return route.fulfill({ status: 500, json: { message: 'Unexpected mocked request' } });
  });
  return { writes, records };
}

async function fill(page, scenario, index = 1) {
  const values = { name: 'Fictional Entry ' + index, email: 'fictional' + index + '@example.test', password: 'ExamplePassphrase123!', code: 'DEMO-' + index, specialization: 'General Medicine', department: 'Outpatient', registrationNumber: 'DEMO-' + index, strength: '10 demo units', reason: 'Fictional teaching entry', substance: 'Fictional substance ' + index, reaction: 'Fictional reaction' };
  for (const [field, label] of Object.entries(scenario.fields)) await page.getByLabel(label, { exact: true }).fill(values[field]);
  if (scenario.name === 'doctors') await page.getByLabel('Doctor login account', { exact: true }).selectOption(index === 1 ? doctorId : otherDoctorId);
  if (scenario.name === 'medicines') {
    await page.getByLabel('Choose simulated ingredient', { exact: true }).selectOption(ingredientId);
    await page.getByRole('button', { name: 'Add ingredient', exact: true }).click();
  }
  if (scenario.name === 'rules') {
    await page.getByRole('group', { name: 'First ingredient', exact: true }).getByLabel('Choose simulated ingredient', { exact: true }).selectOption(ingredientId);
    await page.getByRole('group', { name: 'Second ingredient', exact: true }).getByLabel('Choose simulated ingredient', { exact: true }).selectOption(index === 1 ? secondIngredientId : thirdIngredientId);
    await page.getByLabel('Simulated rule outcome', { exact: true }).selectOption('warning');
  }
  if (scenario.name === 'appointments') {
    await page.getByLabel('Choose patient', { exact: true }).selectOption(patientId);
    await page.getByLabel('Choose doctor', { exact: true }).selectOption(doctorId);
    await page.getByLabel('Appointment date', { exact: true }).fill(date);
    await page.getByRole('radio', { name: index === 1 ? '09:00 – 09:30' : '09:30 – 10:00' }).check();
  }
}

for (const scenario of scenarios) {
  test(scenario.name + ': repeat entry clears only after success, then normal save shows the latest record', async ({ page }) => {
    const { writes, records } = await setup(page, scenario);
    if (scenario.name === 'rules') page.on('dialog', dialog => dialog.accept());
    await page.goto(scenario.path);
    if (scenario.open) await page.getByRole('button', { name: scenario.open, exact: true }).click();
    await fill(page, scenario);
    await page.getByRole('button', { name: 'Save and add another', exact: true }).click();
    await expect(page.getByRole('link', { name: 'View saved record', exact: true })).toBeVisible();
    expect(writes.length).toBe(1);
    await expect(page).toHaveURL(scenario.path);
    for (const label of Object.values(scenario.fields)) await expect(page.getByLabel(label, { exact: true })).toHaveValue('');
    if (scenario.name === 'doctors') await expect(page.getByLabel('Doctor login account', { exact: true })).toHaveValue('');
    if (scenario.name === 'medicines') {
      await expect(page.getByRole('button', { name: /^Remove ingredient / })).toHaveCount(0);
      await expect(page.getByText('0 of 10 ingredients selected', { exact: true })).toBeVisible();
    }
    if (scenario.name === 'appointments') {
      await expect(page.getByLabel('Choose patient', { exact: true })).toHaveValue('');
      await expect(page.getByLabel('Choose doctor', { exact: true })).toHaveValue('');
      await expect(page.getByRole('radio')).toHaveCount(0);
    }
    if (scenario.name === 'rules') await expect(page.getByLabel('Simulated rule outcome', { exact: true })).toHaveValue('');
    await fill(page, scenario, 2);
    await page.getByRole('button', { name: scenario.save, exact: true }).click();
    let listPath = scenario.path.replace('/new', '');
    await expect(page).toHaveURL(listPath);
    expect(writes.length).toBe(2);
    const last = records[0];
    const id = scenario.name === 'doctors' ? otherDoctorId : last._id;
    await expect(page.getByRole('link', { name: 'View saved record', exact: true })).toHaveAttribute('href', listPath + '/' + id);
    await expect(page.locator('tbody tr.bg-success-soft')).toHaveCount(1);
    expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toContain('ExamplePassphrase');
  });
}

test('repeat entry preserves input on failure, locks both actions and returns to the list after cancel', async ({ page }) => {
  const scenario = scenarios.find(item => item.name === 'ingredients');
  await setup(page, scenario);
  let writes = 0;
  let finish;
  await page.route('**/api/ingredients', async route => {
    writes++;
    if (writes === 1) return route.fulfill({ status: 409, json: {} });
    await new Promise(resolve => { finish = resolve; });
    return route.fulfill({ status: 201, json: { ingredient: { _id: ingredientId } } });
  });
  await page.goto('/ingredients?search=Old&page=2');
  await page.getByRole('button', { name: 'Register ingredient', exact: true }).click();
  await fill(page, scenario);
  await page.getByRole('button', { name: 'Save and add another', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByLabel('Catalog code')).toHaveValue('DEMO-1');
  await expect(page.getByRole('link', { name: 'View saved record' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Save and add another', exact: true }).click();
  await expect.poll(() => Boolean(finish)).toBe(true);
  await expect(page.getByRole('button', { name: 'Save and add another', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Saving…', exact: true })).toBeDisabled();
  finish();
  await expect(page.getByLabel('Catalog code')).toHaveValue('');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Register ingredient', exact: true })).toBeVisible();
  expect(writes).toBe(2);
});

for (const kind of ['medical-record', 'prescription']) {
  test(kind + ': save another draft selects the next visit instead of repeating the same patient form', async ({ page }) => {
    const prescription = kind === 'prescription';
    const scenario = { base: prescription ? '/prescriptions/drafts' : '/medical-records', key: prescription ? 'prescriptions' : 'medicalRecords', result: prescription ? 'prescription' : 'medicalRecord', role: 'doctor' };
    const { writes } = await setup(page, scenario);
    await page.goto('/appointments/' + visitId + '/' + kind + '/new');
    await page.getByLabel('Diagnosis', { exact: true }).fill('Fictional diagnosis');
    if (prescription) {
      await page.getByLabel('Choose active medicine', { exact: true }).selectOption(medicineId);
      await page.getByRole('button', { name: 'Add medicine line', exact: true }).click();
      for (const label of ['Dosage', 'Frequency', 'Duration']) await page.getByLabel(label, { exact: true }).fill('Fictional ' + label);
    } else {
      await page.getByLabel('Symptoms', { exact: true }).fill('Fictional symptoms');
    }
    await page.getByRole('button', { name: 'Save and add another', exact: true }).click();
    await expect(page).toHaveURL('/appointments');
    await expect(page.getByText('Choose the next visit before creating another draft.')).toBeVisible();
    const recordId = '000000000000000000000001';
    await expect(page.getByRole('link', { name: 'View saved record', exact: true })).toHaveAttribute('href', (prescription ? '/prescriptions/' : '/medical-records/') + recordId);
    expect(writes.length).toBe(1);
    expect(writes[0].appointmentId).toBe(visitId);
    expect(await page.evaluate(() => JSON.stringify(history.state))).not.toContain('Fictional diagnosis');
  });
}

for (const language of ['ps', 'fa']) {
  test(language + ': shared registration feedback fits mobile and keeps LTR', async ({ page }, testInfo) => {
    const scenario = scenarios.find(item => item.name === 'users');
    await setup(page, scenario, language);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(scenario.path);
    const t = key => translations[language][key] || key;
    await page.getByLabel(t('Full name'), { exact: true }).fill('Fictional Student');
    await page.getByLabel(t('Email address'), { exact: true }).fill('fictional@example.test');
    await page.getByLabel(t('Password'), { exact: true }).fill('ExamplePassphrase123!');
    await page.getByRole('button', { name: t('Save and add another'), exact: true }).click();
    await expect(page.getByRole('link', { name: t('View saved record'), exact: true })).toBeVisible();
    await expect(page.getByLabel(t('Full name'), { exact: true })).toHaveValue('');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath('registration-' + language + '-mobile.png'), fullPage: true });
  });
}
