import { readFile } from 'node:fs/promises';
import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

const password = 'Fictional account password 123!';
const backupPassword = 'Separate fictional backup password 123!';
const settings = { hospitalName: 'Fictional teaching hospital', address: '', phone: '', email: '', timeZone: 'Asia/Kabul', version: 0 };
async function setup(page, role = 'hospital_admin', language = 'en') {
  await page.addInitScript(({ language }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: language === 'en' ? 'light' : 'dark' }));
  }, { language });
  await page.route(/^https?:\/\/[^/]+\/api\//, route => route.fulfill({ status: 500, json: {} }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: '507f1f77bcf86cd799439001', name: 'Fictional admin', role } } }));
  await page.route('**/api/settings/hospital', route => route.fulfill({ json: { settings } }));
  await page.route('**/api/settings/backups', route => route.fulfill({ json: { lastPreparedAt: null, maxMiB: 20, maxRecords: 50000, automatic: false } }));
}
async function fill(page, language = 'en') {
  const t = key => translations[language]?.[key] || key;
  await page.getByLabel(t('Current account password'), { exact: true }).fill(password);
  await page.getByLabel(t('New backup password'), { exact: true }).fill(backupPassword);
  await page.getByLabel(t('Confirm backup password'), { exact: true }).fill(backupPassword);
  await page.getByLabel(t('Backup reason'), { exact: true }).fill('Fictional recovery exercise');
}

test('admin downloads an audited binary file, clears secrets and never sends confirmation or stores passwords', async ({ page }, info) => {
  await setup(page);
  const writes = [];
  await page.route('**/api/settings/backups', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { lastPreparedAt: writes.length ? '2026-12-26T08:00:00Z' : null } });
    writes.push(route.request().postDataJSON());
    return route.fulfill({ contentType: 'application/octet-stream', headers: { 'Content-Disposition': 'attachment; filename="hospital-rx-fixture.hrxbackup"' }, body: Buffer.from('HRXBACKUP1\nfictional-encrypted-test-fixture') });
  });
  await page.goto('/settings');
  await expect(page.getByText('No backup prepared yet', { exact: true })).toBeVisible();
  await fill(page);
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download encrypted backup', exact: true }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('hospital-rx-fixture.hrxbackup');
  const filename = info.outputPath('fictional.hrxbackup');
  await download.saveAs(filename);
  expect((await readFile(filename)).toString()).toBe('HRXBACKUP1\nfictional-encrypted-test-fixture');
  expect(writes).toEqual([{ password, backupPassword, reason: 'Fictional recovery exercise' }]);
  await expect(page.getByText('Backup prepared. Check your downloads and keep the password separately.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('New backup password', { exact: true })).toHaveValue('');
  const stored = await page.evaluate(() => JSON.stringify(localStorage));
  expect(stored).not.toContain(password); expect(stored).not.toContain(backupPassword);
});

test('short, mismatched and reused passwords stay in the form without an API write', async ({ page }) => {
  await setup(page); let writes = 0;
  await page.route('**/api/settings/backups', route => { if (route.request().method() === 'POST') writes++; return route.fulfill({ json: { lastPreparedAt: null } }); });
  await page.goto('/settings'); await fill(page);
  await page.getByLabel('New backup password', { exact: true }).fill('short');
  await page.getByRole('button', { name: 'Download encrypted backup', exact: true }).click();
  await expect(page.getByText('Use a backup password of 16 to 128 characters.', { exact: true })).toBeVisible();
  await page.getByLabel('New backup password', { exact: true }).fill(backupPassword);
  await page.getByLabel('Confirm backup password', { exact: true }).fill('Different fictional password');
  await page.getByRole('button', { name: 'Download encrypted backup', exact: true }).click();
  await expect(page.getByText('Backup passwords do not match.', { exact: true })).toBeVisible();
  await page.getByLabel('New backup password', { exact: true }).fill(password);
  await page.getByLabel('Confirm backup password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Download encrypted backup', exact: true }).click();
  await expect(page.getByText('Use a backup password different from your account password.', { exact: true })).toBeVisible();
  expect(writes).toBe(0);
});

test('wrong approval password shows the binary API error without logout or an automatic retry', async ({ page }) => {
  await setup(page); let writes = 0;
  await page.route('**/api/settings/backups', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { lastPreparedAt: null } });
    writes++; return route.fulfill({ status: 403, json: { message: 'Your current password is incorrect.' } });
  });
  await page.goto('/settings'); await fill(page);
  await page.getByRole('button', { name: 'Download encrypted backup', exact: true }).click();
  await expect(page.getByText('Your current password is incorrect.', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/settings$/);
  expect(writes).toBe(1);
});

test('other roles never see or request the full hospital backup', async ({ page }) => {
  let backupCalls = 0;
  for (const role of ['receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist', 'patient']) {
    await setup(page, role);
    await page.route('**/api/settings/backups', route => { backupCalls++; return route.fulfill({ status: 403, json: {} }); });
    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: 'Hospital settings', exact: true })).toBeVisible();
    await expect(page.locator('#settings-backups')).toHaveCount(0);
  }
  expect(backupCalls).toBe(0);
});

for (const [language, width, height] of [['en', 2560, 1440], ['ps', 390, 844], ['fa', 320, 640]]) {
  test(`backup section is translated, LTR and fits ${language} at ${width}px`, async ({ page }, info) => {
    const t = key => translations[language]?.[key] || key;
    await page.setViewportSize({ width, height }); await setup(page, 'hospital_admin', language);
    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: t('Database backup'), exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: t('Weekly Google Drive backup'), exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: t('Download Google Drive setup'), exact: true })).toBeDisabled();
    await page.locator('#settings-backups').scrollIntoViewIfNeeded();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    const bounds = await page.locator('#settings-backups').boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0); expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
    await page.getByText(t('How to restore a backup'), { exact: true }).click();
    await expect(page.getByText(t('Old login sessions are excluded. Users must sign in again after recovery.'), { exact: true })).toBeVisible();
    await page.getByRole('heading', { name: t('Weekly Google Drive backup'), exact: true }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath('backup-' + language + '.png') });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
}

test('weekly private setup requires a password, clears it and stays pending Google authorization', async ({ page }, info) => {
  await setup(page); const writes = [];
  await page.route('**/api/settings/backups', route => route.fulfill({ json: { automaticConfigured: true, automatic: false } }));
  await page.route('**/api/settings/backups/drive-setup', route => {
    writes.push(route.request().postDataJSON());
    return route.fulfill({ contentType: 'text/plain; charset=utf-8', body: '// Fictional private setup fixture' });
  });
  await page.goto('/settings');
  await expect(page.getByText('Ready to connect Google Drive', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Download Google Drive setup', exact: true }).click();
  await expect(page.getByText('Enter your current password.', { exact: true })).toBeVisible(); expect(writes).toHaveLength(0);
  await page.getByLabel('Confirm administrator password', { exact: true }).fill(password);
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download Google Drive setup', exact: true }).click();
  const download = await downloading; expect(download.suggestedFilename()).toBe('hospital-rx-weekly-backup.gs');
  await download.saveAs(info.outputPath('fictional-setup.gs'));
  expect(writes).toEqual([{ password }]);
  await expect(page.getByLabel('Confirm administrator password', { exact: true })).toHaveValue('');
  await expect(page.getByText('Private setup downloaded. Complete Google authorization, then refresh this status.', { exact: true })).toBeVisible();
  await expect(page.getByText('Ready to connect Google Drive', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(password);
});

test('weekly status shows a stored receipt and warns when a scheduled backup is overdue', async ({ page }) => {
  await setup(page);
  await page.route('**/api/settings/backups', route => route.fulfill({ json: { automaticConfigured: true, automatic: true,
    lastAutomaticStoredAt: '2025-01-01T08:00:00Z', nextAutomaticAt: '2025-01-04T21:30:00Z', driveFileId: 'fictional-file-id' } }));
  await page.goto('/settings');
  await expect(page.getByText('Google Drive schedule connected', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open saved backup', exact: true })).toHaveAttribute('href', 'https://drive.google.com/file/d/fictional-file-id/view');
  await expect(page.getByText('Check Google Apps Script executions. The latest automatic backup needs attention.', { exact: true })).toBeVisible();
  await expect(page.getByText('No automatic backup saved yet', { exact: true })).toHaveCount(0);
});

test('wrong weekly setup password stays on settings without a repeated write', async ({ page }) => {
  await setup(page); let writes = 0;
  await page.route('**/api/settings/backups', route => route.fulfill({ json: { automaticConfigured: true, automatic: false } }));
  await page.route('**/api/settings/backups/drive-setup', route => { writes++; return route.fulfill({ status: 403, json: { message: 'Your current password is incorrect.' } }); });
  await page.goto('/settings'); await page.getByLabel('Confirm administrator password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Download Google Drive setup', exact: true }).click();
  await expect(page.getByText('Your current password is incorrect.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Confirm administrator password', { exact: true })).toHaveValue('');
  await expect(page).toHaveURL(/\/settings$/); expect(writes).toBe(1);
});
