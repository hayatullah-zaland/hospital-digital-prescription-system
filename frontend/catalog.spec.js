import { test, expect } from './browserTest.js';

// ازموینې یوازې خیالي ځوابونه کاروي؛ عادي Database نه بدلوو.
const ingredientId = '507f1f77bcf86cd799439011';
const secondId = '607f1f77bcf86cd799439022';
const medicineId = '707f1f77bcf86cd799439033';
const metadata = { mode: 'simulated', source: 'academic_demo_manual', sourceVersion: '1', notice: 'Simulated catalog data; unsuitable for actual patient care.', createdBy: ingredientId, updatedAt: '2026-01-01T05:00:00Z' };
const ingredient = { ...metadata, _id: ingredientId, code: 'DEMO-ING-A', name: 'Fictional Ingredient A' };
const second = { ...ingredient, _id: secondId, code: 'DEMO-ING-B', name: 'Fictional Ingredient B' };
const medicine = { ...metadata, _id: medicineId, code: 'DEMO-MED-A', name: 'Fictional Medicine A', strength: '10 demo units', form: 'tablet', ingredients: [ingredient], notes: 'Fictional notes', isActive: true, version: 3, updatedBy: ingredientId };
function list(kind, records, page = 1, total = records.length) { return { [kind]: records, pagination: { page, total, totalPages: Math.ceil(total / 10), limit: 10 }, catalog: metadata }; }
async function navigate(page, path) { await page.evaluate(path => { history.pushState(null, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path); }
async function login(page, role = 'hospital_admin') {
  const user = { id: ingredientId, name: 'Fictional Staff', role, email: 'staff@example.test' };
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { user, token: 'fictional-catalog-token' } }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-12T05:00:00Z' } } }));
  await page.route('**/api/ingredients?*', route => route.fulfill({ json: list('ingredients', [ingredient, second]) }));
  await page.route('**/api/medicines?*', route => route.fulfill({ json: list('medicines', [medicine]) }));
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByLabel('Account role').selectOption(role);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
}
async function openMedicine(page) {
  await page.route('**/api/medicines/' + medicineId, route => route.fulfill({ json: { medicine, catalog: metadata } }));
  await navigate(page, '/medicines/' + medicineId);
  await expect(page.getByRole('heading', { name: medicine.name, exact: true })).toBeVisible();
}

test('catalog navigation searches, filters and paginates medicine records with retained scope', async ({ page }) => {
  await login(page);
  const queries = [];
  await page.route('**/api/medicines?*', route => {
    expect(route.request().headers().authorization).toBe('Bearer fictional-catalog-token');
    const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
    return route.fulfill({ json: list('medicines', [medicine], Number(query.page), 11) });
  });
  await page.getByRole('link', { name: 'Medicine catalog', exact: true }).click();
  await page.getByLabel('Search by name or code').fill('  Fictional  ');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByLabel('Medicine form', { exact: true }).selectOption('tablet');
  await page.getByLabel('Active status', { exact: true }).selectOption('true');
  await page.getByRole('button', { name: 'Filter by ingredient', exact: true }).click();
  await page.getByLabel('Choose simulated ingredient', { exact: true }).selectOption(ingredientId);
  await page.getByRole('button', { name: 'Next', exact: true }).last().click();
  await expect(page.getByText('11 records · Page 2 of 2')).toBeVisible();
  expect(queries.at(-1)).toEqual({ search: 'Fictional', page: '2', limit: '10', form: 'tablet', isActive: 'true', ingredientId });
  await page.reload();
  await expect(page.getByRole('cell', { name: medicine.name, exact: true })).toBeVisible();
  await expect(page).toHaveURL(/page=2/);
});

for (const role of ['hospital_admin', 'hospital_pharmacist']) {
  test(role + ' creates an ingredient and a multi-ingredient medicine using accepted fields only', async ({ page }) => {
    await login(page, role);
    await page.route('**/api/ingredients', route => {
      expect(route.request().postDataJSON()).toEqual({ code: 'DEMO-NEW', name: 'Fictional New Ingredient' });
      return route.fulfill({ status: 201, json: { ingredient, catalog: metadata } });
    });
    await page.route('**/api/ingredients/' + ingredientId, route => route.fulfill({ json: { ingredient, catalog: metadata } }));
    await navigate(page, '/ingredients');
    await page.getByRole('button', { name: 'Register ingredient', exact: true }).click();
    await page.getByLabel('Catalog code').fill(' DEMO-NEW ');
    await page.getByLabel('Catalog name').fill(' Fictional New Ingredient ');
    await page.getByRole('button', { name: 'Save catalog record', exact: true }).click();
    await expect(page.getByText('Catalog record saved successfully.')).toBeVisible();
    await expect(page).toHaveURL(/\/ingredients$/);
    await expect(page.getByRole('row').filter({ hasText: ingredient.code })).toHaveClass(/bg-success-soft/);
    await page.getByRole('link', { name: 'View saved record', exact: true }).click();
    await page.getByRole('link', { name: 'Back to ingredients', exact: true }).click();
    await page.getByRole('link', { name: 'Medicines', exact: true }).click();
    await page.getByRole('button', { name: 'Register medicine', exact: true }).click();
    await page.getByLabel('Catalog code').fill('DEMO-MED-NEW');
    await page.getByLabel('Catalog name').fill('Fictional New Medicine');
    await page.getByLabel('Strength', { exact: true }).fill('20 demo units');
    for (const id of [ingredientId, secondId]) {
      await page.getByLabel('Choose simulated ingredient', { exact: true }).selectOption(id);
      await page.getByRole('button', { name: 'Add ingredient', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Add ingredient', exact: true })).toBeDisabled();
    }
    await page.route('**/api/medicines', route => {
      expect(route.request().postDataJSON()).toEqual({ code: 'DEMO-MED-NEW', name: 'Fictional New Medicine', strength: '20 demo units', form: 'tablet', notes: '', isActive: true, ingredientIds: [ingredientId, secondId] });
      return route.fulfill({ status: 201, json: { medicine, catalog: metadata } });
    });
    await page.route('**/api/medicines/' + medicineId, route => route.fulfill({ json: { medicine, catalog: metadata } }));
    await page.getByRole('button', { name: 'Save catalog record', exact: true }).click();
    await expect(page).toHaveURL(/\/medicines$/);
    await page.getByRole('link', { name: 'View saved record', exact: true }).click();
    await expect(page).toHaveURL(new RegExp('/medicines/' + medicineId + '$'));
    await expect(page.getByText('Catalog record saved successfully.')).toBeVisible();
  });
}

test('medicine validation prevents invalid codes, missing strength and empty ingredient lists', async ({ page }) => {
  await login(page);
  await navigate(page, '/medicines');
  await page.getByRole('button', { name: 'Register medicine', exact: true }).click();
  await page.getByRole('button', { name: 'Save catalog record', exact: true }).click();
  await expect(page.getByText('Use 1 to 80 characters for strength.')).toBeVisible();
  await page.getByLabel('Catalog code').fill('bad code');
  await page.getByLabel('Catalog name').fill('Fictional Medicine');
  await page.getByLabel('Strength', { exact: true }).fill('10 demo units');
  await page.getByRole('button', { name: 'Save catalog record', exact: true }).click();
  await expect(page.getByText('Use a code of 2 to 40 letters, numbers, hyphens or underscores. Start with a letter or number.')).toBeVisible();
  await page.getByLabel('Catalog code').fill('DEMO-A');
  await page.getByRole('button', { name: 'Save catalog record', exact: true }).click();
  await expect(page.getByText('Choose 1 to 10 distinct ingredients.')).toBeVisible();
});

test('status changes confirm, preserve immutable code and send numeric version with cleared notes', async ({ page }) => {
  await login(page);
  await openMedicine(page);
  let writes = 0;
  let finish;
  await page.route('**/api/medicines/' + medicineId, async route => {
    writes++;
    expect(route.request().postDataJSON()).toEqual({ notes: '', isActive: false, version: 3 });
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({ json: { medicine: { ...medicine, notes: '', isActive: false, version: 4 } } });
  });
  await page.getByRole('button', { name: 'Edit medicine', exact: true }).click();
  await expect(page.getByLabel('Catalog code')).toHaveAttribute('readonly', '');
  await page.getByLabel('Notes (optional)').fill('');
  await page.getByLabel('Active medicine', { exact: true }).uncheck();
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Save catalog record', exact: true }).click();
  expect(writes).toBe(0);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Save catalog record', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Reload catalog record', exact: true })).toBeDisabled();
  await expect.poll(() => Boolean(finish)).toBe(true);
  finish();
  await expect(page.getByText('Inactive', { exact: true })).toBeVisible();
  await expect(page.getByText('Catalog record saved successfully.')).toBeVisible();
});

test('stale changes retain input, deliberate reload uses the latest version and no-op edits stay local', async ({ page }) => {
  await login(page);
  await openMedicine(page);
  const bodies = [];
  await page.route('**/api/medicines/' + medicineId, route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { medicine: { ...medicine, version: 5 } } });
    bodies.push(route.request().postDataJSON());
    return route.fulfill({ status: 409, json: {} });
  });
  await page.getByRole('button', { name: 'Edit medicine', exact: true }).click();
  await page.getByRole('button', { name: 'Save catalog record', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Change at least one');
  expect(bodies).toHaveLength(0);
  await page.getByLabel('Catalog name').fill('Fictional changed name');
  await page.getByRole('button', { name: 'Save catalog record', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('already exists or this medicine changed');
  await expect(page.getByLabel('Catalog name')).toHaveValue('Fictional changed name');
  expect(bodies[0]).toEqual({ name: 'Fictional changed name', version: 3 });
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Reload catalog record', exact: true }).click();
  await page.getByRole('button', { name: 'Edit medicine', exact: true }).click();
  await page.getByLabel('Catalog name').fill('Fictional changed name');
  await page.getByRole('button', { name: 'Save catalog record', exact: true }).click();
  await expect.poll(() => bodies.length).toBe(2);
  expect(bodies[1].version).toBe(5);
});

test('ingredient details preserve source and immutable fields and link to related medicines', async ({ page }) => {
  await login(page);
  await page.route('**/api/ingredients/' + ingredientId, route => route.fulfill({ json: { ingredient } }));
  await openMedicine(page);
  await page.getByRole('link', { name: ingredient.name + ' · ' + ingredient.code, exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ingredient details', exact: true })).toBeVisible();
  await expect(page.getByText(metadata.notice, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Edit|Delete/ })).toHaveCount(0);
  await page.getByRole('link', { name: 'View medicines with this ingredient', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('ingredientId=' + ingredientId));
  await page.route('**/api/ingredients?*', route => route.fulfill({ json: list('ingredients', []) }));
  await page.getByRole('button', { name: 'Filter by ingredient', exact: true }).click();
  await expect(page.getByText('No matching choices on this page.')).toBeVisible();
  await expect(page.getByLabel('Choose simulated ingredient', { exact: true })).toHaveValue(ingredientId);
});

test('doctor reads both catalogs without write controls and inactive medicine access is unavailable', async ({ page }) => {
  await login(page, 'doctor');
  await navigate(page, '/medicines');
  await expect(page.getByText('Doctors can view active medicines only.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Register medicine', exact: true })).toHaveCount(0);
  await openMedicine(page);
  await expect(page.getByRole('button', { name: 'Edit medicine', exact: true })).toHaveCount(0);
  await navigate(page, '/ingredients');
  await expect(page.getByRole('cell', { name: ingredient.name, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Register ingredient', exact: true })).toHaveCount(0);
  await navigate(page, '/medicines?isActive=false');
  await expect(page.getByRole('alert')).toContainText('active medicines only');
  await page.route('**/api/medicines/' + medicineId, route => route.fulfill({ status: 404, json: {} }));
  await navigate(page, '/medicines/' + medicineId);
  await expect(page.getByRole('alert')).toContainText('unavailable');
});

for (const role of ['receptionist', 'patient', 'external_pharmacist']) {
  test(role + ' cannot request catalogs through navigation or direct routes', async ({ page }) => {
    await login(page, role);
    let requests = 0;
    await page.route(/\/api\/(medicines|ingredients)/, route => { requests++; return route.abort(); });
    await expect(page.getByRole('link', { name: 'Medicine catalog', exact: true })).toHaveCount(0);
    for (const path of ['/medicines', '/ingredients', '/medicines/' + medicineId, '/ingredients/' + ingredientId]) {
      await navigate(page, path);
      await expect(page.getByRole('heading', { name: 'Access denied', exact: true })).toBeVisible();
    }
    expect(requests).toBe(0);
  });
}

test('duplicate ingredient writes preserve the form and expired writes clear the session', async ({ page }) => {
  await login(page);
  await navigate(page, '/ingredients');
  await page.getByRole('button', { name: 'Register ingredient', exact: true }).click();
  await page.getByLabel('Catalog code').fill('DEMO-A');
  await page.getByLabel('Catalog name').fill('Fictional ingredient');
  await page.route('**/api/ingredients', route => route.fulfill({ status: 409, json: {} }));
  await page.getByRole('button', { name: 'Save catalog record', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('code already exists');
  await expect(page.getByLabel('Catalog name')).toHaveValue('Fictional ingredient');
  await page.route('**/api/ingredients', route => route.fulfill({ status: 401, json: {} }));
  await page.getByRole('button', { name: 'Save catalog record', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBeNull();
});

test('list retry, empty results and invalid filters never reveal old catalog rows', async ({ page }) => {
  await login(page);
  await page.route('**/api/medicines?*', route => route.fulfill({ status: 503, json: {} }));
  await navigate(page, '/medicines');
  await expect(page.getByRole('alert')).toContainText('Unable to complete');
  await page.route('**/api/medicines?*', route => route.fulfill({ json: list('medicines', []) }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText('No catalog records match these filters.')).toBeVisible();
  await navigate(page, '/medicines?ingredientId=bad');
  await expect(page.getByRole('alert')).toContainText('Check the catalog fields');
  await expect(page.getByRole('cell', { name: medicine.name, exact: true })).toHaveCount(0);
});

test('catalog creation keeps values and LTR fields across languages and mobile dark mode', async ({ page }, testInfo) => {
  await login(page);
  await navigate(page, '/medicines');
  await page.getByRole('button', { name: 'Register medicine', exact: true }).click();
  await page.getByLabel('Catalog name').fill('Fictional دوا');
  const x = (await page.locator('#catalog-code').boundingBox()).x;
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('catalog-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
  for (const language of ['ps', 'fa']) {
    await page.locator('#ui-language').selectOption(language);
    await expect(page.locator('#catalog-name')).toHaveValue('Fictional دوا');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect((await page.locator('#catalog-code').boundingBox()).x).toBe(x);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  if (await page.locator('#app-sidebar').isVisible()) await page.locator('button[aria-controls="app-sidebar"]').click();
  await page.evaluate(() => scrollTo(0, 0));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('catalog-dari-mobile-dark.png'), fullPage: true });
  await page.locator('#ui-language').selectOption('ps');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath('catalog-pashto-mobile-dark.png'), fullPage: true });
});
