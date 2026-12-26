import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

const actor = '507f1f77bcf86cd799439001';
const settings = { hospitalName: 'Fictional teaching hospital', address: 'Fictional address', phone: '+93 700 123 456', email: 'clinic@example.test', timeZone: 'Asia/Kabul', version: 3, updatedAt: '2026-12-16T05:00:00Z' };
const event = { _id: '607f1f77bcf86cd799439001', actor, action: 'hospital_settings_updated', targetType: 'hospital_settings', targetId: 'hospital', at: '2026-12-16T05:00:00Z', previousVersion: 2, version: 3, reason: 'Fictional public contact review', changes: [{ field: 'hospitalName', before: 'Old fictional name', after: settings.hospitalName }] };
async function setup(page, role = 'hospital_admin', language = 'en') {
  await page.addInitScript(({ language }) => { localStorage.setItem('hospital-rx-token', 'fictional-token'); if (!localStorage.getItem('hospital-rx-preferences')) localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: language === 'en' ? 'light' : 'dark' })); }, { language });
  await page.route(/^https?:\/\/[^/]+\/api\//, route => route.fulfill({ status: 500, json: {} }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: actor, name: 'Fictional user', role } } }));
  await page.route('**/api/settings/hospital', route => route.fulfill({ json: { settings } }));
  await page.route('**/api/audit-logs?*', route => route.fulfill({ json: { logs: [event], pagination: { page: 1, totalPages: 1 } } }));
}
test('settings uses explicit version and changed fields only; optional contacts can be cleared', async ({ page }) => {
  await setup(page); const writes = [];
  await page.route('**/api/settings/hospital', route => {
    if (route.request().method() === 'PATCH') { const body = route.request().postDataJSON(); writes.push(body); return route.fulfill({ json: { settings: { ...settings, hospitalName: body.hospitalName, email: '', version: 4 } } }); }
    return route.fulfill({ json: { settings } });
  });
  await page.goto('/settings'); await page.getByLabel('Hospital name', { exact: true }).fill('New fictional hospital');
  await page.getByLabel('Email address', { exact: true }).fill(''); await page.getByLabel('Reason', { exact: true }).fill('Fictional contact update');
  await page.getByRole('button', { name: 'Save hospital settings', exact: true }).click();
  await expect(page.getByText('Version 4', { exact: true })).toBeVisible();
  expect(writes).toEqual([{ version: 3, reason: 'Fictional contact update', hospitalName: 'New fictional hospital', email: '' }]);
  await expect(page.getByLabel('Reason', { exact: true })).toHaveValue('');
});
test('settings blocks no-change, HTML, phone and contact validation without writes', async ({ page }) => {
  await setup(page); let writes = 0;
  await page.route('**/api/settings/hospital', route => { if (route.request().method() !== 'GET') writes++; return route.fulfill({ json: { settings } }); });
  await page.goto('/settings'); await page.getByLabel('Reason', { exact: true }).fill('Fictional review'); await page.getByRole('button', { name: 'Save hospital settings' }).click();
  await expect(page.getByText('Change at least one hospital setting.')).toBeVisible();
  await page.getByLabel('Hospital name', { exact: true }).fill('<b>Bad name</b>'); await page.getByLabel('Phone number', { exact: true }).fill('abc');
  await page.getByRole('button', { name: 'Save hospital settings' }).click();
  await expect(page.getByText('Use a phone number with 7 to 15 digits.')).toBeVisible(); expect(writes).toBe(0);
});

test('admin publishes the full logo and name to navbar and login, persists on reload and can remove it', async ({ page }, info) => {
  await setup(page);
  let current = { ...settings, logo: '' };
  const writes = [];
  await page.route('**/api/settings/branding', route => {
    expect(route.request().headers().authorization).toBeUndefined();
    return route.fulfill({ json: { branding: { hospitalName: current.hospitalName, logo: current.logo } } });
  });
  await page.route('**/api/settings/hospital', route => {
    if (route.request().method() === 'PATCH') {
      const body = route.request().postDataJSON();
      writes.push(body);
      current = { ...current, ...body, version: current.version + 1 };
    }
    return route.fulfill({ json: { settings: current } });
  });
  await page.route('**/api/auth/logout', route => route.fulfill({ json: {} }));
  await page.goto('/settings');
  await expect(page.getByLabel('Hospital name', { exact: true })).toHaveValue(settings.hospitalName);
  const dataUrl = await page.evaluate(() => {
    const canvas = document.createElement('canvas'); canvas.width = 300; canvas.height = 100;
    const context = canvas.getContext('2d'); context.fillStyle = '#ff0000'; context.fillRect(0, 0, 300, 100);
    return canvas.toDataURL('image/png');
  });
  await page.getByLabel('Hospital logo', { exact: true }).setInputFiles({ name: 'fictional-hospital.png', mimeType: 'image/png', buffer: Buffer.from(dataUrl.split(',')[1], 'base64') });
  const preview = page.getByAltText('Hospital logo preview', { exact: true });
  await expect(preview).toBeVisible();
  const pixels = await preview.evaluate(image => {
    const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d'); context.drawImage(image, 0, 0);
    return { width: image.naturalWidth, height: image.naturalHeight, topAlpha: context.getImageData(64, 0, 1, 1).data[3], middleAlpha: context.getImageData(1, 64, 1, 1).data[3] };
  });
  expect(pixels).toEqual({ width: 128, height: 128, topAlpha: 0, middleAlpha: 255 });
  expect(writes).toHaveLength(0);
  await expect(page.locator('header .hospital-brand img')).toHaveCount(0);
  await page.getByLabel('Hospital name', { exact: true }).fill('Fictional City Hospital');
  await page.getByLabel('Reason', { exact: true }).fill('Set fictional hospital branding');
  await page.getByRole('button', { name: 'Save hospital settings', exact: true }).click();
  await expect(page.getByText('Version 4', { exact: true })).toBeVisible();
  expect(Object.keys(writes[0]).sort()).toEqual(['hospitalName', 'logo', 'reason', 'version']);
  expect(writes[0].logo).toMatch(/^data:image\/png;base64,/);
  expect(writes[0].version).toBe(3);
  await expect(page.locator('header .hospital-brand img')).toHaveAttribute('src', current.logo);
  await expect(page.locator('header .hospital-brand')).toContainText('Fictional City Hospital');
  await expect(page.locator('#hospital-favicon')).toHaveAttribute('href', current.logo);
  await page.screenshot({ path: info.outputPath('hospital-branding-desktop.png'), fullPage: true });
  await page.reload();
  await expect(page.locator('header .hospital-brand img')).toHaveAttribute('src', current.logo);
  await expect(page.locator('#hospital-favicon')).toHaveAttribute('href', current.logo);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('.hospital-brand img')).toHaveAttribute('src', current.logo);
  await expect(page.locator('#hospital-favicon')).toHaveAttribute('href', current.logo);
  await expect(page.locator('.hospital-brand')).not.toContainText(current.hospitalName);
  await expect(page.getByText('Welcome back', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Sign in with your hospital account to continue.', { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('hospital-branding-login.png') });
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Remove logo', exact: true }).click();
  await page.getByLabel('Reason', { exact: true }).fill('Remove fictional hospital logo');
  await page.getByRole('button', { name: 'Save hospital settings', exact: true }).click();
  await expect(page.getByText('Version 5', { exact: true })).toBeVisible();
  expect(writes[1]).toEqual({ version: 4, reason: 'Remove fictional hospital logo', logo: '' });
  await expect(page.locator('header .hospital-brand img')).toHaveCount(0);
  await expect(page.locator('#hospital-favicon')).toHaveAttribute('href', /data:image\/svg\+xml|favicon.*\.svg$/);
});

test('invalid logo files never publish, and a failed save keeps the previous public identity', async ({ page }) => {
  await setup(page);
  let writes = 0;
  await page.route('**/api/settings/hospital', route => {
    if (route.request().method() === 'PATCH') { writes++; return route.fulfill({ status: 409, json: {} }); }
    return route.fulfill({ json: { settings } });
  });
  await page.goto('/settings');
  await page.getByLabel('Hospital logo', { exact: true }).setInputFiles({ name: 'invalid.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg></svg>') });
  await expect(page.getByRole('alert')).toContainText('Choose a valid PNG or JPEG');
  expect(writes).toBe(0);
  await page.getByLabel('Hospital name', { exact: true }).fill('Unsaved hospital');
  await page.getByLabel('Reason', { exact: true }).fill('Try a fictional update');
  await expect(page.getByRole('button', { name: 'Save hospital settings', exact: true })).toBeDisabled();
  await expect(page.locator('header .hospital-brand')).toContainText(settings.hospitalName);
  expect(writes).toBe(0);
  await page.getByLabel('Hospital logo', { exact: true }).setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('invalid image bytes') });
  await expect(page.getByRole('alert')).toContainText('Choose a valid PNG or JPEG');
  expect(writes).toBe(0);
  await page.getByRole('button', { name: 'Remove logo', exact: true }).click();
  await page.getByRole('button', { name: 'Save hospital settings', exact: true }).click();
  await expect(page.getByLabel('Hospital name', { exact: true })).toHaveValue(settings.hospitalName);
  await expect(page.locator('header .hospital-brand')).toContainText(settings.hospitalName);
  expect(writes).toBe(1);
});

test('a delayed public branding read cannot overwrite newer settings', async ({ page }) => {
  await setup(page);
  await page.route('**/api/settings/branding', async route => {
    await new Promise(resolve => setTimeout(resolve, 500));
    await route.fulfill({ json: { branding: { hospitalName: 'Outdated hospital name', logo: '' } } }).catch(() => {});
  });
  await page.goto('/settings');
  await expect(page.locator('header .hospital-brand')).toContainText(settings.hospitalName);
  await page.waitForTimeout(650);
  await expect(page.locator('header .hospital-brand')).not.toContainText('Outdated hospital name');
});

test('login loads public branding and the tab icon in every new tab, with a fallback when unavailable', async ({ page, context }) => {
  const logo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/ZK0AAAAASUVORK5CYII=';
  await page.route('**/api/settings/branding', route => route.fulfill({ json: { branding: { hospitalName: 'Public Fictional Hospital', logo } } }));
  await page.goto('/login');
  await expect(page.locator('.hospital-brand img')).toHaveAttribute('src', logo);
  await expect(page.locator('#hospital-favicon')).toHaveAttribute('href', logo);
  const secondTab = await context.newPage();
  await secondTab.route('**/api/settings/branding', route => route.fulfill({ json: { branding: { hospitalName: 'Public Fictional Hospital', logo } } }));
  await secondTab.goto('/login');
  await expect(secondTab.locator('#hospital-favicon')).toHaveAttribute('href', logo);
  await secondTab.close();
  await expect(page.getByText('Public Fictional Hospital', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Email address', { exact: true })).toBeVisible();
  await page.route('**/api/settings/branding', route => route.fulfill({ status: 500, json: {} }));
  await page.reload();
  await expect(page.locator('.hospital-brand img')).toHaveCount(0);
  await expect(page.locator('.hospital-brand svg')).toBeVisible();
  await expect(page.locator('#hospital-favicon')).toHaveAttribute('href', /data:image\/svg\+xml|favicon.*\.svg$/);
  await expect(page.locator('.hospital-brand')).toHaveText('');
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled();
});
for (const status of [403, 409, 500]) test('settings failure ' + status + ' reloads version and clears stale draft without retrying writes', async ({ page }) => {
  await setup(page); let writes = 0; let reads = 0;
  await page.route('**/api/settings/hospital', route => {
    if (route.request().method() === 'PATCH') { writes++; return route.fulfill({ status, json: {} }); }
    reads++; return route.fulfill({ json: { settings: { ...settings, version: reads > 1 ? 4 : 3 } } });
  });
  await page.goto('/settings'); await page.getByLabel('Hospital name', { exact: true }).fill('Stale fictional name'); await page.getByLabel('Reason', { exact: true }).fill('Fictional review');
  await page.getByRole('button', { name: 'Save hospital settings' }).click();
  await expect(page.getByText('Version 4', { exact: true })).toBeVisible(); await expect(page.getByLabel('Hospital name', { exact: true })).toHaveValue(settings.hospitalName); expect(writes).toBe(1);
});
for (const role of ['patient', 'doctor', 'receptionist', 'hospital_pharmacist', 'external_pharmacist']) test(role + ' can read contacts but cannot edit or access audit', async ({ page }) => {
  await setup(page, role); let reads = 0;
  await page.route('**/api/audit-logs?*', route => { reads++; return route.fulfill({ status: 403, json: {} }); });
  await page.goto('/settings'); await expect(page.locator('section dd').filter({ hasText: settings.hospitalName })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save hospital settings' })).toHaveCount(0);
  await expect(page.getByLabel('Hospital logo', { exact: true })).toHaveCount(0);
  await page.goto('/audit-logs'); await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible(); expect(reads).toBe(0);
});
test('audit filters are applied explicitly with bounded dates and actor user ID; pagination retains applied values', async ({ page }) => {
  await setup(page); const queries = [];
  await page.route('**/api/audit-logs?*', route => { queries.push(Object.fromEntries(new URL(route.request().url()).searchParams)); return route.fulfill({ json: { logs: [event], pagination: { page: 1, totalPages: 2 } } }); });
  await page.goto('/audit-logs'); await expect(page.getByRole('heading', { name: 'Hospital settings updated' })).toBeVisible();
  await page.getByLabel('From date (Kabul)').fill('2026-12-01'); await page.getByLabel('To date (Kabul)').fill('2026-12-16');
  await page.getByLabel('Actor user account ID').fill(actor); await page.getByLabel('Event action').selectOption('hospital_settings_updated'); expect(queries).toHaveLength(1);
  await page.getByRole('button', { name: 'Apply filters' }).click(); await expect.poll(() => queries.length).toBe(2);
  await expect(page.getByRole('table')).toContainText('Old fictional name'); await expect(page.getByRole('table')).toContainText(settings.hospitalName);
  await page.getByLabel('Actor user account ID').fill('invalid draft'); await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect.poll(() => queries.length).toBe(3);
  expect(queries[2]).toEqual({ from: '2026-12-01', to: '2026-12-16', page: '2', limit: '10', action: 'hospital_settings_updated', actorId: actor });
});
test('invalid audit filters do not request data; empty response has read-only state', async ({ page }) => {
  await setup(page); let reads = 0;
  await page.route('**/api/audit-logs?*', route => { reads++; return route.fulfill({ json: { logs: [], pagination: { page: 1, totalPages: 0 } } }); });
  await page.goto('/audit-logs'); await expect(page.getByText('No recorded events for these filters.')).toBeVisible();
  await page.getByLabel('From date (Kabul)').fill('2026-01-01'); await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.getByText('Choose an ordered inclusive period of 1 to 90 days.')).toBeVisible(); expect(reads).toBe(1);
});
test('audit read failure hides stale records and can retry; session 401 logs out', async ({ page }) => {
  await setup(page); await page.goto('/audit-logs'); await expect(page.getByText('Old fictional name')).toBeVisible();
  await page.route('**/api/audit-logs?*', route => route.fulfill({ status: 500, json: {} }));
  await page.getByRole('button', { name: 'Refresh history' }).click(); await expect(page.getByRole('alert')).toContainText('Unable to load audit history'); await expect(page.getByText('Old fictional name')).toHaveCount(0);
  await page.route('**/api/audit-logs?*', route => route.fulfill({ status: 401, json: {} })); await page.getByRole('button', { name: 'Refresh history' }).click(); await expect(page).toHaveURL(/\/login$/);
});
for (const language of ['en', 'ps', 'fa']) test(language + ' settings and audit render in fixed LTR with dark mobile support', async ({ page }, info) => {
  await setup(page, 'hospital_admin', language); const t = key => translations[language]?.[key] || key;
  if (language !== 'en') await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/settings'); await expect(page.getByLabel(t('Hospital name'), { exact: true })).toHaveValue(settings.hospitalName);
  await page.screenshot({ path: info.outputPath('settings-' + language + '.png'), fullPage: true });
  await page.goto('/audit-logs'); await expect(page.getByText('Old fictional name')).toBeVisible();
  await page.screenshot({ path: info.outputPath('audit-' + language + '.png'), fullPage: true });
  expect(await page.locator('html').getAttribute('dir')).toBe('ltr'); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});


test('inventory alert limits validate, save only changed numeric settings and survive reload', async ({ page }) => {
  await setup(page);
  const writes = [];
  let current = { ...settings, lowStockThreshold: 10, expiryWarningDays: 30 };
  await page.route('**/api/settings/hospital', route => {
    if (route.request().method() === 'PATCH') {
      const body = route.request().postDataJSON(); writes.push(body);
      const { version, reason, ...changes } = body;
      current = { ...current, ...changes, version: current.version + 1 };
    }
    return route.fulfill({ json: { settings: current } });
  });
  await page.goto('/settings');
  await page.getByLabel('Low-stock threshold (units)', { exact: true }).fill('0');
  await page.getByLabel('Expiry warning (days)', { exact: true }).fill('366');
  await page.getByLabel('Reason', { exact: true }).fill('Fictional inventory alert policy');
  await page.getByRole('button', { name: 'Save hospital settings', exact: true }).click();
  await expect(page.getByText('Enter a whole number from 1 to 1000000.', { exact: true })).toBeVisible();
  await expect(page.getByText('Enter a whole number from 1 to 365.', { exact: true })).toBeVisible();
  expect(writes).toHaveLength(0);
  await page.getByLabel('Low-stock threshold (units)', { exact: true }).fill('25');
  await page.getByLabel('Expiry warning (days)', { exact: true }).fill('14');
  await page.getByRole('button', { name: 'Save hospital settings', exact: true }).click();
  await expect(page.getByText('Version 4', { exact: true })).toBeVisible();
  expect(writes).toEqual([{ version: 3, reason: 'Fictional inventory alert policy', lowStockThreshold: 25, expiryWarningDays: 14 }]);
  await page.reload();
  await expect(page.getByLabel('Low-stock threshold (units)', { exact: true })).toHaveValue('25');
  await expect(page.getByLabel('Expiry warning (days)', { exact: true })).toHaveValue('14');
});

test('personal settings apply immediately, persist per browser and keep a hospital draft untouched', async ({ page }) => {
  await setup(page); let writes = 0;
  await page.route('**/api/settings/hospital', route => {
    if (route.request().method() !== 'GET') writes++;
    return route.fulfill({ json: { settings } });
  });
  await page.goto('/settings');
  await page.getByLabel('Hospital name', { exact: true }).fill('Unsaved fictional hospital');
  await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByLabel('Display language', { exact: true }).selectOption('ps');
  await expect(page.locator('#ui-language')).toHaveValue('ps');
  await expect(page.getByLabel(translations.ps['Hospital name'], { exact: true })).toHaveValue('Unsaved fictional hospital');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await page.reload();
  await expect(page.locator('#settings-language')).toHaveValue('ps');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(writes).toBe(0);
});
