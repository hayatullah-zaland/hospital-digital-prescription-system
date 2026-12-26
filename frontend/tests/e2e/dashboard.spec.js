import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

const appointments = { total: 7, scheduled: 2, checked_in: 1, in_progress: 1, completed: 1, cancelled: 1, no_show: 1 };

async function signIn(page, role, fields) {
  const user = { id: 'fictional-id', name: 'Fictional Member', email: 'member@example.test', role };
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { user, token: 'fictional-dashboard-token' } }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user } }));
  await page.route('**/api/auth/me/profile', route => route.fulfill({ json: { user: { ...user, profileVersion: 0 } } }));
  await page.route('**/api/chatbot/status', route => route.fulfill({ json: { enabled: false, provider: 'openai' } }));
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
  return page.locator('.dashboard-metric').filter({ has: page.locator('dt').getByText(label, { exact: true }) });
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
  await expect(page.locator('#app-sidebar')).toHaveCSS('width', '70px');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await page.getByRole('link', { name: 'My account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'User profile', exact: true })).toBeVisible();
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
      await expect(page.locator('main').getByRole('status')).toContainText('verify and link your patient record');
      await expect(page.getByText('My appointments', { exact: true })).toHaveCount(0);
      await expect(page.getByText('—', { exact: true })).toBeVisible();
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
        await expect(page.getByText('Partially dispensed', { exact: true })).toBeVisible();
      } else {
        await expect(page.locator('main').getByRole('status')).toContainText('active membership');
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

function chartData(empty = false) {
  const rows = [];
  for (let day = 1; day <= 7; day++) rows.push({ date: '2026-12-0' + day, registrations: empty ? 0 : [12, 20, 16, 32, 27, 18, 14][day - 1], appointments: empty ? 0 : [24, 34, 29, 48, 40, 30, 22][day - 1] });
  return { from: '2026-12-01', to: '2026-12-07', series: [{ key: 'registrations', label: 'Patient registrations' }, { key: 'appointments', label: 'Appointments' }], rows };
}

for (const reducedMotion of ['no-preference', 'reduce']) test('dashboard motion respects ' + reducedMotion, async ({ page }) => {
  await page.emulateMedia({ reducedMotion });
  await page.clock.install();
  await signIn(page, 'hospital_admin', { patients: { total: 284 }, appointments, trend: chartData() });
  const patients = card(page, 'Patients');
  await expect(patients.getByRole('img', { name: '284', exact: true })).toBeVisible();
  const bar = page.locator('.dashboard-chart-bar').first();
  const ring = page.locator('.dashboard-ring-reveal');
  if (reducedMotion === 'reduce') {
    await expect(patients).toHaveCSS('animation-name', 'none');
    await expect(bar).toHaveCSS('animation-name', 'none');
    await expect(ring).toHaveCSS('animation-name', 'none');
    await expect(patients.locator('dd').first()).toHaveText('284');
  } else {
    await expect(patients).toHaveCSS('animation-name', 'dashboard-enter');
    await expect(bar).toHaveCSS('animation-name', 'dashboard-bar-grow');
    await expect(ring).toHaveCSS('animation-name', 'dashboard-ring-enter');
    await page.clock.runFor(150);
    const intermediate = Number(await patients.locator('dd').first().textContent());
    expect(intermediate).toBeGreaterThan(0);
    expect(intermediate).toBeLessThan(284);
    await page.clock.runFor(1000);
    await expect(patients.locator('dd').first()).toHaveText('284');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(bar).toHaveCSS('animation-name', 'none');
  }
  await page.emulateMedia({ reducedMotion });
  await page.route('**/api/patients?*', route => route.fulfill({ json: { patients: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } } }));
  await page.getByRole('link', { name: 'Patients', exact: true }).click();
  const summaryCards = page.locator('.section-summary-card');
  await expect(summaryCards).toHaveCount(4);
  await expect(summaryCards.first()).toHaveCSS('animation-name', reducedMotion === 'reduce' ? 'none' : 'dashboard-enter');
  await page.clock.runFor(1200);
  await expect(summaryCards.first().locator('dd').first()).toHaveText('0');
});

for (const language of ['en', 'ps', 'fa']) test(language + ' dashboard shows colored record bars and a working distribution selector', async ({ page }, info) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.clock.install({ time: new Date('2026-12-07T08:00:00Z') });
  await signIn(page, 'hospital_admin', { users: { total: 42 }, patients: { total: 284 }, doctors: { total: 12, active: 10 }, appointments: { total: 42, scheduled: 18, checked_in: 6, in_progress: 4, completed: 10, cancelled: 3, no_show: 1 }, prescriptions: { total: 128, catalogDrafts: 7 }, trend: chartData() });
  const t = key => translations[language]?.[key] || key;
  await page.locator('#ui-language').selectOption(language);
  await expect(page.getByRole('img', { name: t('Record count chart') })).toBeVisible();
  await expect(page.getByRole('img', { name: t('Record distribution chart') })).toBeVisible();
  // دواړه چارتونه باید په لومړي desktop سکرین کې ښکاره وي.
  await page.evaluate(() => scrollTo(0, 0));
  for (const name of ['Record count chart', 'Record distribution chart']) {
    const bounds = await page.getByRole('img', { name: t(name) }).boundingBox();
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(page.viewportSize().height);
  }
  const chart = page.getByRole('img', { name: t('Record count chart') });
  const bars = chart.locator('rect');
  await expect(bars).toHaveCount(5);
  const expected = [['Patients', 284], ['Doctors', 12], ['Users', 42], ['Prescriptions', 128], ['Appointments', 42]];
  const shownNumbers = await page.evaluate(language => {
    const locales = { en: 'en-GB', ps: 'ps-AF', fa: 'fa-AF' };
    return [284, 12, 42, 128, 42, 508].map(value => new Intl.NumberFormat(locales[language]).format(value));
  }, language);
  for (let index = 0; index < expected.length; index++) {
    const [label, value] = expected[index];
    await expect(bars.nth(index)).toHaveAttribute('aria-label', t(label) + ': ' + value);
  }
  expect(new Set(await bars.evaluateAll(elements => elements.map(element => getComputedStyle(element).fill))).size).toBe(5);
  await expect(chart.locator('.dashboard-bar-label')).toHaveText(expected.map(([label]) => t(label)));
  await expect(chart.locator('.dashboard-bar-count')).toHaveText(shownNumbers.slice(0, 5));
  await expect(page.getByRole('img', { name: t('Record distribution chart') }).locator('.dashboard-ring-segment')).toHaveCount(5);
  const distribution = page.locator('[aria-labelledby="distribution-chart-title"]');
  await expect(distribution.locator('.dashboard-distribution-plot')).toContainText(shownNumbers[5]);
  await page.getByText(t('View chart data'), { exact: true }).click();
  await expect(page.getByRole('table').getByRole('row').filter({ hasText: t('Patients') })).toContainText(shownNumbers[0]);
  await expect(page.getByRole('table').getByRole('row').filter({ hasText: t('Appointments') })).toContainText('2026-12-07');
  await page.getByText(t('View chart data'), { exact: true }).click();
  await page.getByLabel(t('Chart view'), { exact: true }).selectOption('status');
  await expect(page.getByRole('img', { name: t('Status distribution chart') }).locator('.dashboard-ring-segment')).toHaveCount(6);
  await expect(distribution.locator('.dashboard-distribution-plot')).toContainText(shownNumbers[2]);
  await page.getByLabel(t('Chart view'), { exact: true }).selectOption('records');
  await expect(page.getByText('Revenue (MTD)', { exact: true })).toHaveCount(0);
  if (language === 'en') {
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: info.outputPath('dashboard-light-desktop.png'), fullPage: true });
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await page.screenshot({ path: info.outputPath('dashboard-dark-desktop.png'), fullPage: true });
    await page.locator('button[aria-controls="app-sidebar"]').click();
    await expect(page.locator('#app-sidebar')).toHaveCSS('width', '70px');
  } else await page.getByRole('button', { name: t('Switch to dark mode') }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  if (await page.locator('#app-sidebar').isVisible()) await page.locator('button[aria-controls="app-sidebar"]').click();
  expect(await page.locator('html').getAttribute('dir')).toBe('ltr');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath('dashboard-' + language + '-mobile.png'), fullPage: true });
  if (language === 'ps') {
    await page.locator('[aria-labelledby="activity-chart-title"]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath('dashboard-ps-mobile-bars.png'), animations: 'disabled' });
    await distribution.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath('dashboard-ps-mobile-donut.png'), animations: 'disabled' });
  }
});

test('empty charts show explicit zero record counts and a neutral ring without invented values', async ({ page }) => {
  await signIn(page, 'hospital_admin', { patients: { total: 0 }, doctors: { total: 0, active: 0 }, users: { total: 0 }, prescriptions: { total: 0, catalogDrafts: 0 }, appointments: { total: 0, scheduled: 0, checked_in: 0, in_progress: 0, completed: 0, cancelled: 0, no_show: 0 } });
  await expect(page.getByText('No records have been added yet.', { exact: true })).toHaveCount(2);
  const bars = page.getByRole('img', { name: 'Record count chart' }).locator('rect');
  await expect(bars).toHaveCount(5);
  for (const bar of await bars.all()) await expect(bar).toHaveAttribute('height', '0');
  await expect(page.getByRole('img', { name: 'Record distribution chart' }).locator('circle')).toHaveCount(1);
  await page.getByLabel('Chart view', { exact: true }).selectOption('status');
  await expect(page.getByText('No records in this period.', { exact: true })).toBeVisible();
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ status: 403, json: {} }));
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Record count chart' })).toHaveCount(0);
});

test('an empty appointment day keeps existing patients and doctors visible in the record donut', async ({ page }) => {
  await signIn(page, 'hospital_admin', { patients: { total: 12 }, doctors: { total: 4, active: 3 }, appointments: { total: 0, scheduled: 0, checked_in: 0, in_progress: 0, completed: 0, cancelled: 0, no_show: 0 } });
  const ring = page.getByRole('img', { name: 'Record distribution chart' });
  await expect(ring.locator('.dashboard-ring-segment')).toHaveCount(2);
  await expect(page.locator('.dashboard-distribution-plot')).toContainText('16');
  await page.getByLabel('Chart view', { exact: true }).selectOption('status');
  await expect(page.getByRole('img', { name: 'Status distribution chart' }).locator('.dashboard-ring-segment')).toHaveCount(0);
  await expect(page.getByText('No records in this period.', { exact: true })).toBeVisible();
  await page.getByLabel('Chart view', { exact: true }).selectOption('records');
  await page.getByLabel('Appointment date').fill('2026-12-01');
  await expect(ring.locator('.dashboard-ring-segment')).toHaveCount(2);
  await expect(page.getByRole('img', { name: 'Record count chart' }).locator('rect').first()).toHaveAttribute('aria-label', 'Patients: 12');
});
