import { test, expect } from './browserTest.js';

// خیالي API ځوابونه کاروو؛ د کاروونکي ناروغان او database نه بدلوو.
const patient = {
  _id: '507f1f77bcf86cd799439011', name: 'Fictional Patient', dateOfBirth: '1995-06-15T00:00:00.000Z',
  gender: 'male', phone: '+93 700 000 000', address: 'Fictional Kabul address',
  relatives: 'Previous fictional family contact',
  relativeName: 'Fictional Brother', relativeRelationship: 'Brother',
  relativePhone: '+93 711 222 333', relativeAddress: 'Fictional Kandahar address',
  relativeNotes: 'Fictional emergency contact; available in the afternoon',
};

async function login(page, role = 'hospital_admin') {
  await page.route('**/api/patients/*/account-link', route => route.fulfill({ json: { link: null, version: 0 } }));
  await page.route('**/api/auth/users?*', route => route.fulfill({ json: { users: [], pagination: { totalPages: 0 } } }));
  const user = { id: 'fictional-user', name: 'Fictional Staff', email: 'staff@example.test', role };
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { token: 'patient-test-token', user } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { role, notifications: { unread: 0 }, generatedAt: '2026-12-07T06:00:00Z' } } }));
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByLabel('Account role').selectOption(role);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
}

async function openPatients(page) {
  const link = page.getByRole('link', { name: 'Patients', exact: true });
  if (!await link.isVisible()) await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await link.click();
}

async function fillPatient(page) {
  await page.getByLabel('Full name', { exact: true }).fill('  Fictional Patient  ');
  await page.getByLabel('Date of birth').fill('1995-06-15');
  await page.getByLabel('Phone number', { exact: true }).fill(patient.phone);
  await page.getByLabel('Gender (optional)').selectOption('male');
  await page.getByLabel('Address (optional)').fill(patient.address);
  await page.getByLabel('Relative full name', { exact: true }).fill('  ' + patient.relativeName + '  ');
  await page.getByLabel('Relationship to patient').fill(patient.relativeRelationship);
  await page.getByLabel('Relative phone number', { exact: true }).fill(patient.relativePhone);
  await page.getByLabel('Relative address', { exact: true }).fill(patient.relativeAddress);
  await page.getByLabel('Additional relative information').fill(patient.relativeNotes);
}

function listResult(patients = [patient], page = 1, total = 1) {
  return { patients, pagination: { page, limit: 10, total, totalPages: Math.ceil(total / 10) } };
}

test('admin searches, pages through server results and views a patient on mobile', async ({ page }, testInfo) => {
  const queries = [];
  await page.route('**/api/patients?*', async route => {
    expect(route.request().headers().authorization).toBe('Bearer patient-test-token');
    const params = new URL(route.request().url()).searchParams;
    const search = params.get('search');
    queries.push({ search, page: params.get('page'), limit: params.get('limit') });
    await route.fulfill({ json: search ? listResult([], 1, 0) : listResult([patient], Number(params.get('page')), 11) });
  });
  await page.route('**/api/patients/' + patient._id, route => route.fulfill({ json: { patient } }));
  await login(page);
  await openPatients(page);
  await expect(page.getByRole('table')).toContainText(patient.name);
  await expect(page.getByRole('button', { name: 'Previous', exact: true })).toBeDisabled();
  await page.screenshot({ path: testInfo.outputPath('patients-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('11 patients · Page 2 of 2')).toBeVisible();
  await page.getByLabel('Search by name or phone').fill('Nobody+');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByText('No patients found. Try another search or page.')).toBeVisible();
  expect(queries).toContainEqual({ search: 'Nobody+', page: '1', limit: '10' });
  await page.getByLabel('Search by name or phone').fill('');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('table')).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('patients-mobile.png'), fullPage: true });
  await page.getByRole('link', { name: 'View ' + patient.name }).click();
  await expect(page.getByRole('heading', { name: patient.name })).toBeVisible();
  await expect(page.getByText(patient.address)).toBeVisible();
});

test('receptionist validates registration and saves one patient without creating a login account', async ({ page }, testInfo) => {
  const registeredPatient = { ...patient, relatives: '' };
  let requests = 0;
  let finish;
  await page.route('**/api/patients?*', route => route.fulfill({ json: listResult() }));
  await page.route('**/api/patients', async route => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().headers().authorization).toBe('Bearer patient-test-token');
    expect(route.request().postDataJSON()).toEqual({ name: patient.name, dateOfBirth: '1995-06-15', gender: 'male', phone: patient.phone, address: patient.address, relatives: '', relativeName: patient.relativeName, relativeRelationship: patient.relativeRelationship, relativePhone: patient.relativePhone, relativeAddress: patient.relativeAddress, relativeNotes: patient.relativeNotes });
    requests++;
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({ status: 201, json: { message: 'Patient registered successfully', patient: registeredPatient } });
  });
  await page.route('**/api/patients/' + patient._id, route => route.fulfill({ json: { patient: registeredPatient } }));
  await login(page, 'receptionist');
  await openPatients(page);
  await page.getByRole('link', { name: 'Register patient', exact: true }).click();
  await page.getByRole('button', { name: 'Save patient' }).click();
  await expect(page.getByText('Enter at least 2 characters.')).toBeVisible();
  await expect(page.getByText('Enter 7 to 15 digits, with an optional country code.')).toBeVisible();
  expect(requests).toBe(0);
  await fillPatient(page);
  await page.getByLabel('Relative address', { exact: true }).fill('x'.repeat(301));
  await page.getByRole('button', { name: 'Save patient' }).click();
  await expect(page.getByText('Use at most 300 characters.')).toBeVisible();
  expect(requests).toBe(0);
  await page.getByLabel('Relative address', { exact: true }).fill(patient.relativeAddress);
  await page.getByLabel('Relative phone number', { exact: true }).fill('abc');
  await page.getByRole('button', { name: 'Save patient' }).click();
  await expect(page.getByText('Enter 7 to 15 digits, with an optional country code.')).toBeVisible();
  expect(requests).toBe(0);
  await page.getByLabel('Relative phone number', { exact: true }).fill(patient.relativePhone);
  await page.getByLabel('Date of birth').fill('2999-01-01');
  await page.getByRole('button', { name: 'Save patient' }).click();
  await expect(page.getByText('Enter a real date of birth that is not in the future.')).toBeVisible();
  expect(requests).toBe(0);
  await page.getByLabel('Date of birth').fill('1995-06-15');
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('patient-form-mobile.png'), fullPage: true });
  await page.getByRole('button', { name: 'Save patient' }).click();
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Save and add another' })).toBeDisabled();
  await expect(page.getByLabel('Full name', { exact: true })).toBeDisabled();
  await expect.poll(() => Boolean(finish)).toBe(true);
  finish();
  await expect(page.getByText('Patient registered successfully.')).toBeVisible();
  await expect(page).toHaveURL(/\/patients$/);
  await expect(page.getByRole('table')).toContainText(patient.name);
  await expect(page.getByRole('row').filter({ hasText: patient.name })).toHaveClass(/bg-success-soft/);
  await expect(page.getByText('Newly registered', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'View saved patient' }).click();
  await expect(page.getByRole('heading', { name: patient.name })).toBeVisible();
  await expect(page.getByText(patient.relativeName, { exact: true })).toBeVisible();
  expect(requests).toBe(1);
});

test('save and add another clears only a confirmed registration and retains a failed next entry', async ({ page }) => {
  const second = { ...patient, _id: '607f1f77bcf86cd799439022', name: 'Fictional Second Patient' };
  const registered = [];
  let writes = 0;
  let finish;
  await page.route('**/api/patients?*', route => route.fulfill({ json: listResult(registered, 1, registered.length) }));
  await page.route('**/api/patients', async route => {
    writes++;
    const body = route.request().postDataJSON();
    if (writes === 1) await new Promise(resolve => { finish = resolve; });
    if (writes === 2) return route.fulfill({ status: 503, json: {} });
    const saved = { ...(writes === 1 ? patient : second), ...body };
    registered.unshift(saved);
    await route.fulfill({ status: 201, json: { patient: saved } });
  });
  await login(page, 'receptionist');
  await openPatients(page);
  await page.getByRole('link', { name: 'Register patient', exact: true }).click();
  await page.getByRole('button', { name: 'Save and add another' }).click();
  await expect(page.getByText('Enter at least 2 characters.')).toBeVisible();
  expect(writes).toBe(0);
  await fillPatient(page);
  await page.getByRole('button', { name: 'Save and add another' }).click();
  await expect.poll(() => Boolean(finish)).toBe(true);
  await expect(page.getByLabel('Full name', { exact: true })).toHaveValue('  Fictional Patient  ');
  await expect(page.getByRole('button', { name: 'Save and add another' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  finish();
  await expect(page).toHaveURL(/\/patients\/new$/);
  await expect(page.getByRole('status').filter({ hasText: 'Patient registered successfully.' })).toContainText(patient.name);
  for (const label of ['Full name', 'Date of birth', 'Phone number', 'Address (optional)', 'Relative full name', 'Relationship to patient', 'Relative phone number', 'Relative address', 'Additional relative information']) {
    await expect(page.getByLabel(label, { exact: true })).toHaveValue('');
  }
  await expect(page.getByLabel('Gender (optional)')).toHaveValue('unspecified');
  await expect(page.getByLabel('Full name', { exact: true })).toBeFocused();
  await page.getByLabel('Full name', { exact: true }).fill(second.name);
  await page.getByLabel('Date of birth').fill('1995-06-15');
  await page.getByLabel('Phone number', { exact: true }).fill(second.phone);
  await page.getByRole('button', { name: 'Save and add another' }).click();
  await expect(page.getByRole('alert')).toContainText('Unable to save');
  await expect(page.getByLabel('Full name', { exact: true })).toHaveValue(second.name);
  await expect(page.getByLabel('Phone number', { exact: true })).toHaveValue(second.phone);
  // Enter عادي خوندي کول دي؛ د بل ثبت حالت نه تکراروي.
  await page.getByLabel('Phone number', { exact: true }).press('Enter');
  await expect(page).toHaveURL(/\/patients$/);
  await expect(page.getByRole('table')).toContainText(second.name);
  await expect(page.getByRole('row').filter({ hasText: second.name })).toHaveClass(/bg-success-soft/);
  await expect(page.getByRole('row').filter({ hasText: patient.name })).not.toHaveClass(/bg-success-soft/);
  expect(writes).toBe(3);
  expect(registered).toHaveLength(2);
});

test('new registration actions translate in all languages and fit a small screen', async ({ page }, testInfo) => {
  await page.route('**/api/patients?*', route => route.fulfill({ json: listResult() }));
  await page.setViewportSize({ width: 375, height: 812 });
  await login(page);
  await openPatients(page);
  await page.getByRole('link', { name: 'Register patient', exact: true }).click();
  for (const [language, label] of [['en', 'Save and add another'], ['ps', 'خوندي کړه او بل ثبت کړه'], ['fa', 'ذخیره و ثبت مورد بعدی']]) {
    await page.locator('#ui-language').selectOption(language);
    await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.screenshot({ path: testInfo.outputPath('patient-registration-actions-mobile.png'), fullPage: true });
});

test('admin edits loaded details, preserves input after failure and confirms the saved record', async ({ page }) => {
  let stored = { ...patient };
  let saves = 0;
  await page.route('**/api/patients?*', route => route.fulfill({ json: listResult() }));
  await page.route('**/api/patients/' + patient._id, async route => {
    if (route.request().method() === 'PATCH') {
      saves++;
      expect(route.request().postDataJSON()).toEqual({ name: patient.name, dateOfBirth: '1995-06-15', gender: 'male', phone: '+93 711 000 000', address: '', relatives: patient.relatives, relativeName: patient.relativeName, relativeRelationship: patient.relativeRelationship, relativePhone: patient.relativePhone, relativeAddress: 'Fictional Herat address', relativeNotes: patient.relativeNotes });
      if (saves === 1) {
        await route.fulfill({ status: 503, json: {} });
        return;
      }
      stored.phone = '+93 711 000 000';
      stored.address = '';
      stored.relativeAddress = 'Fictional Herat address';
    }
    await route.fulfill({ json: { patient: stored } });
  });
  await login(page);
  await openPatients(page);
  await page.getByRole('link', { name: 'View ' + patient.name }).click();
  await page.getByRole('link', { name: 'Edit patient' }).click();
  await expect(page.getByRole('button', { name: 'Save and add another' })).toHaveCount(0);
  await expect(page.getByLabel('Date of birth')).toHaveValue('1995-06-15');
  await expect(page.getByLabel('Previous relatives information')).toHaveValue(patient.relatives);
  await expect(page.getByLabel('Relative full name', { exact: true })).toHaveValue(patient.relativeName);
  await page.getByLabel('Relative address', { exact: true }).fill('Fictional Herat address');
  await page.getByLabel('Phone number', { exact: true }).fill('+93 711 000 000');
  await page.getByLabel('Address (optional)').fill('');
  await page.getByRole('button', { name: 'Save patient' }).click();
  await expect(page.getByRole('alert')).toContainText('Unable to save');
  await expect(page.getByLabel('Phone number', { exact: true })).toHaveValue('+93 711 000 000');
  await page.getByRole('button', { name: 'Save patient' }).click();
  await expect(page.getByText('Patient updated successfully.')).toBeVisible();
  await expect(page.getByText('+93 711 000 000', { exact: true })).toBeVisible();
  await expect(page.getByText('Not provided', { exact: true })).toBeVisible();
  await expect(page.getByText('Fictional Herat address', { exact: true })).toBeVisible();
  await expect(page.getByText(patient.relatives, { exact: true })).toBeVisible();
});

test('doctor reads server-scoped patients and cannot open registration or editing', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/patients**', async route => {
    requests++;
    expect(route.request().method()).toBe('GET');
    await route.fulfill({ json: route.request().url().includes('?') ? listResult() : { patient } });
  });
  await login(page, 'doctor');
  await openPatients(page);
  await expect(page.getByRole('table')).toContainText(patient.name);
  await expect(page.getByRole('link', { name: 'Register patient', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'View ' + patient.name }).click();
  await expect(page.getByRole('heading', { name: patient.name })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit patient' })).toHaveCount(0);
  const reads = requests;
  // ننوتل په حافظه کې دي، نو direct route د client-side navigation له لارې ازمویو.
  await page.evaluate(() => { history.pushState(null, '', '/patients/new'); dispatchEvent(new PopStateEvent('popstate')); });
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
  await page.evaluate(id => { history.pushState(null, '', '/patients/' + id + '/edit'); dispatchEvent(new PopStateEvent('popstate')); }, patient._id);
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
  expect(requests).toBe(reads);
});

for (const role of ['patient', 'hospital_pharmacist', 'external_pharmacist']) {
  test(role + ' has no patient navigation or direct record access', async ({ page }) => {
    let requests = 0;
    await page.route('**/api/patients**', route => { requests++; return route.abort(); });
    await login(page, role);
    await expect(page.getByRole('link', { name: 'Patients', exact: true })).toHaveCount(0);
    for (const path of ['/patients', '/patients/new', '/patients/' + patient._id, '/patients/' + patient._id + '/edit']) {
      await page.evaluate(path => { history.pushState(null, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
      await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
    }
    expect(requests).toBe(0);
  });
}

test('list failures hide patient data, support retry and handle expired sessions', async ({ page }) => {
  await page.route('**/api/patients?*', route => route.fulfill({ json: listResult() }));
  await login(page);
  await openPatients(page);
  await expect(page.getByRole('table')).toContainText(patient.name);
  await page.route('**/api/patients?*', route => route.fulfill({ status: 403, json: {} }));
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('cannot view these patient records');
  await expect(page.getByRole('table')).toHaveCount(0);
  await page.route('**/api/patients?*', route => route.fulfill({ json: listResult() }));
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('table')).toContainText(patient.name);
  await page.route('**/api/patients?*', route => route.fulfill({ status: 401, json: {} }));
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('unavailable patient details and edit forms can retry without showing a blank editable record', async ({ page }) => {
  await page.route('**/api/patients?*', route => route.fulfill({ json: listResult() }));
  await page.route('**/api/patients/' + patient._id, route => route.fulfill({ status: 404, json: {} }));
  await login(page);
  await openPatients(page);
  await page.getByRole('link', { name: 'View ' + patient.name }).click();
  await expect(page.getByRole('alert')).toContainText('Patient record not found');
  await expect(page.getByRole('link', { name: 'Edit patient' })).toHaveCount(0);
  await page.route('**/api/patients/' + patient._id, route => route.fulfill({ json: { patient } }));
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: patient.name })).toBeVisible();
  await page.route('**/api/patients/' + patient._id, route => route.fulfill({ status: 404, json: {} }));
  await page.getByRole('link', { name: 'Edit patient' }).click();
  await expect(page.getByRole('alert')).toHaveText('Patient record not found.');
  await expect(page.getByRole('button', { name: 'Save patient' })).toHaveCount(0);
  await page.route('**/api/patients/' + patient._id, route => route.fulfill({ json: { patient } }));
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByLabel('Full name', { exact: true })).toHaveValue(patient.name);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Patient details' })).toBeVisible();
});
