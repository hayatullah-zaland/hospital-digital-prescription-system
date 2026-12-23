import { test, expect } from './browserTest.js';

// خیالي API ځوابونه کاروو؛ اصلي database ته هېڅ نه لیکو.
const doctorId = '507f1f77bcf86cd799439011';
const patientId = '607f1f77bcf86cd799439022';
const appointmentId = '707f1f77bcf86cd799439033';
const date = '2099-05-04';
const patient = { _id: patientId, name: 'Fictional Patient', phone: '+93700000000' };
const doctor = { _id: doctorId, name: 'Fictional Doctor' };
const original = {
  _id: appointmentId, patient, doctor, status: 'scheduled',
  startAt: date + 'T04:30:00.000Z', endAt: date + 'T05:00:00.000Z',
  history: [{ action: 'created', status: 'scheduled', startAt: date + 'T04:30:00.000Z', endAt: date + 'T05:00:00.000Z', actor: doctorId, at: '2026-12-11T04:00:00.000Z', reason: '' }],
};
// د اصلي API په څېر د پای وخت endAt دی؛ endTime نه رالېږل کېږي.
const slots = [
  { startTime: '09:00', startAt: date + 'T04:30:00.000Z', endAt: date + 'T05:00:00.000Z' },
  { startTime: '09:30', startAt: date + 'T05:00:00.000Z', endAt: date + 'T05:30:00.000Z' },
];

function pagination(items, page = 1, total = items.length) {
  return { page, limit: 10, total, totalPages: Math.ceil(total / 10) };
}

async function login(page, role = 'hospital_admin') {
  const user = { id: role === 'doctor' ? doctorId : 'fictional-staff', role, name: 'Fictional Staff', email: 'staff@example.test' };
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { user, token: 'fictional-appointment-token' } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-11T04:00:00Z' } } }));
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

async function choices(page) {
  await page.route('**/api/patients?*', route => route.fulfill({ json: { patients: [patient], pagination: pagination([patient]) } }));
  await page.route('**/api/doctors?*', route => route.fulfill({ json: { doctors: [{ _id: 'profile-not-user-id', user: doctor, specialization: 'General Medicine' }], pagination: pagination([doctor]) } }));
  await page.route('**/api/doctors/' + doctorId + '/slots?*', route => route.fulfill({ json: { doctorUserId: doctorId, date: new URL(route.request().url()).searchParams.get('date'), timeZone: 'Asia/Kabul', slotMinutes: 30, slots } }));
}

async function selectBooking(page) {
  await page.getByLabel('Choose patient', { exact: true }).selectOption(patientId);
  await page.getByLabel('Choose doctor', { exact: true }).selectOption(doctorId);
  await page.getByLabel('Appointment date', { exact: true }).fill(date);
  await expect(page.getByRole('radio', { name: '09:00 – 09:30' })).toBeVisible();
}

test('admin filters and pages the register with Kabul times and safe missing references', async ({ page }) => {
  await choices(page);
  const queries = [];
  await page.route('**/api/appointments?*', async route => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams);
    queries.push(query);
    expect(route.request().headers().authorization).toBe('Bearer fictional-appointment-token');
    const appointments = [original, { ...original, _id: 'orphan', patient: null, doctor: null }];
    await route.fulfill({ json: { appointments, pagination: pagination(appointments, Number(query.page), 11) } });
  });
  await login(page);
  await page.getByRole('link', { name: 'Appointments', exact: true }).click();
  await expect(page.getByRole('table')).toContainText('09:00');
  await expect(page.getByRole('table')).toContainText('Patient record unavailable');
  await expect(page.getByRole('table')).toContainText('Account unavailable');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('11 appointments · Page 2 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Filter by patient or doctor' }).click();
  await page.getByLabel('Choose patient', { exact: true }).selectOption(patientId);
  await page.getByLabel('Choose doctor', { exact: true }).selectOption(doctorId);
  await page.getByRole('button', { name: 'Filter by patient or doctor' }).click();
  await page.getByRole('button', { name: 'Filter by patient or doctor' }).click();
  await expect(page.getByLabel('Choose patient', { exact: true })).toHaveValue(patientId);
  await page.getByLabel('Appointment date', { exact: true }).fill(date);
  await page.getByLabel('Appointment status', { exact: true }).selectOption('scheduled');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.getByText('11 appointments · Page 1 of 2')).toBeVisible();
  expect(queries.at(-1)).toEqual({ page: '1', limit: '10', patientId, doctorUserId: doctorId, date, status: 'scheduled' });
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect.poll(() => queries.at(-1)).toEqual({ page: '1', limit: '10' });
});

test('receptionist books with validated IDs and refreshes taken slots without losing people', async ({ page }) => {
  await choices(page);
  await page.route('**/api/appointments?*', route => route.fulfill({ json: { appointments: [original], pagination: pagination([original]) } }));
  let writes = 0;
  let finish;
  await page.route('**/api/appointments', async route => {
    writes++;
    expect(route.request().postDataJSON()).toEqual({ patientId, doctorUserId: doctorId, date, startTime: writes === 1 ? '09:00' : '09:30' });
    if (writes === 1) {
      await page.route('**/api/doctors/' + doctorId + '/slots?*', route => route.fulfill({ json: { slots: [slots[1]] } }));
      return route.fulfill({ status: 409, json: {} });
    }
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({ status: 201, json: { appointment: original } });
  });
  await page.route('**/api/appointments/' + appointmentId, route => route.fulfill({ json: { appointment: original } }));
  await login(page, 'receptionist');
  await navigate(page, '/appointments/new');
  await page.getByRole('button', { name: 'Book appointment', exact: true }).click();
  await expect(page.getByText('Choose patient.', { exact: true })).toBeVisible();
  expect(writes).toBe(0);
  await selectBooking(page);
  await page.getByRole('radio', { name: '09:00 – 09:30' }).check();
  await page.getByRole('button', { name: 'Book appointment', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('The time is taken');
  await expect(page.getByRole('radio', { name: '09:00 – 09:30' })).toHaveCount(0);
  await expect(page.getByLabel('Choose patient', { exact: true })).toHaveValue(patientId);
  await expect(page.getByLabel('Choose doctor', { exact: true })).toHaveValue(doctorId);
  await page.getByRole('radio', { name: '09:30 – 10:00' }).check();
  await page.getByRole('button', { name: 'Book appointment', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled();
  await expect.poll(() => Boolean(finish)).toBe(true);
  finish();
  await expect(page).toHaveURL(/\/appointments$/);
  await expect(page.getByText('Appointment created successfully.')).toBeVisible();
  await page.getByRole('link', { name: 'View saved record', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Appointment details' })).toBeVisible();
  await expect(page.getByText('Appointment created successfully.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Appointment history' })).toBeVisible();
  expect(writes).toBe(2);
});

test('person search supports paging and retry while retaining a selected record', async ({ page }) => {
  await choices(page);
  let failed = false;
  const queries = [];
  await page.route('**/api/patients?*', async route => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams);
    queries.push(query);
    if (!failed) { failed = true; return route.fulfill({ status: 503, json: {} }); }
    const records = query.page === '1' ? [patient] : [{ ...patient, _id: '807f1f77bcf86cd799439044', name: 'Second Patient' }];
    await route.fulfill({ json: { patients: records, pagination: pagination(records, Number(query.page), 11) } });
  });
  await login(page);
  await navigate(page, '/appointments/new');
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.getByLabel('Choose patient', { exact: true }).selectOption(patientId);
  const picker = page.getByLabel('Choose patient', { exact: true }).locator('..');
  await picker.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(picker.getByText('Page 2 of 2')).toBeVisible();
  await expect(page.getByLabel('Choose patient', { exact: true })).toHaveValue(patientId);
  await page.getByRole('searchbox', { name: 'Search patients', exact: true }).fill('Fictional+');
  await page.getByRole('button', { name: 'Search patients', exact: true }).click();
  await expect(picker.getByText('Page 1 of 2')).toBeVisible();
  expect(queries.at(-1)).toEqual({ search: 'Fictional+', page: '1', limit: '10' });
});

test('API-shaped slots can be selected by clicking either the time card or radio', async ({ page }) => {
  await choices(page);
  await login(page, 'receptionist');
  await navigate(page, '/appointments/new');
  await selectBooking(page);
  const first = page.getByRole('radio', { name: '09:00 – 09:30' });
  const second = page.getByRole('radio', { name: '09:30 – 10:00' });
  await page.getByText('09:00 – 09:30', { exact: true }).click();
  await expect(first).toBeChecked();
  await expect(first.locator('..')).toHaveClass(/border-accent-line/);
  await second.click();
  await expect(second).toBeChecked();
  await expect(first).not.toBeChecked();
  await page.getByRole('searchbox', { name: 'Search patients', exact: true }).fill('Fictional');
  await expect(second).toBeChecked();
  await first.focus();
  await page.keyboard.press('Space');
  await expect(first).toBeChecked();
  await page.getByRole('button', { name: 'Refresh times' }).click();
  await expect(first).not.toBeChecked();
  await expect(second).not.toBeChecked();
});

test('changing dates ignores an old slot response and handles empty and failed slot lists', async ({ page }) => {
  await choices(page);
  let release;
  await page.route('**/api/doctors/' + doctorId + '/slots?*', async route => {
    const selectedDate = new URL(route.request().url()).searchParams.get('date');
    if (selectedDate === date) {
      await new Promise(resolve => { release = resolve; });
      return route.fulfill({ json: { slots } }).catch(() => {});
    }
    if (selectedDate === '2099-05-06') return route.fulfill({ status: 503, json: {} });
    await route.fulfill({ json: { slots: [] } });
  });
  await login(page);
  await navigate(page, '/appointments/new');
  await expect(page.getByRole('heading', { name: 'Book appointment', exact: true })).toBeVisible();
  await page.getByLabel('Appointment date', { exact: true }).fill(date);
  await page.getByLabel('Choose doctor', { exact: true }).selectOption(doctorId);
  await expect.poll(() => Boolean(release)).toBe(true);
  await page.getByLabel('Appointment date', { exact: true }).fill('2099-05-05');
  await expect(page.getByText('No available times. Choose another date or doctor.')).toBeVisible();
  release();
  await expect(page.getByRole('radio')).toHaveCount(0);
  await page.getByLabel('Appointment date', { exact: true }).fill('2099-05-06');
  await expect(page.getByRole('alert')).toContainText('Unable to load available times');
  await page.route('**/api/doctors/' + doctorId + '/slots?*', route => route.fulfill({ json: { slots } }));
  await page.getByRole('button', { name: 'Refresh times' }).click();
  await expect(page.getByRole('radio')).toHaveCount(2);
  await expect(page.getByRole('radio').first()).not.toBeChecked();
});

test('staff cancellation requires a reason and confirmation and preserves history', async ({ page }) => {
  let stored = structuredClone(original);
  let writes = 0;
  await page.route('**/api/appointments/' + appointmentId, route => route.fulfill({ json: { appointment: stored } }));
  await page.route('**/api/appointments/' + appointmentId + '/status', async route => {
    writes++;
    expect(route.request().postDataJSON()).toEqual({ status: 'cancelled', reason: 'Patient requested cancellation' });
    stored = { ...stored, status: 'cancelled', history: [...stored.history, { ...stored.history[0], action: 'status_changed', status: 'cancelled', reason: 'Patient requested cancellation' }] };
    await route.fulfill({ json: { appointment: stored } });
  });
  await login(page, 'receptionist');
  await navigate(page, '/appointments/' + appointmentId);
  await page.getByLabel('New status', { exact: true }).selectOption('no_show');
  await expect(page.getByRole('button', { name: 'Update status' })).toBeDisabled();
  await page.getByLabel('New status', { exact: true }).selectOption('cancelled');
  await page.getByRole('button', { name: 'Update status' }).click();
  await expect(page.getByText('Give a reason with 3 to 300 characters.')).toBeVisible();
  await page.getByLabel('Reason', { exact: true }).fill('  Patient requested cancellation  ');
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Update status' }).click();
  expect(writes).toBe(0);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Update status' }).click();
  await expect(page.getByText('Appointment status updated successfully.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Status changed' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Appointment booked' })).toBeVisible();
  await expect(page.getByLabel('New status', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Reschedule appointment', exact: true })).toHaveCount(0);
});

for (const nextStatus of ['checked_in', 'no_show']) {
  test('receptionist records ' + nextStatus + ' with permitted next actions', async ({ page }) => {
    const stored = { ...original, startAt: '2000-01-01T04:30:00Z', endAt: '2000-01-01T05:00:00Z' };
    await page.route('**/api/appointments/' + appointmentId, route => route.fulfill({ json: { appointment: stored } }));
    await page.route('**/api/appointments/' + appointmentId + '/status', async route => {
      const body = route.request().postDataJSON();
      const expected = { status: nextStatus };
      if (nextStatus === 'no_show') expected.reason = 'Patient did not arrive';
      expect(body).toEqual(expected);
      await route.fulfill({ json: { appointment: { ...stored, status: nextStatus } } });
    });
    await login(page, 'receptionist');
    await navigate(page, '/appointments/' + appointmentId);
    await page.getByLabel('New status').selectOption(nextStatus);
    if (nextStatus === 'no_show') await page.getByLabel('Reason', { exact: true }).fill('Patient did not arrive');
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Update status' }).click();
    await expect(page.getByText('Appointment status updated successfully.')).toBeVisible();
    if (nextStatus === 'checked_in') {
      await expect(page.getByLabel('New status').locator('option')).toHaveCount(1);
      await expect(page.getByLabel('New status')).toHaveValue('cancelled');
    } else await expect(page.getByLabel('New status')).toHaveCount(0);
  });
}

test('doctor starts and completes a visit with server permission feedback', async ({ page }) => {
  let stored = { ...original, status: 'checked_in', startAt: '2000-01-01T04:30:00Z', endAt: '2000-01-01T05:00:00Z' };
  let writes = 0;
  await page.route('**/api/appointments/' + appointmentId, route => route.fulfill({ json: { appointment: stored } }));
  await page.route('**/api/appointments/' + appointmentId + '/status', async route => {
    writes++;
    if (writes === 1) return route.fulfill({ status: 403, json: {} });
    const body = route.request().postDataJSON();
    expect(body).toEqual({ status: writes === 2 ? 'in_progress' : 'completed' });
    stored = { ...stored, status: body.status };
    await route.fulfill({ json: { appointment: stored } });
  });
  await login(page, 'doctor');
  await navigate(page, '/appointments/' + appointmentId);
  await expect(page.getByLabel('New status').locator('option')).toHaveCount(1);
  await expect(page.getByLabel('New status')).toHaveValue('in_progress');
  page.on('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Update status' }).click();
  await expect(page.getByRole('alert')).toContainText('active doctor profile');
  await page.getByRole('button', { name: 'Update status' }).click();
  await expect(page.getByLabel('New status')).toHaveValue('completed');
  await page.getByRole('button', { name: 'Update status' }).click();
  await expect(page.getByLabel('New status')).toHaveCount(0);
  await navigate(page, '/appointments/new');
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
  expect(writes).toBe(3);
});

test('future doctor visits cannot start early and other doctors receive scoped not-found states', async ({ page }) => {
  await page.route('**/api/appointments/' + appointmentId, route => route.fulfill({ json: { appointment: { ...original, status: 'checked_in' } } }));
  await login(page, 'doctor');
  await navigate(page, '/appointments/' + appointmentId);
  await expect(page.getByRole('button', { name: 'Update status' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Reschedule appointment', exact: true })).toHaveCount(0);
  await page.route('**/api/appointments/' + appointmentId, route => route.fulfill({ status: 404, json: {} }));
  await page.getByRole('button', { name: 'Refresh details' }).click();
  await expect(page.getByRole('alert')).toHaveText('Appointment not found or unavailable to your account.');
  await expect(page.getByLabel('New status')).toHaveCount(0);
});

test('reschedule keeps the patient and doctor and displays original and new history times', async ({ page }) => {
  await choices(page);
  let stored = structuredClone(original);
  let writes = 0;
  await page.route('**/api/appointments/' + appointmentId, route => route.fulfill({ json: { appointment: stored } }));
  await page.route('**/api/appointments/' + appointmentId + '/reschedule', async route => {
    writes++;
    expect(route.request().postDataJSON()).toEqual({ date, startTime: '09:30', reason: 'Patient requested later time' });
    stored = { ...stored, startAt: date + 'T05:00:00Z', endAt: date + 'T05:30:00Z', history: [...stored.history, { ...stored.history[0], action: 'rescheduled', startAt: date + 'T05:00:00Z', endAt: date + 'T05:30:00Z', reason: 'Patient requested later time' }] };
    await route.fulfill({ json: { appointment: stored } });
  });
  await login(page);
  await navigate(page, '/appointments/' + appointmentId);
  await page.getByRole('button', { name: 'Reschedule appointment', exact: true }).click();
  await expect(page.getByLabel('Choose patient', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Choose doctor', { exact: true })).toHaveCount(0);
  await page.getByLabel('Appointment date', { exact: true }).fill(date);
  await page.getByRole('radio', { name: '09:30 – 10:00' }).check();
  await page.getByRole('button', { name: 'Save new time' }).click();
  await expect(page.getByText('Give a reason with 3 to 300 characters.')).toBeVisible();
  await page.getByLabel('Reason', { exact: true }).fill('  Patient requested later time  ');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Save new time' }).click();
  await expect(page.getByText('Appointment rescheduled successfully.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Appointment rescheduled', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Appointment booked', exact: true })).toBeVisible();
  expect(writes).toBe(1);
});

test('conflicts retain action input and refreshing details shows the server state', async ({ page }) => {
  let stored = original;
  await page.route('**/api/appointments/' + appointmentId, route => route.fulfill({ json: { appointment: stored } }));
  await page.route('**/api/appointments/' + appointmentId + '/status', async route => {
    expect(route.request().postDataJSON()).toEqual({ status: 'checked_in', reason: 'Arrived' });
    stored = { ...original, status: 'completed' };
    await route.fulfill({ status: 409, json: {} });
  });
  await login(page);
  await navigate(page, '/appointments/' + appointmentId);
  await page.getByLabel('Reason (optional)', { exact: true }).fill('Arrived');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Update status' }).click();
  await expect(page.getByRole('alert')).toContainText('The appointment changed');
  await expect(page.getByLabel('Reason (optional)', { exact: true })).toHaveValue('Arrived');
  await page.getByRole('button', { name: 'Refresh details' }).click();
  await expect(page.getByLabel('New status')).toHaveCount(0);
  await expect(page.getByText('No status changes are available for your account at this stage.')).toBeVisible();
});

for (const role of ['patient', 'hospital_pharmacist', 'external_pharmacist']) {
  test(role + ' cannot enter staff appointment pages', async ({ page }) => {
    let requests = 0;
    await page.route('**/api/appointments**', route => { requests++; return route.abort(); });
    await login(page, role);
    await expect(page.getByRole('link', { name: 'Appointments', exact: true })).toHaveCount(0);
    for (const path of ['/appointments', '/appointments/new', '/appointments/' + appointmentId]) {
      await navigate(page, path);
      await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
    }
    expect(requests).toBe(0);
  });
}

test('register retries, shows an empty state and expires a session on save', async ({ page }) => {
  await page.route('**/api/appointments?*', route => route.fulfill({ status: 503, json: {} }));
  await login(page);
  await navigate(page, '/appointments');
  await expect(page.getByRole('alert')).toContainText('Unable to load appointments');
  await page.route('**/api/appointments?*', route => route.fulfill({ json: { appointments: [], pagination: pagination([]) } }));
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('No appointments found. Try another filter or page.')).toBeVisible();
  await page.route('**/api/appointments/' + appointmentId, route => route.fulfill({ json: { appointment: original } }));
  await page.route('**/api/appointments/' + appointmentId + '/status', route => route.fulfill({ status: 401, json: {} }));
  await navigate(page, '/appointments/' + appointmentId);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Update status' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('booking remains LTR and retains selections in all languages and mobile dark mode', async ({ page }, testInfo) => {
  await choices(page);
  await login(page);
  await navigate(page, '/appointments/new');
  await selectBooking(page);
  await page.getByRole('radio', { name: '09:30 – 10:00' }).check();
  const people = page.locator('select').filter({ has: page.locator('option[value="' + patientId + '"]') });
  const position = (await people.boundingBox()).x;
  await page.screenshot({ path: testInfo.outputPath('appointments-booking-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  for (const language of ['ps', 'fa']) {
    await page.locator('#ui-language').selectOption(language);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect((await people.boundingBox()).x).toBe(position);
    await expect(people).toHaveValue(patientId);
    await expect(page.getByRole('radio', { name: '09:30 – 10:00' })).toBeChecked();
  }
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('appointments-dari-mobile-dark.png'), fullPage: true });
  await page.locator('#ui-language').selectOption('ps');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath('appointments-pashto-mobile-dark.png'), fullPage: true });
});
