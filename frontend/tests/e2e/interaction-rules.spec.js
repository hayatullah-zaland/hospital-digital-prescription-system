import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

// ټول معلومات خیالي دي؛ د کاروونکي database نه بدلوو.
const firstId = '507f1f77bcf86cd799439011';
const secondId = '607f1f77bcf86cd799439022';
const ruleId = '707f1f77bcf86cd799439033';
const userId = '807f1f77bcf86cd799439044';
const knowledge = { mode: 'simulated', source: 'academic_demo_manual', sourceVersion: '1', notice: 'Simulated interaction rules; unsuitable for actual patient care.' };
const first = { _id: firstId, name: 'Fictional Ingredient A', code: 'DEMO-A', createdBy: userId, createdAt: '2026-12-13T05:00:00Z', updatedAt: '2026-12-13T05:00:00Z', ...knowledge };
const second = { ...first, _id: secondId, name: 'Fictional Ingredient B', code: 'DEMO-B' };
const rule = { _id: ruleId, kind: 'drug_interaction', ingredients: [firstId, secondId], pairKey: firstId + ':' + secondId, outcome: 'warning', createdBy: userId, createdAt: '2026-12-13T05:00:00Z', ...knowledge };
function list(rules = [rule], page = 1, total = rules.length) { return { rules, knowledge, pagination: { page, limit: 10, total, totalPages: Math.ceil(total / 10) } }; }
function ingredients(items = [first, second], page = 1, total = items.length) { return { ingredients: items, pagination: { page, limit: 10, total, totalPages: Math.ceil(total / 10) } }; }
async function setup(page, role = 'hospital_admin', language = 'en', theme = 'light') {
  await page.addInitScript(({ language, theme }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme }));
  }, { language, theme });
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: userId, name: 'Fictional user', role } } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-13T05:00:00Z' } } }));
  await page.route('**/api/ingredients?*', route => route.fulfill({ json: ingredients() }));
  await page.route('**/api/ingredients/' + firstId, route => route.fulfill({ json: { ingredient: first } }));
  await page.route('**/api/ingredients/' + secondId, route => route.fulfill({ json: { ingredient: second } }));
  await page.route('**/api/interaction-rules?*', route => route.fulfill({ json: list() }));
  await page.route('**/api/interaction-rules/' + ruleId, route => route.fulfill({ json: { rule, knowledge } }));
}
async function create(page) {
  await page.goto('/interaction-rules');
  await page.getByRole('button', { name: 'Register interaction rule', exact: true }).click();
}
async function choosePair(page, reversed = false) {
  await page.getByRole('group', { name: 'First ingredient', exact: true }).getByLabel('Choose simulated ingredient', { exact: true }).selectOption(reversed ? secondId : firstId);
  await page.getByRole('group', { name: 'Second ingredient', exact: true }).getByLabel('Choose simulated ingredient', { exact: true }).selectOption(reversed ? firstId : secondId);
}

for (const role of ['hospital_admin', 'hospital_pharmacist', 'doctor']) {
  test(role + ' reads rules, filters one ingredient, paginates and follows canonical references', async ({ page }) => {
    await setup(page, role);
    const queries = [];
    await page.route('**/api/interaction-rules?*', route => {
      const query = Object.fromEntries(new URL(route.request().url()).searchParams); queries.push(query);
      expect(route.request().headers().authorization).toBe('Bearer fictional-token');
      return route.fulfill({ json: list([rule], Number(query.page), 11) });
    });
    await page.goto('/');
    await page.getByRole('link', { name: 'Interaction rules', exact: true }).click();
    await page.getByRole('button', { name: 'Filter rules by ingredient', exact: true }).click();
    await page.getByLabel('Choose simulated ingredient', { exact: true }).selectOption(firstId);
    await expect(page.getByText('11 rules · Page 1 of 2')).toBeVisible();
    await page.getByRole('button', { name: 'Next rules', exact: true }).click();
    await expect(page.getByText('11 rules · Page 2 of 2')).toBeVisible();
    expect(queries.at(-1)).toEqual({ page: '2', limit: '10', ingredientId: firstId });
    await page.getByRole('link', { name: 'View interaction rule ' + ruleId, exact: true }).click();
    await expect(page.getByText('Fictional Ingredient A', { exact: true })).toBeVisible();
    await expect(page.getByText('Fictional Ingredient B', { exact: true })).toBeVisible();
    await expect(page.getByText(firstId + ':' + secondId, { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /edit|delete/i })).toHaveCount(0);
    await page.getByRole('link', { name: 'View ingredient', exact: true }).first().click();
    await expect(page.getByRole('link', { name: 'View interaction rules for this ingredient', exact: true })).toHaveAttribute('href', '/interaction-rules?ingredientId=' + firstId);
    await page.getByRole('link', { name: 'View interaction rules for this ingredient', exact: true }).click();
    await expect(page).toHaveURL('/interaction-rules?ingredientId=' + firstId);
    if (role === 'doctor') await expect(page.getByRole('button', { name: 'Register interaction rule', exact: true })).toHaveCount(0);
  });
}

for (const role of ['hospital_admin', 'hospital_pharmacist']) {
  test(role + ' registers an explicitly confirmed fixed rule with only pair and outcome and pending controls', async ({ page }, testInfo) => {
    await setup(page, role);
    await create(page);
    await choosePair(page, true);
    const outcome = role === 'hospital_admin' ? 'warning' : 'no_demo_interaction';
    await page.getByLabel('Simulated rule outcome', { exact: true }).selectOption(outcome);
    let writes = 0;
    let finish;
    await page.route('**/api/interaction-rules', async route => {
      writes++;
      expect(route.request().postDataJSON()).toEqual({ ingredientIds: [secondId, firstId], outcome });
      await new Promise(resolve => { finish = resolve; });
      await route.fulfill({ status: 201, json: { rule: { ...rule, outcome }, knowledge } });
    });
    await page.route('**/api/interaction-rules/' + ruleId, route => route.fulfill({ json: { rule: { ...rule, outcome }, knowledge } }));
    page.once('dialog', dialog => dialog.dismiss());
    await page.getByRole('button', { name: 'Register interaction rule', exact: true }).click();
    expect(writes).toBe(0);
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Register interaction rule', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Saving…', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Refresh rules', exact: true })).toBeDisabled();
    await expect.poll(() => Boolean(finish)).toBe(true);
    finish();
    await expect(page.getByText('Simulated interaction rule registered successfully.')).toBeVisible();
    await expect(page).toHaveURL(/\/interaction-rules$/);
    await page.getByRole('link', { name: 'View saved record', exact: true }).click();

    await expect(page.getByText('Fictional Ingredient A', { exact: true })).toBeVisible();
    expect(writes).toBe(1);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath('interaction-rule-desktop.png'), fullPage: true });
  });
}

test('validation rejects empty and identical ingredients and a duplicate pair remains editable for review', async ({ page }) => {
  await setup(page);
  await create(page);
  await page.getByRole('button', { name: 'Register interaction rule', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Choose a current simulated ingredient.' })).toHaveCount(2);
  await expect(page.getByRole('alert').filter({ hasText: 'Choose a simulated rule outcome.' })).toBeVisible();
  await choosePair(page);
  await page.getByRole('group', { name: 'Second ingredient', exact: true }).getByLabel('Choose simulated ingredient', { exact: true }).selectOption(firstId);
  await page.getByLabel('Simulated rule outcome', { exact: true }).selectOption('warning');
  await page.getByRole('button', { name: 'Register interaction rule', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Choose two different ingredients.');
  await choosePair(page, true);
  let writes = 0;
  await page.route('**/api/interaction-rules', route => { writes++; return route.fulfill({ status: 409, json: {} }); });
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Register interaction rule', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('including the reverse order');
  await expect(page.getByLabel('Simulated rule outcome', { exact: true })).toHaveValue('warning');
  await expect(page.getByRole('group', { name: 'First ingredient', exact: true }).getByLabel('Choose simulated ingredient', { exact: true })).toHaveValue(secondId);
  expect(writes).toBe(1);
  await page.getByRole('link', { name: 'View rules for first ingredient', exact: true }).click();
  await expect(page).toHaveURL('/interaction-rules?ingredientId=' + secondId);
});

test('picker retries and paging preserve both explicit selections', async ({ page }) => {
  await setup(page);
  await page.route('**/api/ingredients?*', route => route.fulfill({ status: 503, json: {} }));
  await create(page);
  const firstGroup = page.getByRole('group', { name: 'First ingredient', exact: true });
  const secondGroup = page.getByRole('group', { name: 'Second ingredient', exact: true });
  await expect(firstGroup.getByText('Unable to load choices.')).toBeVisible();
  await page.route('**/api/ingredients?*', route => {
    const query = new URL(route.request().url()).searchParams;
    return route.fulfill({ json: ingredients(query.get('page') === '2' ? [] : [first, second], Number(query.get('page')), 11) });
  });
  await firstGroup.getByRole('button', { name: 'Try again', exact: true }).click();
  await secondGroup.getByRole('button', { name: 'Try again', exact: true }).click();
  await choosePair(page);
  await firstGroup.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(firstGroup.getByText('No matching choices on this page.')).toBeVisible();
  await expect(firstGroup.getByLabel('Choose simulated ingredient', { exact: true })).toHaveValue(firstId);
  await firstGroup.getByLabel('Search simulated ingredients', { exact: true }).fill('Fictional');
  await firstGroup.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(firstGroup.getByLabel('Choose simulated ingredient', { exact: true })).toHaveValue(firstId);
  await expect(secondGroup.getByLabel('Choose simulated ingredient', { exact: true })).toHaveValue(secondId);
});

test('detail preserves references when ingredient lookup fails and reload recovers from rule errors', async ({ page }) => {
  await setup(page);
  await page.route('**/api/ingredients/' + secondId, route => route.fulfill({ status: 404, json: {} }));
  await page.goto('/interaction-rules/' + ruleId);
  await expect(page.getByText('Ingredient details unavailable; the stored reference is preserved.')).toBeVisible();
  await expect(page.getByText(secondId, { exact: true })).toBeVisible();
  await page.route('**/api/interaction-rules/' + ruleId, route => route.fulfill({ status: 404, json: {} }));
  await page.getByRole('button', { name: 'Reload interaction rule', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('unavailable');
  await expect(page.getByText('Fictional Ingredient A', { exact: true })).toHaveCount(0);
  await page.route('**/api/interaction-rules/' + ruleId, route => route.fulfill({ json: { rule, knowledge } }));
  await page.route('**/api/ingredients/' + secondId, route => route.fulfill({ json: { ingredient: second } }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText('Fictional Ingredient B', { exact: true })).toBeVisible();
});

test('list hides stale rows on failure, supports retry and empty filters, and rejects invalid URL pagination', async ({ page }) => {
  await setup(page);
  await page.goto('/interaction-rules');
  await expect(page.getByRole('table', { name: 'Interaction rules', exact: true })).toBeVisible();
  await page.route('**/api/interaction-rules?*', route => route.fulfill({ status: 503, json: {} }));
  await page.getByRole('button', { name: 'Refresh rules', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('table', { name: 'Interaction rules', exact: true })).toHaveCount(0);
  await page.route('**/api/interaction-rules?*', route => route.fulfill({ json: list([]) }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText('No interaction rules match this filter.')).toBeVisible();
  let reads = 0;
  await page.route('**/api/interaction-rules?*', route => { reads++; return route.fulfill({ json: list() }); });
  for (const query of ['page=0', 'page=9007199254740992', 'ingredientId=bad']) {
    await page.goto('/interaction-rules?' + query);
    await expect(page.getByRole('alert')).toContainText('list filters');
  }
  expect(reads).toBe(0);
});

for (const status of [400, 403, 404, 500]) {
  test('create failure ' + status + ' retains the pair and never retries automatically', async ({ page }) => {
    await setup(page);
    await create(page);
    await choosePair(page);
    await page.getByLabel('Simulated rule outcome', { exact: true }).selectOption('no_demo_interaction');
    let writes = 0;
    await page.route('**/api/interaction-rules', route => { writes++; return route.fulfill({ status, json: {} }); });
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Register interaction rule', exact: true }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByLabel('Simulated rule outcome', { exact: true })).toHaveValue('no_demo_interaction');
    await expect(page.getByRole('group', { name: 'Second ingredient', exact: true }).getByLabel('Choose simulated ingredient', { exact: true })).toHaveValue(secondId);
    expect(writes).toBe(1);
  });
}

for (const role of ['receptionist', 'patient', 'external_pharmacist']) {
  test(role + ' cannot navigate to rules or request list and detail data', async ({ page }) => {
    await setup(page, role);
    const requests = [];
    page.on('request', request => { if (request.url().includes('/api/interaction-rules')) requests.push(request.url()); });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Interaction rules', exact: true })).toHaveCount(0);
    for (const path of ['/interaction-rules', '/interaction-rules/' + ruleId]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: 'Access denied', exact: true })).toBeVisible();
    }
    expect(requests).toEqual([]);
  });
}

test('expired rule writes clear the session and no clinical rule data is stored in localStorage', async ({ page }) => {
  await setup(page);
  await create(page);
  await choosePair(page);
  await page.getByLabel('Simulated rule outcome', { exact: true }).selectOption('warning');
  await page.route('**/api/interaction-rules', route => route.fulfill({ status: 401, json: {} }));
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Register interaction rule', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe(null);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('Fictional Ingredient');
});

for (const language of ['ps', 'fa']) {
  test(language + ' mobile form keeps selections and fixed LTR placement in dark mode', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setup(page, 'hospital_admin', language, 'dark');
    await page.goto('/interaction-rules');
    await page.getByRole('button', { name: translations[language]['Register interaction rule'], exact: true }).click();
    const group = page.getByRole('group', { name: translations[language]['First ingredient'], exact: true });
    const choice = group.getByLabel(translations[language]['Choose simulated ingredient'], { exact: true });
    await choice.selectOption(firstId);
    await expect(choice).toHaveValue(firstId);
    expect(await group.evaluate(element => getComputedStyle(element).direction)).toBe('ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath('interaction-rules-' + language + '-mobile.png'), fullPage: true });
  });
}
