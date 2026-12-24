import { test, expect } from './browserTest.js';

const storageKey = 'hospital-rx-preferences';
const patient = { _id: '507f1f77bcf86cd799439011', name: 'Fictional Patient', dateOfBirth: '1995-06-15T00:00:00.000Z', gender: 'male', phone: '+93 700 000 000', address: 'Fictional address' };

async function signIn(page, fields = {}) {
  const user = { id: 'fictional-admin', name: 'Fictional Admin', email: 'admin@example.test', role: 'hospital_admin' };
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { user, token: 'fictional-preferences-token' } }));
  await page.route('**/api/auth/me/profile', route => route.fulfill({ json: { user: { ...user, profileVersion: 0 } } }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user } }));
  await page.route('**/api/auth/logout', route => route.fulfill({ json: {} }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: {
    notifications: { unread: 2 }, users: { total: 6 }, patients: { total: 4 }, generatedAt: '2026-12-07T07:00:00Z', ...fields,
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

test.describe('phone navigation and forms', () => {
  test.use({ isMobile: true, hasTouch: true });
  for (const [width, height] of [[320, 568], [360, 640], [375, 667], [390, 844], [412, 915], [430, 932], [667, 375], [844, 390]]) {
    test('phone controls and drawer fit at ' + width + 'x' + height, async ({ page }, info) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await signIn(page);
      const main = page.locator('#main-content');
      const sidebar = page.locator('#app-sidebar');
      const toggle = page.locator('button[aria-controls="app-sidebar"]');
      await expect(sidebar).toBeHidden();
      for (const language of ['en', 'ps', 'fa']) {
        await page.locator('#ui-language').selectOption(language);
        await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
        await expectNoOverflow(page);
        for (const control of await page.locator('.app-header-actions button, .app-header-actions a, #ui-language, button[aria-controls="app-sidebar"]').all()) {
          if (!(await control.isVisible())) continue;
          const bounds = await control.boundingBox();
          expect(bounds.x).toBeGreaterThanOrEqual(0);
          expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
          expect(bounds.y + bounds.height).toBeLessThan(height);
          expect(bounds.height).toBeGreaterThanOrEqual(44);
        }
      }
      await page.locator('#ui-language').selectOption('en');
      const original = await main.boundingBox();
      await toggle.click();
      await expect(sidebar).toBeVisible();
      await expect(main).toHaveAttribute('inert', '');
      await expect(sidebar).toBeFocused();
      const menuBounds = await sidebar.boundingBox();
      const headerBounds = await page.locator('header').boundingBox();
      expect(menuBounds.x).toBe(0);
      expect(menuBounds.y).toBe(headerBounds.height);
      expect(menuBounds.y + menuBounds.height).toBeLessThanOrEqual(height);
      expect(await main.boundingBox()).toEqual(original);
      const menu = sidebar.locator('nav');
      await menu.locator('a[href="/settings"]').scrollIntoViewIfNeeded();
      const settingsBounds = await menu.locator('a[href="/settings"]').boundingBox();
      expect(settingsBounds.y).toBeGreaterThan(menuBounds.y);
      expect(settingsBounds.y + settingsBounds.height).toBeLessThanOrEqual(height);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      if (width === 320 || width === 844) await page.screenshot({ path: info.outputPath('phone-drawer.png'), animations: 'disabled' });
      await page.keyboard.press('Escape');
      await expect(sidebar).toBeHidden();
      await expect(toggle).toBeFocused();
      await toggle.click();
      await page.locator('.mobile-menu-backdrop').click({ position: { x: width - 8, y: 8 } });
      await expect(sidebar).toBeHidden();
      await toggle.click();
      await sidebar.locator('nav a[href="/patients"]').click();
      await expect(sidebar).toBeHidden();
      await expect(main).not.toHaveAttribute('inert');
      await expect(main.getByRole('table')).toContainText(patient.name);
      expect(await main.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      await main.getByRole('link', { name: 'Register patient', exact: true }).click();
      await expect(page.locator('#patient-name')).toBeVisible();
      await expect(page.locator('#patient-name')).toHaveCSS('font-size', '16px');
      await page.locator('#patient-name').fill('Fictional Phone Patient');
      await main.getByRole('button', { name: 'Save patient', exact: true }).click();
      await expect(main.getByRole('alert').first()).toBeVisible();
      await expectNoOverflow(page);
      expect(await main.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      if (width === 320) await page.screenshot({ path: info.outputPath('phone-patient-form.png'), animations: 'disabled' });
      await page.route('**/api/messages/conversations?*', route => route.fulfill({ json: { conversations: [], pagination: { page: 1, totalPages: 0 } } }));
      await toggle.click();
      await page.locator('header a[href="/messages"]').click();
      await expect(sidebar).toBeHidden();
      await expect(main.getByRole('heading', { name: 'Messages', exact: true })).toBeVisible();
      await expect(main).not.toHaveAttribute('inert');
    });
  }
});

// ګډ چوکاټ د اصلي QHD مانیټر، 4K، ټابلیټ او موبایل په اندازو ازمویو.
for (const [width, height] of [[320, 812], [768, 1024], [1024, 768], [1366, 768], [1920, 1080], [2560, 1440], [3840, 2160]]) {
  test('responsive workspace uses available width at ' + width + 'x' + height, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/api/patients/' + patient._id, route => route.fulfill({ json: { patient } }));
    await page.route('**/api/patients/' + patient._id + '/account-link', route => route.fulfill({ json: { link: null, version: 0 } }));
    await page.route('**/api/auth/users?*', route => route.fulfill({ json: { users: [], pagination: { page: 1, limit: 50, total: 0, totalPages: 0 } } }));
    await page.route('**/api/messages/conversations?*', route => route.fulfill({ json: { conversations: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } } }));
    await signIn(page, {
      period: { date: '2026-12-07', timeZone: 'Asia/Kabul' },
      appointments: { total: 7, scheduled: 2, checked_in: 1, in_progress: 1, completed: 1, cancelled: 1, no_show: 1 },
      doctors: { total: 4, active: 3 }, prescriptions: { total: 18, catalogDrafts: 2 },
      trend: { from: '2026-12-01', to: '2026-12-07', series: [{ key: 'registrations', label: 'Patient registrations' }, { key: 'appointments', label: 'Appointments' }], rows: Array.from({ length: 7 }, (_, index) => ({ date: '2026-12-0' + (index + 1), registrations: index + 2, appointments: index + 4 })) },
    });
    const charts = page.locator('.dashboard-charts > section');
    const activity = await charts.first().boundingBox();
    const distribution = await charts.last().boundingBox();
    if (width >= 1366) expect(distribution.x).toBeGreaterThanOrEqual(activity.x + activity.width);
    else expect(distribution.y).toBeGreaterThanOrEqual(activity.y + activity.height);
    if (width >= 2560) {
      const plot = await page.locator('.dashboard-activity-plot').boundingBox();
      expect(plot.height).toBeGreaterThan(height * .4);
      expect(plot.y + plot.height).toBeLessThan(height);
    }
    if (width === 2560) {
      const original = await page.locator('#dashboard-title').boundingBox();
      for (const language of ['ps', 'fa', 'en']) {
        await page.locator('#ui-language').selectOption(language);
        await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
        await expect(page.locator('html')).toHaveCSS('font-size', '16px');
        expect((await page.locator('#dashboard-title').boundingBox()).x).toBe(original.x);
      }
      await page.screenshot({ path: info.outputPath('responsive-qhd-dashboard.png'), animations: 'disabled' });
      await page.getByRole('button', { name: 'Switch to dark mode' }).click();
      await page.screenshot({ path: info.outputPath('responsive-qhd-dashboard-dark.png'), animations: 'disabled' });
    }
    for (const path of ['/', '/patients', '/patients/new', '/patients/' + patient._id, '/messages']) {
      if (path !== '/') await page.goto(path);
      const main = page.locator('#main-content');
      await expect(main.locator('h1').first()).toBeVisible();
      if (path === '/patients') await expect(main.getByRole('table')).toContainText(patient.name);
      if (path === '/patients/new') await expect(page.locator('#patient-name')).toBeVisible();
      const section = await main.locator('.workspace-content > section').boundingBox();
      const workspace = await main.locator('.workspace-content').boundingBox();
      expect(Math.abs(section.width - workspace.width)).toBeLessThanOrEqual(1);
      expect(await main.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      await expectNoOverflow(page);
      const header = await page.locator('.app-header-content').boundingBox();
      expect(header.width).toBeGreaterThanOrEqual(width - 2);
      if (width === 2560 && path === '/patients/new') await page.screenshot({ path: info.outputPath('responsive-qhd-patient-form.png'), animations: 'disabled' });
    }
  });
}

test('desktop main scrolling keeps navbar and sidebar profile fixed with an independently scrollable menu', async ({ page }, info) => {
  await page.route('**/api/settings/hospital', route => route.fulfill({ json: { settings: { version: 0, timeZone: 'Asia/Kabul' } } }));
  await page.setViewportSize({ width: 1366, height: 620 });
  await signIn(page);
  await page.locator('nav a[href="/account"]').click();
  await expect(page.getByLabel('Name', { exact: true })).toBeVisible();
  const main = page.locator('#main-content');
  const profile = page.locator('.sidebar-profile');
  const menu = page.locator('.sidebar-navigation');
  const header = page.locator('header');
  await main.evaluate(element => { element.scrollTop = 0; });
  await menu.evaluate(element => { element.scrollTop = 0; });
  const before = await profile.boundingBox();
  const headerBefore = await header.boundingBox();
  expect(before.y - (headerBefore.y + headerBefore.height)).toBeLessThanOrEqual(16);
  await main.hover(); await page.mouse.wheel(0, 400);
  await expect.poll(() => main.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  expect((await profile.boundingBox()).y).toBe(before.y);
  expect((await header.boundingBox()).y).toBe(headerBefore.y);
  expect(await menu.evaluate(element => element.scrollTop)).toBe(0);
  await page.screenshot({ path: info.outputPath('fixed-sidebar.png'), animations: 'disabled' });
  await menu.hover(); await page.mouse.wheel(0, 500);
  await expect.poll(() => menu.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  expect((await profile.boundingBox()).y).toBe(before.y);
  await menu.locator('a[href="/settings"]').click();
  await expect.poll(() => main.evaluate(element => element.scrollTop)).toBe(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('sidebar search filters translated menu labels, clears and expands from minimized mode', async ({ page }) => {
  await signIn(page);
  const sidebar = page.locator('#app-sidebar');
  const search = sidebar.getByRole('searchbox');
  await expect(search).toBeVisible();
  expect(await search.evaluate(element => Boolean(document.querySelector('.sidebar-profile').compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  for (const [language, label] of [['en', 'Patients'], ['ps', 'ناروغان'], ['fa', 'مریضان']]) {
    await page.locator('#ui-language').selectOption(language);
    await search.fill(label);
    await expect(sidebar.locator('nav a[href="/patients"]')).toBeVisible();
    await expect(sidebar.locator('nav a[href="/doctors"]')).toBeHidden();
    await search.fill('no-such-menu');
    await expect(sidebar.locator('nav a:visible')).toHaveCount(0);
    await search.press('Escape');
    await expect(sidebar.locator('nav a[href="/doctors"]')).toBeVisible();
  }
  await page.locator('#ui-language').selectOption('en');
  await search.fill('  PATIENTS  ');
  await sidebar.getByRole('button', { name: 'Clear menu search' }).click();
  await expect(search).toHaveValue('');
  await page.locator('button[aria-controls="app-sidebar"]').click();
  await expect(search).toBeHidden();
  await sidebar.getByRole('button', { name: 'Search menu' }).click();
  await expect(search).toBeFocused();
  await page.setViewportSize({ width: 320, height: 812 });
  await expectNoOverflow(page);
});

test('language and theme persist across refresh and translate validation without clearing input', async ({ page }, testInfo) => {
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill('person@example.test');
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.locator('#ui-language').selectOption('ps');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ps');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'ننوتل', exact: true })).toBeVisible();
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
  await expect(page.locator('#email')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'تغییر به حالت روشن' }).click();
  await page.locator('#ui-language').selectOption('en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(245, 247, 251)');
});

test('all three languages fit the login form on small screens without public registration', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto('/login');
  let englishSizes;
  for (const language of ['en', 'ps', 'fa']) {
    await page.locator('#ui-language').selectOption(language);
    await page.evaluate(() => document.fonts.ready);
    const sizes = await page.evaluate(() => ['body', '#email', 'label[for="email"]', 'button[type="submit"]'].map(selector => {
      const style = getComputedStyle(document.querySelector(selector));
      return { size: style.fontSize, lineHeight: style.lineHeight };
    }));
    if (language === 'en') englishSizes = sizes;
    else {
      expect(sizes).toEqual(englishSizes);
      await expect(page.locator('label[for="email"]')).toHaveCSS('font-family', /Bahij Zar/);
    }
    await expectNoOverflow(page);
    await expect(page.locator('#email')).toBeVisible();
    await expect(page.locator('a[href="/signup"]')).toHaveCount(0);
  }
  await page.screenshot({ path: testInfo.outputPath('login-dari-light-mobile.png'), fullPage: true });
  await page.locator('button[type="submit"]').click();
  await expect(page.locator('#email-error')).toBeVisible();
});

test('languages share text sizes and preserve layout with the same Pashto and Dari web font', async ({ page }, testInfo) => {
  await signIn(page);
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  const originalSidebar = await page.locator('#app-sidebar').boundingBox();
  const toggle = page.locator('button[aria-controls="app-sidebar"]');
  const originalToggle = await toggle.boundingBox();
  const originalLanguage = await page.locator('#ui-language').boundingBox();
  const originalHeading = await page.locator('#dashboard-title').boundingBox();
  const originalCard = await page.locator('dl > div').first().boundingBox();
  const originalNavigation = await page.locator('#app-sidebar nav a').first().boundingBox();
  let englishSizes;
  for (const language of ['en', 'ps', 'fa']) {
    await page.locator('#ui-language').selectOption(language);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('#app-sidebar')).toHaveCSS('direction', 'ltr');
    await expect(page.locator('#main-content')).toHaveCSS('direction', 'ltr');
    await page.evaluate(() => document.fonts.ready);
    const sizes = await page.evaluate(() => ['body', '#dashboard-title', '#ui-language', '#app-sidebar nav a', 'dl dt', 'dl dd'].map(selector => {
      const style = getComputedStyle(document.querySelector(selector));
      return { size: style.fontSize, lineHeight: style.lineHeight };
    }));
    if (language === 'en') englishSizes = sizes;
    else {
      expect(sizes).toEqual(englishSizes);
      await expect(page.locator('body')).toHaveCSS('font-family', /Bahij Zar/);
    }
    const sidebar = await page.locator('#app-sidebar').boundingBox();
    const main = await page.locator('#main-content').boundingBox();
    expect(sidebar.x).toBe(originalSidebar.x);
    expect(sidebar.x + sidebar.width).toBeLessThanOrEqual(main.x);
    expect((await toggle.boundingBox()).x).toBe(originalToggle.x);
    expect((await page.locator('#ui-language').boundingBox()).x).toBe(originalLanguage.x);
    expect((await page.locator('#dashboard-title').boundingBox()).x).toBe(originalHeading.x);
    expect((await page.locator('dl > div').first().boundingBox()).x).toBe(originalCard.x);
    expect((await page.locator('#app-sidebar nav a').first().boundingBox()).y).toBe(originalNavigation.y);
    await toggle.click();
    await expect(page.locator('#app-sidebar')).toBeVisible();
    await expect(page.locator('#app-sidebar')).toHaveCSS('width', '70px');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(page.locator('#app-sidebar')).toBeVisible();
  }
  await page.locator('#ui-language').selectOption('ps');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('body')).toHaveCSS('font-family', /Bahij Zar/);
  const fontCheck = await page.evaluate(() => ({
    regular: document.fonts.check('400 16px "Bahij Zar"', 'پښتو'),
    bold: document.fonts.check('700 16px "Bahij Zar"', 'پښتو'),
    assets: performance.getEntriesByType('resource').filter(entry => entry.name.includes('BahijZar-')).length,
  }));
  expect(fontCheck).toEqual({ regular: true, bold: true, assets: 2 });
  const client = await page.context().newCDPSession(page);
  await client.send('DOM.enable');
  await client.send('CSS.enable');
  const document = await client.send('DOM.getDocument');
  const node = await client.send('DOM.querySelector', { nodeId: document.root.nodeId, selector: '#dashboard-title' });
  const rendered = await client.send('CSS.getPlatformFontsForNode', { nodeId: node.nodeId });
  expect(rendered.fonts.some(font => font.familyName === 'Bahij Zar' && font.isCustomFont && font.glyphCount > 0)).toBe(true);
  await page.locator('#ui-language').selectOption('fa');
  await page.evaluate(() => document.fonts.ready);
  const dariFonts = await client.send('CSS.getPlatformFontsForNode', { nodeId: node.nodeId });
  expect(dariFonts.fonts.some(font => font.familyName === 'Bahij Zar' && font.isCustomFont && font.glyphCount > 0)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('navbar-dari-shared-font.png'), fullPage: true });
  await page.locator('#ui-language').selectOption('ps');
  await client.detach();
  await expect(page.getByRole('heading', { name: 'عمومي کتنه', exact: true })).toBeVisible();
  await expect(page.getByText('نالوستي خبرتیاوې', { exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'اصلي مېنو' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('navbar-pashto-dark-desktop.png'), fullPage: true });
  await page.getByRole('link', { name: 'ناروغان', exact: true }).click();
  await expect(page.getByRole('table')).toContainText(patient.name);
  await expect(page.getByRole('columnheader', { name: 'د زېږېدو نېټه' })).toBeVisible();
  await expect(page.getByRole('table')).toContainText(patient.phone);
  const firstColumn = await page.getByRole('columnheader', { name: 'ناروغ', exact: true }).boundingBox();
  await page.locator('#ui-language').selectOption('fa');
  expect((await page.getByRole('columnheader', { name: 'مریض', exact: true }).boundingBox()).x).toBe(firstColumn.x);
  await page.locator('#ui-language').selectOption('ps');
  await page.getByRole('link', { name: 'ناروغ ثبت کړئ', exact: true }).click();
  await page.getByLabel('بشپړ نوم', { exact: true }).fill('Fictional Patient');
  await page.getByRole('button', { name: 'ناروغ خوندي کړه' }).click();
  await expect(page.getByText('د زېږېدو ریښتینې نېټه ولیکئ چې په راتلونکي کې نه وي.')).toBeVisible();
  await page.locator('#ui-language').selectOption('fa');
  await expect(page.getByLabel('نام کامل', { exact: true })).toHaveValue('Fictional Patient');
  await expect(page.getByText('تاریخ تولد واقعی وارد کنید که در آینده نباشد.')).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await expectNoOverflow(page);
  await page.screenshot({ path: testInfo.outputPath('patient-form-dari-dark-mobile.png'), fullPage: true });
  await page.getByRole('button', { name: 'تغییر به حالت روشن' }).click();
  await page.setViewportSize({ width: 320, height: 812 });
  await expectNoOverflow(page);
  await page.locator('button[aria-controls="app-sidebar"]').click();
  await expect(page.getByRole('button', { name: 'خروج', exact: true })).toBeHidden();
  await page.locator('button[aria-controls="app-sidebar"]').click();
  await page.getByRole('button', { name: 'خروج', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('#email')).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([storageKey]);
  await page.reload();
  await expect(page.locator('#email')).toBeVisible();
});

test('minimized sidebar keeps icon links, accessible names and active navigation in all languages', async ({ page }, testInfo) => {
  await signIn(page);
  const sidebar = page.locator('#app-sidebar');
  const toggle = page.locator('button[aria-controls="app-sidebar"]');
  const originalMain = await page.locator('#main-content').boundingBox();
  await toggle.click();
  await expect(sidebar).toBeVisible();
  await expect(sidebar).toHaveCSS('width', '70px');
  expect((await page.locator('#main-content').boundingBox()).x).toBeLessThan(originalMain.x);
  const names = { en: 'My account', ps: 'زما حساب', fa: 'حساب من' };
  const logoutNames = { en: 'Sign out', ps: 'وتل', fa: 'خروج' };
  for (const language of ['en', 'ps', 'fa']) {
    await page.locator('#ui-language').selectOption(language);
    await expect(sidebar).toHaveCSS('width', '70px');
    expect((await sidebar.boundingBox()).x).toBe(0);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    const account = sidebar.getByRole('link', { name: names[language], exact: true });
    await expect(account).toHaveAttribute('title', names[language]);
    await expect(account.locator('svg')).toBeVisible();
    const logout = sidebar.locator('.sidebar-footer').getByRole('button', { name: logoutNames[language], exact: true });
    await expect(logout).toBeVisible();
    await expect(logout).toHaveAttribute('title', logoutNames[language]);
    await expect(page.locator('header').getByRole('button', { name: logoutNames[language], exact: true })).toHaveCount(0);
    const sidebarBounds = await sidebar.boundingBox();
    const logoutBounds = await logout.boundingBox();
    expect(sidebarBounds.y + sidebarBounds.height - logoutBounds.y - logoutBounds.height).toBeLessThan(20);
    await expectNoOverflow(page);
  }
  await page.locator('#ui-language').selectOption('en');
  const account = sidebar.getByRole('link', { name: 'My account', exact: true });
  await account.focus(); await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'User profile', exact: true })).toBeVisible();
  await expect(account).toHaveAttribute('aria-current', 'page');
  await expect(sidebar).toHaveCSS('width', '70px');
  await page.screenshot({ path: testInfo.outputPath('sidebar-minimized-light-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.locator('#ui-language').selectOption('ps');
  await page.screenshot({ path: testInfo.outputPath('sidebar-minimized-pashto-dark.png'), fullPage: true });
  await toggle.click();
  await expect(sidebar).toHaveCSS('width', '210px');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.setViewportSize({ width: 375, height: 812 });
  await toggle.click(); await expect(sidebar).toBeHidden();
  await toggle.click(); await expect(sidebar).toBeVisible();
  await expectNoOverflow(page);
});

test('system dark preference and malformed saved settings have safe defaults', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(key => localStorage.setItem(key, '{broken-json'), storageKey);
  await page.goto('/login');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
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
  await expect(page.getByRole('button', { name: 'ننوتل', exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
