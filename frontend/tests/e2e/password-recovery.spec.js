import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

const password = 'FictionalNewPassword123!';
const email = 'owner@example.test';
const otp = '123456';
const accepted = 'If an active account matches this email, a verification code will be sent to the hospital administrator. Contact the administrator to receive your code.';
const invalid = 'Verification code is incorrect, expired or exhausted. Request a new code.';
async function setup(page, language = 'en') {
  await page.addInitScript(({ language }) => localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language, theme: language === 'en' ? 'light' : 'dark' })), { language });
  await page.route(/^https?:\/\/[^/]+\/api\//, route => route.fulfill({ status: 500, json: {} }));
  await page.route('**/api/auth/recovery-status', route => route.fulfill({ json: { enabled: true } }));
  await page.route('**/api/auth/forgot-password', route => route.fulfill({ status: 202, json: { message: accepted } }));
}
async function fillReset(page, language = 'en') {
  const t = key => translations[language]?.[key] || key;
  await page.getByLabel(t('Administrator verification code'), { exact: true }).fill(otp);
  await page.getByLabel(t('New password'), { exact: true }).fill(password);
  await page.getByLabel(t('Confirm new password'), { exact: true }).fill(password);
}
async function requestCode(page, language = 'en') {
  const t = key => translations[language]?.[key] || key;
  await page.goto('/forgot-password');
  await page.getByLabel(t('Email address'), { exact: true }).fill(email);
  await page.getByRole('button', { name: t('Send verification code'), exact: true }).click();
  await expect(page.getByLabel(t('Administrator verification code'))).toBeVisible();
}

test('login opens Forgot password and validates the email before requesting an OTP', async ({ page }) => {
  await setup(page); let posts = 0;
  await page.route('**/api/auth/forgot-password', route => { posts++; return route.fulfill({ status: 202, json: {} }); });
  await page.goto('/login'); await page.getByRole('link', { name: 'Forgot password?', exact: true }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await page.getByRole('button', { name: 'Send verification code', exact: true }).click();
  await expect(page.getByText('Enter a valid email address.', { exact: true })).toBeVisible();
  expect(posts).toBe(0);
  await page.getByRole('link', { name: 'Back to sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('missing email service never pretends that an OTP was delivered', async ({ page }) => {
  await setup(page); let posts = 0;
  await page.route('**/api/auth/recovery-status', route => route.fulfill({ json: { enabled: false } }));
  await page.route('**/api/auth/forgot-password', route => { posts++; return route.fulfill({ status: 503, json: {} }); });
  await page.goto('/forgot-password');
  await expect(page.getByText('Email recovery is not configured. Contact the hospital administrator.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send verification code', exact: true })).toHaveCount(0);
  expect(posts).toBe(0);
});

test('email request transitions to OTP and new password without requesting the old password', async ({ page }) => {
  await setup(page); const bodies = [];
  await page.route('**/api/auth/forgot-password', route => { bodies.push(route.request().postDataJSON()); return route.fulfill({ status: 202, json: { message: accepted } }); });
  await requestCode(page);
  await expect(page.getByText(accepted, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Request another code in/ })).toBeDisabled();
  await expect(page.getByLabel('Your current password')).toHaveCount(0);
  await expect(page.getByLabel('Email address', { exact: true })).toHaveValue(email);
  expect(bodies).toEqual([{ email, language: 'en' }]);
  expect(await page.evaluate(() => JSON.stringify({ local: localStorage, session: sessionStorage }))).not.toContain(email);
});

test('correct email OTP changes password with a single POST and requires a fresh login', async ({ page }) => {
  await setup(page); const bodies = [];
  await page.route('**/api/auth/reset-password', route => { bodies.push(route.request().postDataJSON()); return route.fulfill({ json: { message: 'Password reset successful. Sign in with your new password.' } }); });
  await requestCode(page); await fillReset(page);
  const storage = await page.evaluate(() => JSON.stringify({ local: localStorage, session: sessionStorage }));
  for (const secret of [email, otp, password]) expect(storage).not.toContain(secret);
  expect(page.url()).not.toContain(otp); expect(page.url()).not.toContain(email);
  await page.getByRole('button', { name: 'Verify and change password', exact: true }).click();
  await expect(page.getByText('Password reset successful. Sign in with your new password.', { exact: true })).toBeVisible();
  expect(bodies).toEqual([{ email, otp, newPassword: password }]);
  await expect(page.getByLabel('Administrator verification code')).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('old links cannot bypass OTP and invalid codes or passwords never submit', async ({ page }) => {
  await setup(page); let posts = 0;
  await page.route('**/api/auth/reset-password', route => { posts++; return route.fulfill({ json: {} }); });
  await page.goto('/reset-password#token=' + 'a'.repeat(64));
  await expect(page).toHaveURL(/\/reset-password$/);
  await page.getByRole('button', { name: 'Verify and change password' }).click();
  await expect(page.getByText('Enter the six-digit code provided by the hospital administrator.', { exact: true })).toBeVisible();
  await page.getByLabel('Email address', { exact: true }).fill(email); await fillReset(page);
  await page.getByLabel('New password', { exact: true }).fill('short');
  await page.getByRole('button', { name: 'Verify and change password' }).click();
  await expect(page.getByText('Use at least 12 characters for your new password.', { exact: true })).toBeVisible();
  await page.getByLabel('New password', { exact: true }).fill('ع'.repeat(37));
  await page.getByRole('button', { name: 'Verify and change password' }).click();
  await expect(page.getByText('Password must be at most 72 UTF-8 bytes.', { exact: true })).toBeVisible();
  await page.getByLabel('New password', { exact: true }).fill(password);
  await page.getByLabel('Confirm new password', { exact: true }).fill('DifferentPassword123!');
  await page.getByRole('button', { name: 'Verify and change password' }).click();
  await expect(page.getByText('Passwords do not match.', { exact: true })).toBeVisible();
  expect(posts).toBe(0);
});

for (const [status, message] of [[400, invalid], [503, 'Password reset could not be confirmed. Try signing in before requesting another code.']]) {
  test('reset error ' + status + ' clears secrets and does not automatically repeat a password change', async ({ page }) => {
    await setup(page); let posts = 0;
    await page.route('**/api/auth/reset-password', route => { posts++; return route.fulfill({ status, json: { message } }); });
    await requestCode(page); await fillReset(page);
    await page.getByRole('button', { name: 'Verify and change password' }).click();
    await expect(page.getByRole('alert')).toHaveText(message);
    await expect(page.getByLabel('Administrator verification code')).toHaveValue('');
    await expect(page.getByLabel('New password', { exact: true })).toHaveValue('');
    expect(posts).toBe(1);
  });
}

test('pending email request prevents duplicate sends and refresh keeps no recovery secrets', async ({ page }) => {
  await setup(page); let sends = 0, release;
  await page.route('**/api/auth/forgot-password', async route => { sends++; await new Promise(resolve => { release = resolve; }); return route.fulfill({ status: 202, json: {} }); });
  await page.goto('/forgot-password'); await page.getByLabel('Email address', { exact: true }).fill(email);
  await page.getByRole('button', { name: 'Send verification code', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sending request…' })).toBeDisabled(); expect(sends).toBe(1); release();
  await fillReset(page); await page.reload();
  await expect(page.getByLabel('Administrator verification code')).toHaveCount(0);
  await expect(page.getByLabel('Email address', { exact: true })).toHaveValue('');
});

for (const [language, width] of [['en', 390], ['ps', 320], ['fa', 393]]) {
  test(language + ' OTP recovery fits a phone and keeps LTR layout', async ({ page }, info) => {
    const t = key => translations[language]?.[key] || key;
    await page.setViewportSize({ width, height: 844 }); await setup(page, language);
    await page.goto('/forgot-password');
    await expect(page.getByRole('heading', { name: t('Forgot password?'), exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: t('Send verification code'), exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath('forgot-' + language + '.png'), fullPage: true });
    await page.getByLabel(t('Email address'), { exact: true }).fill(email);
    await page.getByRole('button', { name: t('Send verification code'), exact: true }).click();
    await fillReset(page, language);
    await expect(page.getByRole('button', { name: t('Verify and change password'), exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    await page.screenshot({ path: info.outputPath('reset-' + language + '.png'), fullPage: true });
  });
}
