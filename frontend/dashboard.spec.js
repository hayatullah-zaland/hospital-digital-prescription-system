import { test, expect } from '@playwright/test';

const appointments = { total: 7, scheduled: 2, checked_in: 1, in_progress: 1, completed: 1, cancelled: 1, no_show: 1 };

async function signIn(page, role, fields) {
  const user = { id: 'fictional-id', name: 'Fictional Member', email: 'member@example.test', role };
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { user, token: 'fictional-dashboard-token' } }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user } }));
  // د backend د هماغه role بڼه په خیالي شمېرونو ازمویو.
  await page.route('**/api/dashboard/summary*', async route => {
    expect(route.request().headers().authorization).toBe('Bearer fictional-dashboard-token');
    const summary = { role, notifications: { unread: 3 }, generatedAt: '2026-12-06T05:00:00.000Z', ...fields };
    summary.period = { date: new URL(route.request().url()).searchParams.get('date') || '2026-12-06', timeZone: 'Asia/Kabul' };
    await route.fulfill({ json: { summary } });
  });
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByLabel('Account role').selectOption(role);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await expect(page.getByText('Unread notifications', { exact: true })).toBeVisible();
}

function card(page, label) {
  return page.locator('dl > div').filter({ has: page.locator('dt').getByText(label, { exact: true }) });
}

test('admin dashboard uses server counts, Kabul date filter and responsive navigation', async ({ page }, testInfo) => {
  await signIn(page, 'hospital_admin', { users: { total: 21 }, patients: { total: 15 }, doctors: { total: 4, active: 3 }, appointments, prescriptions: { total: 18, catalogDrafts: 2 } });
  await expect(card(page, 'Users').locator('dd').first()).toHaveText('21');
  await expect(card(page, 'Appointments').locator('dd').first()).toHaveText('7');
  await expect(page.getByRole('link', { name: 'Dashboard', exact: true })).toHaveAttribute('aria-current', 'page');
  const changedDate = page.waitForRequest(request => request.url().includes('/dashboard/summary?date=2026-12-01'));
  await page.getByLabel('Appointment date').fill('2026-12-01');
  await changedDate;
  await expect(card(page, 'Appointments')).toContainText('2026-12-01 · Asia/Kabul');
  await expect(card(page, 'Prescriptions')).toContainText('All time');
  await page.screenshot({ path: testInfo.outputPath('dashboard-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await expect(page.locator('#app-sidebar')).toHaveCSS('width', '80px');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await page.getByRole('link', { name: 'My account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My account' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeHidden();
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
  await expect(page.getByText('Unread notifications', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('dashboard-mobile.png'), fullPage: true });
});

test('doctor sees own clinical counters', async ({ page }) => {
  await signIn(page, 'doctor', { appointments, prescriptions: { total: 9, catalogDrafts: 2 }, medicalRecords: { total: 8, drafts: 3, finalized: 5 } });
  await expect(card(page, 'Medical records').locator('dd').first()).toHaveText('8');
  await expect(card(page, 'Finalized notes').locator('dd').first()).toHaveText('5');
  await expect(page.getByText('Users', { exact: true })).toHaveCount(0);
  await expect(card(page, 'Patients')).toHaveCount(0);
});

test('receptionist sees administrative counters without clinical counters', async ({ page }) => {
  await signIn(page, 'receptionist', { appointments, patients: { total: 12 }, doctors: { total: 5, active: 4 } });
  await expect(card(page, 'Patients').locator('dd').first()).toHaveText('12');
  await expect(page.getByText('Prescriptions', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Medical records', { exact: true })).toHaveCount(0);
});

for (const available of [false, true]) {
  test('patient dashboard with verified link available=' + available, async ({ page }) => {
    await signIn(page, 'patient', { clinicalData: { available, appointments: 4, finalizedNotes: 2, signedPrescriptions: 3 } });
    await expect(page.getByLabel('Appointment date')).toHaveCount(0);
    if (available) {
      await expect(card(page, 'My appointments').locator('dd').first()).toHaveText('4');
      await expect(card(page, 'Signed prescriptions').locator('dd').first()).toHaveText('3');
    } else {
      await expect(page.getByRole('status')).toContainText('verify and link your patient record');
      await expect(page.getByText('My appointments', { exact: true })).toHaveCount(0);
    }
  });
}

for (const role of ['hospital_pharmacist', 'external_pharmacist']) {
  for (const available of [false, true]) {
    test(role + ' dashboard with membership available=' + available, async ({ page }) => {
      await signIn(page, role, { pharmacyData: { available, pharmacies: 1, batches: 8, transmissions: [{ _id: 'partially_dispensed', total: 2 }] } });
      await expect(page.getByLabel('Appointment date')).toHaveCount(0);
      if (available) {
        await expect(card(page, 'Inventory batches').locator('dd').first()).toHaveText('8');
        await expect(page.getByText('partially dispensed', { exact: true })).toBeVisible();
      } else {
        await expect(page.getByRole('status')).toContainText('active membership');
        await expect(page.getByText('Inventory batches', { exact: true })).toHaveCount(0);
      }
    });
  }
}

test('failed refresh hides stale counts, retries, and expired sessions require login', async ({ page }) => {
  await signIn(page, 'doctor', { appointments });
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ status: 500, json: {} }));
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Unable to load your dashboard');
  await expect(page.getByText('Unread notifications', { exact: true })).toHaveCount(0);
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-06T05:00:00.000Z' } } }));
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(card(page, 'Unread notifications').locator('dd').first()).toHaveText('0');
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ status: 401, json: {} }));
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});
