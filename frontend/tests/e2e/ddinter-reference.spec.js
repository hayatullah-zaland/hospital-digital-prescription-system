import { test, expect } from './browserTest.js';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ddinterTranslations } from '../../src/locales/ddinterTranslations.js';

const drugs = [{ id: 'DDInter1', name: 'Fictional A' }, { id: 'DDInter2', name: 'Fictional B' }, { id: 'DDInter3', name: 'Fictional C' }];
const source = { name: 'DDInter 2.0', drugCount: 3, pairCount: 1, homepageUpdateDate: '2024-05-14', downloadedAt: '2026-12-29T05:00:00Z', attribution: 'Fictional test source metadata', datasetHash: 'a'.repeat(64) };
async function setup(page, language = 'en', theme = 'light', role = 'doctor') {
  await page.addInitScript(({ language, theme }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme }));
  }, { language, theme });
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: '507f1f77bcf86cd799439011', role, name: 'Fictional user' } } }));
  await page.route(/^https?:\/\/[^/]+\/api\/interaction-reference(?:\/|\?|$)/, route => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/drugs')) return route.fulfill({ json: { drugs, total: drugs.length, truncated: false } });
    return route.fulfill({ json: { source } });
  });
}

test('selects distinct reference IDs, shows all pairs, and clears stale results after selection changes', async ({ page }) => {
  await setup(page);
  await page.route('**/api/interaction-reference/check', async route => {
    const body = route.request().postDataJSON();
    expect(body).toEqual({ drugIds: ['DDInter1', 'DDInter2', 'DDInter3'] });
    await route.fulfill({ json: { check: { source, checkedAt: '2026-12-29T05:00:00Z', coverage: { listedPairCount: 1, pairCount: 3 }, pairs: [{ drugs: drugs.slice(0, 2), status: 'listed', severity: 'Major' }, { drugs: [drugs[0], drugs[2]], status: 'unknown', severity: null }, { drugs: drugs.slice(1), status: 'unknown', severity: null }] } } });
  });
  await page.goto('/interaction-reference');
  await expect(page.getByRole('heading', { name: 'DDInter reference check' })).toBeVisible();
  const check = page.getByRole('button', { name: 'Check reference pairs' });
  await expect(check).toBeDisabled();
  await page.getByLabel('Search DDInter drugs', { exact: true }).fill('fictional');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  for (const drug of drugs) await page.getByRole('button', { name: 'Add ' + drug.name, exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add Fictional A', exact: true })).toBeDisabled();
  await check.click();
  await expect(page.getByText('1 of 3 pairs listed. Unlisted pairs remain unknown.')).toBeVisible();
  await expect(page.getByText('Unknown: pair not in this download', { exact: true })).toHaveCount(2);
  await expect(page.getByText('Major', { exact: true })).toBeVisible();
  await expect(page.locator('#main-content').getByRole('button', { name: /sign|approve|dispense/i })).toHaveCount(0);
  await page.getByRole('button', { name: 'Remove Fictional A', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Reference results' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear selection' }).click();
  await expect(check).toBeDisabled();
});

test('source failure and check failure never display a successful or safe result', async ({ page }) => {
  await setup(page);
  await page.route('**/api/interaction-reference', route => route.fulfill({ status: 503, json: {} }));
  await page.goto('/interaction-reference');
  await expect(page.getByRole('alert')).toContainText('DDInter reference is unavailable');
  await expect(page.getByLabel('Search DDInter drugs', { exact: true })).toHaveCount(0);
  await page.unroute('**/api/interaction-reference');
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.getByLabel('Search DDInter drugs', { exact: true }).fill('fictional');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('button', { name: 'Add Fictional A' }).click();
  await page.getByRole('button', { name: 'Add Fictional B' }).click();
  await page.route('**/api/interaction-reference/check', route => route.fulfill({ status: 503, json: {} }));
  await page.getByRole('button', { name: 'Check reference pairs' }).click();
  await expect(page.getByRole('alert')).toContainText('No safety conclusion is available.');
  await expect(page.getByRole('heading', { name: 'Reference results' })).toHaveCount(0);
});

for (const [language, theme, width, height] of [['ps', 'dark', 320, 812], ['fa', 'light', 2560, 1440]]) {
  test(language + ' reference page is translated, responsive and keeps LTR placement', async ({ page }) => {
    const t = key => ddinterTranslations[language][key] || key;
    await page.setViewportSize({ width, height });
    await setup(page, language, theme);
    await page.goto('/interaction-reference');
    await expect(page.getByRole('heading', { name: t('DDInter reference check') })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await page.getByLabel(t('Search DDInter drugs'), { exact: true }).fill('fictional');
    await page.locator('#ddinter-search').press('Enter');
    await page.getByRole('button', { name: t('Add {name}').replace('{name}', 'Fictional A'), exact: true }).click();
    await expect(page.getByRole('button', { name: t('Add {name}').replace('{name}', 'Fictional A'), exact: true })).toHaveText(t('Selected'));
    await expect(page.getByRole('button', { name: t('Remove {name}').replace('{name}', 'Fictional A'), exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: path.join(tmpdir(), 'hospital-ddinter-' + language + '.png'), fullPage: true });
  });
}

test('patient role cannot open the reference page', async ({ page }) => {
  await setup(page, 'en', 'light', 'patient');
  await page.goto('/interaction-reference');
  await expect(page.getByRole('heading', { name: 'DDInter reference check' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Access denied', exact: true })).toBeVisible();
});
