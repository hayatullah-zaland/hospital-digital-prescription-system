import { test, expect } from './browserTest.js';
import { translations } from './translations.js';

const token = 'a'.repeat(64);
const password = 'FictionalNewPassword123!';
const accepted = 'If an active account matches this email, a reset link will be sent. Check your inbox and spam folder.';
async function setup(page, language = 'en') {
  await page.addInitScript(({ language }) => localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: language === 'en' ? 'light' : 'dark' })), { language });
  await page.route('**/api/**', route => route.fulfill({ status: 500, json: {} }));
  await page.route('**/api/auth/recovery-status', route => route.fulfill({ json: { enabled: true } }));
}
async function fillReset(page, language = 'en') {
  const t = key => translations[language]?.[key] || key;
  await page.getByLabel(t('New password'), { exact: true }).fill(password);
  await page.getByLabel(t('Confirm new password'), { exact: true }).fill(password);
}

test('login links to recovery, which validates email before any recovery POST', async ({ page }) => {
  await setup(page); let posts = 0;
  await page.route('**/api/auth/forgot-password', route => { posts++; return route.fulfill({ status: 202, json: {} }); });
  await page.goto('/login'); await page.getByRole('link', { name: 'Forgot password?', exact: true }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await page.getByRole('button', { name: 'Send reset link', exact: true }).click();
  await expect(page.getByText('Enter a valid email address.', { exact: true })).toBeVisible();
  expect(posts).toBe(0);
  await page.getByRole('link', { name: 'Back to sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('unconfigured service is honest and never offers a successful email request', async ({ page }) => {
  await setup(page); let posts = 0;
  await page.route('**/api/auth/recovery-status', route => route.fulfill({ json: { enabled: false } }));
  await page.route('**/api/auth/forgot-password', route => { posts++; return route.fulfill({ status: 503, json: {} }); });
  await page.goto('/forgot-password');
  await expect(page.getByText('Email recovery is not configured. Contact the hospital administrator.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send reset link', exact: true })).toHaveCount(0);
  expect(posts).toBe(0);
});

test('accepted request has generic feedback, a resend cooldown and no stored email or token', async ({ page }) => {
  await setup(page); const bodies = [];
  await page.route('**/api/auth/forgot-password', route => { bodies.push(route.request().postDataJSON()); return route.fulfill({ status: 202, json: { message: accepted } }); });
  await page.goto('/forgot-password'); await page.getByLabel('Email address', { exact: true }).fill('owner@example.test');
  await page.getByRole('button', { name: 'Send reset link', exact: true }).click();
  await expect(page.getByText(accepted, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Request another link in/ })).toBeDisabled();
  expect(bodies).toEqual([{ email: 'owner@example.test', language: 'en' }]);
  const storage = await page.evaluate(() => JSON.stringify(localStorage));
  expect(storage).not.toContain('owner@example.test');
});

test('reset link stays out of the address bar, request query and local storage; success requires a fresh sign-in', async ({ page }) => {
  await setup(page); const bodies = [];
  await page.route('**/api/auth/reset-password', route => {
    expect(route.request().url()).not.toContain(token);
    bodies.push(route.request().postDataJSON()); return route.fulfill({ json: { message: 'Password reset successful. Sign in with your new password.' } });
  });
  await page.goto('/reset-password#token=' + token);
  await expect(page).toHaveURL(/\/reset-password$/);
  await fillReset(page);
  await page.getByRole('button', { name: 'Reset password', exact: true }).click();
  await expect(page.getByText('Password reset successful. Sign in with your new password.', { exact: true })).toBeVisible();
  expect(bodies).toEqual([{ token, newPassword: password }]);
  const storage = await page.evaluate(() => JSON.stringify(localStorage));
  expect(storage).not.toContain(token); expect(storage).not.toContain(password);
  await page.getByRole('link', { name: 'Back to sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('missing links, short passwords, UTF-8 byte overflow and mismatches never submit', async ({ page }) => {
  await setup(page); let posts = 0;
  await page.route('**/api/auth/reset-password', route => { posts++; return route.fulfill({ json: {} }); });
  await page.goto('/reset-password');
  await expect(page.getByRole('alert')).toHaveText('This reset link is invalid or expired. Request a new link.');
  await expect(page.getByRole('button', { name: 'Reset password', exact: true })).toHaveCount(0);
  await page.goto('/reset-password#token=' + token); await fillReset(page);
  await page.getByLabel('New password', { exact: true }).fill('short');
  await page.getByRole('button', { name: 'Reset password', exact: true }).click();
  await expect(page.getByText('Use at least 12 characters for your new password.', { exact: true })).toBeVisible();
  await page.getByLabel('New password', { exact: true }).fill('ع'.repeat(37));
  await page.getByRole('button', { name: 'Reset password', exact: true }).click();
  await expect(page.getByText('Password must be at most 72 UTF-8 bytes.', { exact: true })).toBeVisible();
  await page.getByLabel('New password', { exact: true }).fill(password);
  await page.getByLabel('Confirm new password', { exact: true }).fill('DifferentPassword123!');
  await page.getByRole('button', { name: 'Reset password', exact: true }).click();
  await expect(page.getByText('Passwords do not match.', { exact: true })).toBeVisible();
  expect(posts).toBe(0);
});

for (const [status, message] of [[400, 'This reset link is invalid or expired. Request a new link.'], [503, 'Password reset could not be confirmed. Try signing in before requesting another link.']]) {
  test(`reset failure ${status} gives recovery guidance without an automatic retry`, async ({ page }) => {
    await setup(page); let posts = 0;
    await page.route('**/api/auth/reset-password', route => { posts++; return route.fulfill({ status, json: { message } }); });
    await page.goto('/reset-password#token=' + token); await fillReset(page);
    await page.getByRole('button', { name: 'Reset password', exact: true }).click();
    await expect(page.getByRole('alert')).toHaveText(message);
    expect(posts).toBe(1);
    await expect(page.getByRole('link', { name: 'Request a new link', exact: true })).toBeVisible();
  });
}

for (const [language, width] of [['en', 390], ['ps', 320], ['fa', 393]]) {
  test(`${language} recovery pages fit a ${width}px phone and keep the interface LTR`, async ({ page }, info) => {
    const t = key => translations[language]?.[key] || key;
    await page.setViewportSize({ width, height: 844 }); await setup(page, language);
    await page.goto('/forgot-password');
    await expect(page.getByRole('heading', { name: t('Forgot password?'), exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: t('Send reset link'), exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath('forgot-' + language + '.png'), fullPage: true });
    await page.goto('/reset-password#token=' + token); await fillReset(page, language);
    await expect(page.getByRole('button', { name: t('Reset password'), exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    await page.screenshot({ path: info.outputPath('reset-' + language + '.png'), fullPage: true });
  });
}
