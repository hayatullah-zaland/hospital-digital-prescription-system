import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

// یوازې خیالي ځوابونه کاروو؛ د کاروونکي حسابونه او database نه بدلوو.
const doctorId = '507f1f77bcf86cd799439011';
const doctor = {
  _id: '607f1f77bcf86cd799439022', user: { _id: doctorId, name: 'Fictional Doctor' },
  specialization: 'General Medicine', department: 'Outpatient', registrationNumber: 'DEMO-001',
  isActive: true, availability: [{ day: 'saturday', startTime: '08:00', endTime: '12:00' }],
};
const account = { _id: doctorId, name: doctor.user.name, email: 'doctor@example.test', role: 'doctor', isActive: true };

function directory(doctors = [doctor], page = 1, total = doctors.length) {
  return { doctors, pagination: { page, limit: 10, total, totalPages: Math.ceil(total / 10) } };
}

async function login(page, role = 'hospital_admin') {
  const user = { id: role === 'doctor' ? doctorId : 'fictional-staff', name: 'Fictional Staff', email: 'staff@example.test', role };
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { user, token: 'fictional-doctor-token' } }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user } }));
  await page.route('**/api/auth/me/profile', route => route.fulfill({ json: { user } }));
  await page.route('**/api/chatbot/status', route => route.fulfill({ json: { enabled: false } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-08T06:00:00Z' } } }));
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByLabel('Account role').selectOption(role);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
}

async function openDoctors(page) {
  const link = page.getByRole('link', { name: 'Doctors', exact: true });
  if (!await link.isVisible()) await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await link.click();
}

async function navigate(page, path) {
  await page.evaluate(path => { history.pushState(null, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
}

for (const role of ['hospital_admin', 'doctor']) test(role + ' saves a doctor photo, retains it after refresh and removes it', async ({ page }, info) => {
  let stored = { ...doctor, photo: '' };
  await page.route('**/api/doctors?*', route => route.fulfill({ json: directory([stored]) }));
  await page.route('**/api/doctors/' + doctorId, route => {
    if (route.request().method() === 'PATCH') {
      const body = route.request().postDataJSON();
      expect(body.photo === '' || body.photo.startsWith('data:image/jpeg;base64,')).toBe(true);
      stored = { ...stored, ...body };
    }
    return route.fulfill({ json: { doctor: stored } });
  });
  await login(page, role);
  await navigate(page, '/doctors/' + doctorId + '/edit');
  await page.getByLabel('Doctor photo', { exact: true }).setInputFiles({ name: 'invalid.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
  await expect(page.getByRole('alert')).toContainText('Choose a valid PNG or JPEG image');
  const image = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 40; canvas.height = 30;
    const context = canvas.getContext('2d');
    context.fillStyle = '#4f46e5'; context.fillRect(0, 0, 40, 30);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.getByLabel('Doctor photo', { exact: true }).setInputFiles({ name: 'fictional.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') });
  await expect(page.getByText('Click Save profile to keep the doctor photo after refresh.')).toBeVisible();
  await page.getByRole('button', { name: 'Save profile', exact: true }).click();
  await expect(page.locator('.doctor-profile-card img')).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
  await page.reload();
  await expect(page.locator('.doctor-profile-card img')).toHaveAttribute('src', stored.photo);
  expect(await page.locator('.doctor-profile-card img').evaluate(img => img.complete && img.naturalWidth === 192)).toBe(true);
  await page.screenshot({ path: info.outputPath('doctor-profile-' + role + '.png'), fullPage: true });
  await page.getByRole('link', { name: 'Back to doctors' }).click();
  await expect(page.getByRole('table').locator('img')).toHaveAttribute('src', stored.photo);
  await page.getByRole('link', { name: 'View Fictional Doctor' }).click();
  if (role === 'hospital_admin') {
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await page.setViewportSize({ width: 390, height: 844 });
    if (await page.locator('#app-sidebar').isVisible()) await page.locator('button[aria-controls="app-sidebar"]').click();
    for (const language of ['ps', 'fa']) {
      await page.locator('#ui-language').selectOption(language);
      await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(page.getByRole('heading', { name: translations[language]['Doctor profile'], exact: true })).toBeVisible();
      await page.screenshot({ path: info.outputPath('doctor-profile-' + language + '-mobile.png'), fullPage: true });
    }
    await page.locator('#ui-language').selectOption('en');
  }
  await page.getByRole('link', { name: 'Edit doctor profile' }).click();
  await page.getByRole('button', { name: 'Remove image', exact: true }).click();
  await page.getByRole('button', { name: 'Save profile', exact: true }).click();
  await expect(page.locator('.doctor-profile-card')).toBeVisible();
  await expect(page.locator('.doctor-profile-card img')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.doctor-profile-card')).toBeVisible();
  await expect(page.locator('.doctor-profile-card img')).toHaveCount(0);
});

test('admin searches and filters paginated doctors, handles orphaned accounts and retains multilingual layout', async ({ page }, testInfo) => {
  const queries = [];
  await page.route('**/api/doctors?*', async route => {
    expect(route.request().headers().authorization).toBe('Bearer fictional-doctor-token');
    const query = Object.fromEntries(new URL(route.request().url()).searchParams);
    queries.push(query);
    await route.fulfill({ json: directory([doctor, { ...doctor, _id: 'orphan-profile', user: null }], Number(query.page), 11) });
  });
  await page.route('**/api/doctors/' + doctorId, route => route.fulfill({ json: { doctor } }));
  await login(page);
  await openDoctors(page);
  await expect(page.getByRole('table')).toContainText('Account unavailable');
  await expect(page.getByRole('link', { name: 'View Fictional Doctor' })).toHaveAttribute('href', '/doctors/' + doctorId);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('11 doctors · Page 2 of 2')).toBeVisible();
  await page.getByLabel('Search name, specialization or department').fill('General+');
  await page.getByLabel('Profile status').selectOption('false');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByText('11 doctors · Page 1 of 2')).toBeVisible();
  expect(queries).toContainEqual({ search: 'General+', page: '1', limit: '10', isActive: 'false' });
  await page.screenshot({ path: testInfo.outputPath('doctors-desktop.png'), fullPage: true });
  const sidebar = await page.locator('#app-sidebar').boundingBox();
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.locator('#ui-language').selectOption('ps');
  await expect(page.getByRole('heading', { name: 'ډاکټران', exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  expect((await page.locator('#app-sidebar').boundingBox()).x).toBe(sidebar.x);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath('doctors-pashto-dark.png'), fullPage: true });
  await page.locator('#ui-language').selectOption('fa');
  await expect(page.getByRole('heading', { name: 'داکتران', exact: true })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('doctors-dari-mobile.png'), fullPage: true });
});

test('admin creates one doctor login, then a profile without losing the account after a duplicate error', async ({ page }) => {
  let accountSaves = 0;
  let profileSaves = 0;
  let finish;
  await page.route('**/api/doctors?*', route => route.fulfill({ json: directory([]) }));
  await page.route('**/api/auth/users?*', route => route.fulfill({ json: { users: [], pagination: { page: 1, limit: 50, total: 0, totalPages: 0 } } }));
  await page.route('**/api/auth/users', async route => {
    accountSaves++;
    expect(route.request().headers().authorization).toBe('Bearer fictional-doctor-token');
    expect(route.request().postDataJSON()).toEqual({ name: account.name, email: account.email, password: 'ExamplePassphrase123!', role: 'doctor' });
    await route.fulfill({ status: 201, json: { user: { id: doctorId, name: account.name, email: account.email, role: 'doctor' } } });
  });
  await page.route('**/api/doctors', async route => {
    profileSaves++;
    expect(route.request().postDataJSON()).toEqual({ userId: doctorId, specialization: 'General Medicine', department: 'Outpatient', registrationNumber: 'DEMO-001', isActive: true });
    if (profileSaves === 1) {
      await route.fulfill({ status: 409, json: {} });
      return;
    }
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({ status: 201, json: { doctor } });
  });
  await page.route('**/api/doctors/' + doctorId, route => route.fulfill({ json: { doctor } }));
  await login(page);
  await openDoctors(page);
  await page.getByRole('link', { name: 'Add doctor profile' }).click();
  await expect(page.getByText('No doctor accounts on this page. Check another page or create one.')).toBeVisible();
  await page.getByRole('link', { name: 'Create doctor account' }).click();
  await page.getByLabel('Full name').fill(account.name);
  await page.getByLabel('Email address', { exact: true }).fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByText('Doctor login created. Complete the professional profile below.')).toBeVisible();
  await expect(page.getByLabel('Doctor login account')).toHaveValue(doctorId);
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Use 3 to 50 characters.')).toBeVisible();
  expect(profileSaves).toBe(0);
  await page.getByLabel('Specialization', { exact: true }).fill('  General Medicine  ');
  await page.getByLabel('Department', { exact: true }).fill('Outpatient');
  await page.getByLabel('Registration number').fill('DEMO-001');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('alert')).toContainText('Account or registration number is already used');
  await expect(page.getByLabel('Doctor login account')).toHaveValue(doctorId);
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  await expect.poll(() => Boolean(finish)).toBe(true);
  finish();
  await expect(page).toHaveURL(/\/doctors$/);
  await expect(page.getByText('Doctor profile created successfully.')).toBeVisible();
  await page.getByRole('link', { name: 'View saved record', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('/doctors/' + doctorId + '$'));
  await expect(page.getByRole('heading', { name: doctor.user.name })).toBeVisible();
  expect(accountSaves).toBe(1);
  expect(profileSaves).toBe(2);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('ExamplePassphrase');
});

test('account picker loads all account pages with retry and exposes only doctor choices', async ({ page }) => {
  let attempts = 0;
  await page.route('**/api/doctors?*', route => route.fulfill({ json: directory() }));
  await page.route('**/api/auth/users?*', async route => {
    attempts++;
    const pageNumber = Number(new URL(route.request().url()).searchParams.get('page'));
    if (attempts === 1) return route.fulfill({ status: 503, json: {} });
    const users = pageNumber === 1 ? [{ _id: 'admin-id', name: 'Administrator', role: 'hospital_admin' }] : [account];
    await route.fulfill({ json: { users, pagination: { page: pageNumber, limit: 50, total: 51, totalPages: 2 } } });
  });
  await login(page);
  await openDoctors(page);
  await page.getByRole('link', { name: 'Add doctor profile' }).click();
  await expect(page.getByRole('alert')).toHaveText('Unable to load doctor accounts.');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByLabel('Doctor login account').locator('option')).toHaveCount(1);
  await page.getByRole('button', { name: 'Next accounts' }).click();
  await expect(page.getByLabel('Doctor login account').locator('option')).toHaveCount(2);
  await page.getByLabel('Doctor login account').selectOption(doctorId);
  await page.getByRole('button', { name: 'Previous accounts' }).click();
  await expect(page.getByText('Account page 1 of 2')).toBeVisible();
  await expect(page.getByLabel('Doctor login account')).toHaveValue(doctorId);
  await expect(page.getByLabel('Doctor login account').locator('option')).toHaveCount(2);
});

test('admin confirms profile deactivation while retaining weekly availability', async ({ page }) => {
  let stored = { ...doctor };
  let writes = 0;
  await page.route('**/api/doctors?*', route => route.fulfill({ json: directory() }));
  await page.route('**/api/doctors/' + doctorId, async route => {
    if (route.request().method() === 'PATCH') {
      writes++;
      expect(route.request().postDataJSON()).toEqual({ specialization: doctor.specialization, department: doctor.department, registrationNumber: doctor.registrationNumber, isActive: false });
      stored.isActive = false;
    }
    await route.fulfill({ json: { doctor: stored } });
  });
  await login(page);
  await openDoctors(page);
  await page.getByRole('link', { name: 'View Fictional Doctor' }).click();
  await page.getByRole('link', { name: 'Edit doctor profile' }).click();
  await page.getByLabel('Active profile').uncheck();
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Save profile' }).click();
  expect(writes).toBe(0);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Doctor profile updated successfully.')).toBeVisible();
  await expect(page.getByText('Inactive', { exact: true })).toBeVisible();
  await expect(page.getByText('08:00 – 12:00')).toBeVisible();
  expect(writes).toBe(1);
});

test('doctor edits only own specialization and can open an inactive own profile', async ({ page }) => {
  const otherId = '707f1f77bcf86cd799439033';
  let stored = { ...doctor, isActive: false };
  let reads = 0;
  await page.route('**/api/doctors?*', route => route.fulfill({ json: directory([]) }));
  await page.route('**/api/doctors/' + doctorId, async route => {
    reads++;
    if (route.request().method() === 'PATCH') {
      expect(route.request().postDataJSON()).toEqual({ specialization: 'Family Medicine' });
      stored.specialization = 'Family Medicine';
    }
    await route.fulfill({ json: { doctor: stored } });
  });
  await login(page, 'doctor');
  await openDoctors(page);
  await page.getByRole('link', { name: 'My doctor profile' }).click();
  await expect(page.getByText('Inactive', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Edit doctor profile' }).click();
  await expect(page.getByLabel('Department', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Active profile')).toHaveCount(0);
  await page.getByLabel('Specialization', { exact: true }).fill('Family Medicine');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Family Medicine', { exact: true })).toBeVisible();
  const previousReads = reads;
  await navigate(page, '/doctors/' + otherId + '/edit');
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
  expect(reads).toBe(previousReads);
});

test('receptionist reads limited active profiles and cannot enter staff write routes', async ({ page }) => {
  const limited = { ...doctor };
  delete limited.registrationNumber;
  let requests = 0;
  await page.route('**/api/doctors**', async route => {
    requests++;
    expect(route.request().method()).toBe('GET');
    await route.fulfill({ json: route.request().url().includes('?') ? directory([limited]) : { doctor: limited } });
  });
  await login(page, 'receptionist');
  await openDoctors(page);
  await expect(page.getByLabel('Profile status', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Add doctor profile' })).toHaveCount(0);
  await page.getByRole('link', { name: 'View Fictional Doctor' }).click();
  await expect(page.getByRole('heading', { name: doctor.user.name })).toBeVisible();
  await expect(page.getByText('Registration number', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Edit doctor profile' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit weekly availability' })).toHaveCount(0);
  const previousRequests = requests;
  for (const path of ['/doctors/new', '/doctors/account/new', '/doctors/' + doctorId + '/edit']) {
    await navigate(page, path);
    await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
  }
  expect(requests).toBe(previousRequests);
});

for (const role of ['patient', 'hospital_pharmacist', 'external_pharmacist']) {
  test(role + ' cannot access doctor management or staff accounts', async ({ page }) => {
    let requests = 0;
    await page.route('**/api/doctors**', route => { requests++; return route.abort(); });
    await page.route('**/api/auth/users**', route => { requests++; return route.abort(); });
    await login(page, role);
    await expect(page.getByRole('link', { name: 'Doctors', exact: true })).toHaveCount(0);
    for (const path of ['/doctors', '/doctors/new', '/doctors/account/new', '/doctors/' + doctorId, '/doctors/' + doctorId + '/edit']) {
      await navigate(page, path);
      await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
    }
    expect(requests).toBe(0);
  });
}

test('directory and missing profiles show retry states and an expired session requires login', async ({ page }) => {
  await page.route('**/api/doctors?*', route => route.fulfill({ status: 503, json: {} }));
  await page.route('**/api/doctors/' + doctorId, route => route.fulfill({ status: 404, json: {} }));
  await login(page);
  await openDoctors(page);
  await expect(page.getByRole('alert')).toContainText('Unable to load doctors');
  await page.route('**/api/doctors?*', route => route.fulfill({ json: directory() }));
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.getByRole('link', { name: 'View Fictional Doctor' }).click();
  await expect(page.getByRole('alert')).toContainText('Doctor profile not found');
  await page.route('**/api/doctors/' + doctorId, route => route.fulfill({ json: { doctor } }));
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: doctor.user.name })).toBeVisible();
  await page.route('**/api/doctors/' + doctorId, route => route.fulfill({ status: 404, json: {} }));
  await page.getByRole('link', { name: 'Edit doctor profile' }).click();
  await expect(page.getByRole('alert')).toContainText('Doctor profile not found');
  await expect(page.getByRole('button', { name: 'Save profile' })).toHaveCount(0);
  await page.route('**/api/doctors/' + doctorId, route => route.fulfill({ status: 401, json: {} }));
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('admin validates and saves adjacent periods without changing profile fields', async ({ page }, testInfo) => {
  let saves = 0;
  let finish;
  await page.route('**/api/doctors/' + doctorId, route => route.fulfill({ json: { doctor } }));
  await page.route('**/api/doctors/' + doctorId + '/availability', async route => {
    saves++;
    expect(route.request().method()).toBe('PATCH');
    expect(route.request().postDataJSON()).toEqual({ availability: [doctor.availability[0], { day: 'saturday', startTime: '12:00', endTime: '14:00' }] });
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({ json: { doctor: { ...doctor, availability: route.request().postDataJSON().availability } } });
  });
  await login(page);
  await navigate(page, '/doctors/' + doctorId);
  await page.getByRole('button', { name: 'Edit weekly availability' }).click();
  await page.getByRole('button', { name: 'Add time period' }).click();
  await page.getByRole('button', { name: 'Save availability' }).click();
  await expect(page.getByText('Enter a valid 24-hour time.').first()).toBeVisible();
  await page.getByLabel('Start time', { exact: true }).nth(1).fill('10:00');
  await page.getByLabel('End time', { exact: true }).nth(1).fill('09:00');
  await page.getByRole('button', { name: 'Save availability' }).click();
  await expect(page.getByText('End time must be after start time on the same day.')).toBeVisible();
  await page.getByLabel('End time', { exact: true }).nth(1).fill('14:00');
  await page.getByRole('button', { name: 'Save availability' }).click();
  await expect(page.getByText('Time periods on the same day must not overlap.')).toBeVisible();
  expect(saves).toBe(0);
  await page.getByLabel('Start time', { exact: true }).nth(1).fill('12:00');
  await page.screenshot({ path: testInfo.outputPath('availability-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Save availability' }).click();
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled();
  await expect.poll(() => Boolean(finish)).toBe(true);
  finish();
  await expect(page.getByText('Weekly availability saved successfully.')).toBeVisible();
  await expect(page.getByText('12:00 – 14:00')).toBeVisible();
  expect(saves).toBe(1);
});

test('own doctor retains edits after failure, confirms clearing and reloads on cancel', async ({ page }) => {
  let stored = { ...doctor, isActive: false };
  let writes = 0;
  await page.route('**/api/doctors/' + doctorId, route => route.fulfill({ json: { doctor: stored } }));
  await page.route('**/api/doctors/' + doctorId + '/availability', async route => {
    writes++;
    if (writes === 1) return route.fulfill({ status: 409, json: {} });
    expect(route.request().postDataJSON()).toEqual({ availability: [] });
    stored = { ...stored, availability: [] };
    await route.fulfill({ json: { doctor: stored } });
  });
  await login(page, 'doctor');
  await navigate(page, '/doctors/' + doctorId);
  await page.getByRole('button', { name: 'Edit weekly availability' }).click();
  await page.getByLabel('End time', { exact: true }).fill('13:00');
  await page.getByRole('button', { name: 'Save availability' }).click();
  await expect(page.getByRole('alert')).toContainText('The profile changed during saving.');
  await expect(page.getByLabel('End time', { exact: true })).toHaveValue('13:00');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'Edit weekly availability' }).click();
  await expect(page.getByLabel('End time', { exact: true })).toHaveValue('12:00');
  await page.getByRole('button', { name: 'Remove period 1', exact: true }).click();
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Save availability' }).click();
  expect(writes).toBe(1);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Save availability' }).click();
  await expect(page.getByText('Weekly availability saved successfully.')).toBeVisible();
  await expect(page.getByText('No weekly availability recorded.')).toBeVisible();
  expect(writes).toBe(2);
});

test('availability editor keeps values and LTR placement across languages and mobile theme changes', async ({ page }, testInfo) => {
  await page.route('**/api/doctors/' + doctorId, route => route.fulfill({ json: { doctor } }));
  await login(page);
  await navigate(page, '/doctors/' + doctorId);
  await page.getByRole('button', { name: 'Edit weekly availability' }).click();
  await page.getByLabel('Start time', { exact: true }).fill('09:15');
  const positions = await page.locator('input[type=time]').evaluateAll(inputs => inputs.map(input => input.getBoundingClientRect().x));
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  for (const language of ['ps', 'fa']) {
    await page.locator('#ui-language').selectOption(language);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(await page.locator('input[type=time]').evaluateAll(inputs => inputs.map(input => input.getBoundingClientRect().x))).toEqual(positions);
    await expect(page.locator('input[type=time]').first()).toHaveValue('09:15');
  }
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('availability-dari-mobile-dark.png'), fullPage: true });
  await page.locator('#ui-language').selectOption('ps');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath('availability-pashto-mobile-dark.png'), fullPage: true });
});

test('other doctors cannot edit availability and an expired save returns to login', async ({ page }) => {
  let expire = false;
  const otherId = '707f1f77bcf86cd799439033';
  await page.route('**/api/doctors/' + otherId, route => route.fulfill({ json: { doctor: { ...doctor, user: { _id: otherId, name: 'Other Doctor' } } } }));
  await page.route('**/api/doctors/' + doctorId, route => route.fulfill({ json: { doctor } }));
  await page.route('**/api/doctors/' + doctorId + '/availability', route => route.fulfill({ status: expire ? 401 : 403, json: {} }));
  await login(page, 'doctor');
  await navigate(page, '/doctors/' + otherId);
  await expect(page.getByRole('heading', { name: 'Other Doctor' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit weekly availability' })).toHaveCount(0);
  await navigate(page, '/doctors/' + doctorId);
  await page.getByRole('button', { name: 'Edit weekly availability' }).click();
  await page.getByRole('button', { name: 'Save availability' }).click();
  await expect(page.getByRole('alert')).toContainText('Your account cannot change this availability');
  expire = true;
  await page.getByRole('button', { name: 'Save availability' }).click();
  await expect(page).toHaveURL(/\/login$/);
});
