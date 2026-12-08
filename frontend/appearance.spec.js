import { test, expect } from '@playwright/test';

const storageKey = 'hospital-rx-preferences';
const patient = { _id: '507f1f77bcf86cd799439011', name: 'Fictional Patient', dateOfBirth: '1995-06-15T00:00:00.000Z', gender: 'male', phone: '+93 700 000 000', address: 'Fictional address' };

async function signIn(page) {
  const user = { id: 'fictional-admin', name: 'Fictional Admin', email: 'admin@example.test', role: 'hospital_admin' };
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { user, token: 'fictional-preferences-token' } }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user } }));
  await page.route('**/api/auth/logout', route => route.fulfill({ json: {} }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: {
    notifications: { unread: 2 }, users: { total: 6 }, patients: { total: 4 }, generatedAt: '2026-12-07T07:00:00Z',
  } } }));
  await page.route('**/api/patients?*', async route => {
    expect(route.request().headers().authorization).toBe('Bearer fictional-preferences-token');
    await route.fulfill({ json: { patients: [patient], pagination: { page: 1, limit: 10, total: 1, totalPages: 1 } } });
  });
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByLabel('Account role').selectOption('hospital_admin');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
}

async function expectNoOverflow(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test('language and theme persist across refresh and translate validation without clearing input', async ({ page }, testInfo) => {
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill('person@example.test');
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.locator('#ui-language').selectOption('ps');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ps');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('heading', { name: 'بېرته ښه راغلاست' })).toBeVisible();
  await expect(page.getByLabel('برېښنالیک', { exact: true })).toHaveValue('person@example.test');
  await page.getByRole('button', { name: 'ننوتل', exact: true }).click();
  await expect(page.getByText('خپل پاسورډ ولیکئ.')).toBeVisible();
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(11, 17, 32)');
  await page.screenshot({ path: testInfo.outputPath('login-pashto-dark.png'), fullPage: true });
  await page.locator('#ui-language').selectOption('fa');
  await expect(page.getByText('رمز عبور خود را وارد کنید.')).toBeVisible();
  await expect(page).toHaveTitle('سیستم نسخه‌های دیجیتلی شفاخانه');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey)).toEqual({ theme: 'dark', language: 'fa' });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'خوش آمدید' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'تغییر به حالت روشن' }).click();
  await page.locator('#ui-language').selectOption('en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(245, 247, 251)');
});

test('all three languages fit compact login and signup forms on small screens', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto('/signup');
  for (const language of ['en', 'ps', 'fa']) {
    await page.locator('#ui-language').selectOption(language);
    await expectNoOverflow(page);
    await expect(page.locator('#name')).toBeVisible();
    expect(await page.locator('section').evaluate(element => element.getBoundingClientRect().width)).toBeLessThanOrEqual(448);
  }
  await page.screenshot({ path: testInfo.outputPath('signup-dari-light-mobile.png'), fullPage: true });
  await page.getByRole('button', { name: 'حساب بسازید', exact: true }).click();
  await expect(page.getByText('حداقل ۱۲ نویسه استفاده کنید.')).toBeVisible();
});

test('navbar switches all current staff pages to RTL dark mode and keeps requests authenticated', async ({ page }, testInfo) => {
  await signIn(page);
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  const originalSidebar = await page.locator('#app-sidebar').boundingBox();
  for (const language of ['en', 'ps', 'fa']) {
    await page.locator('#ui-language').selectOption(language);
    const direction = language === 'en' ? 'ltr' : 'rtl';
    await expect(page.locator('#app-sidebar')).toHaveCSS('direction', direction);
    await expect(page.locator('#main-content')).toHaveCSS('direction', direction);
    const sidebar = await page.locator('#app-sidebar').boundingBox();
    const main = await page.locator('#main-content').boundingBox();
    expect(sidebar.x).toBe(originalSidebar.x);
    expect(sidebar.x + sidebar.width).toBeLessThanOrEqual(main.x);
    const toggle = page.locator('button[aria-controls="app-sidebar"]');
    await toggle.click();
    await expect(page.locator('#app-sidebar')).toBeHidden();
    await toggle.click();
    await expect(page.locator('#app-sidebar')).toBeVisible();
  }
  await page.locator('#ui-language').selectOption('ps');
  await expect(page.getByRole('heading', { name: 'عمومي کتنه', exact: true })).toBeVisible();
  await expect(page.getByText('نالوستي خبرتیاوې', { exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'اصلي مېنو' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('navbar-pashto-dark-desktop.png'), fullPage: true });
  await page.getByRole('link', { name: 'ناروغان', exact: true }).click();
  await expect(page.getByRole('table')).toContainText(patient.name);
  await expect(page.getByRole('columnheader', { name: 'د زېږېدو نېټه' })).toBeVisible();
  await expect(page.getByRole('table')).toContainText(patient.phone);
  await page.getByRole('link', { name: 'ناروغ ثبت کړئ', exact: true }).click();
  await page.getByLabel('بشپړ نوم').fill('Fictional Patient');
  await page.getByRole('button', { name: 'ناروغ خوندي کړه' }).click();
  await expect(page.getByText('د زېږېدو ریښتینې نېټه ولیکئ چې په راتلونکي کې نه وي.')).toBeVisible();
  await page.locator('#ui-language').selectOption('fa');
  await expect(page.getByLabel('نام کامل')).toHaveValue('Fictional Patient');
  await expect(page.getByText('تاریخ تولد واقعی وارد کنید که در آینده نباشد.')).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await expectNoOverflow(page);
  await page.screenshot({ path: testInfo.outputPath('patient-form-dari-dark-mobile.png'), fullPage: true });
  await page.getByRole('button', { name: 'تغییر به حالت روشن' }).click();
  await page.setViewportSize({ width: 320, height: 812 });
  await expectNoOverflow(page);
  await page.getByRole('button', { name: 'خروج', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'خوش آمدید' })).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([storageKey]);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'خوش آمدید' })).toBeVisible();
});

test('system dark preference and malformed saved settings have safe defaults', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(key => localStorage.setItem(key, '{broken-json'), storageKey);
  await page.goto('/login');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('blocked browser storage still permits theme and language changes', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new Error('Storage unavailable'); };
    Storage.prototype.setItem = () => { throw new Error('Storage unavailable'); };
  });
  await page.goto('/login');
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.locator('#ui-language').selectOption('ps');
  await expect(page.getByRole('heading', { name: 'بېرته ښه راغلاست' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
