import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';
const id = '507f1f77bcf86cd799439011';
const otherId = '507f1f77bcf86cd799439012';
const password = 'ExamplePassphrase123!';
const newPassword = 'AnotherPassphrase456!';
const original = { id, name: 'Fictional', lastName: 'Member', email: 'member@example.test', phone: '+93700000000', address: 'Fictional street', avatar: '', profileVersion: 0, role: 'patient', isActive: true, createdAt: '2026-12-01T06:00:00Z' };
async function setup(page, role = 'patient') {
  await page.route('**/api/chatbot/status', route => route.fulfill({ json: { enabled: false } }));
  await page.addInitScript(() => localStorage.setItem('hospital-rx-token', 'fictional-profile-token'));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { ...original, role } } }));
  await page.route('**/api/auth/me/profile', route => route.fulfill({ json: { user: { ...original, role } } }));
  await page.route('**/api/settings/hospital', route => route.fulfill({ json: { settings: {} } }));
}
test('own profile saves photo and fields, refreshes header and keeps secrets out of storage', async ({ page }) => {
  await setup(page);
  let saved;
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: saved || original } }));
  await page.route('**/api/auth/me/profile', route => {
    if (route.request().method() !== 'PATCH') return route.fulfill({ json: { user: saved || original } });
    const body = route.request().postDataJSON();
    expect(body.password).toBe(password); expect(body.version).toBe(0); expect(body.role).toBeUndefined();
    expect(body.avatar).toMatch(/^data:image\/jpeg;base64,/);
    expect(body.phone).toBe(original.phone); expect(body.address).toBe(original.address);
    saved = { ...original, name: body.name, lastName: body.lastName, phone: body.phone, address: body.address, avatar: body.avatar, profileVersion: 1 };
    return route.fulfill({ json: { user: saved, signinRequired: false } });
  });
  await page.goto('/account');
  await expect(page.getByLabel('Phone number', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Address', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('New password', { exact: true })).toHaveCount(0);
  await page.getByLabel('Name', { exact: true }).fill('Ahmad');
  await page.getByLabel('Last name', { exact: true }).fill('Zaland');
  const image = await page.evaluate(() => { const canvas = document.createElement('canvas'); canvas.width = 24; canvas.height = 24; const context = canvas.getContext('2d'); context.fillStyle = '#4f46e5'; context.fillRect(0, 0, 24, 24); return canvas.toDataURL('image/png').split(',')[1]; });
  await page.getByLabel('Profile image', { exact: true }).setInputFiles({ name: 'fictional.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') });
  await expect(page.getByRole('button', { name: 'Remove image', exact: true })).toBeVisible();
  await expect(page.getByText('Image change is not saved. Enter your current password and click Save profile to keep it after refresh.', { exact: true })).toBeVisible();
  const form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Save profile', exact: true }) });
  await form.getByLabel('Your current password').fill(password);
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Profile saved successfully.', { exact: true })).toBeVisible();
  await expect(page.locator('header')).toContainText('Ahmad Zaland');
  await expect(page.locator('header img')).toHaveAttribute('src', saved.avatar);
  await expect(page.locator('.sidebar-profile .sidebar-label')).toContainText('Ahmad Zaland');
  await expect(page.locator('.sidebar-profile')).not.toContainText(original.email);
  await expect(page.locator('.sidebar-profile [role="status"]')).toHaveText('Online');
  await expect(page.locator('#app-sidebar .sidebar-caption')).toHaveCount(0);
  expect(await page.locator('.sidebar-profile .user-avatar').evaluate(element => parseFloat(getComputedStyle(element).borderRadius) >= element.getBoundingClientRect().width / 2)).toBe(true);
  await expect(page.locator('.sidebar-profile img')).toHaveAttribute('src', saved.avatar);
  await expect(page.getByText('Image change is not saved. Enter your current password and click Save profile to keep it after refresh.', { exact: true })).toHaveCount(0);
  expect(await page.locator('.sidebar-profile').evaluate(element => element.compareDocumentPosition(document.querySelector('nav a[href="/"]')) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy();
  const storage = await page.evaluate(() => JSON.stringify(localStorage));
  expect(storage).not.toContain(password); expect(storage).not.toContain('data:image');
  await page.reload(); await expect(page.getByLabel('Last name', { exact: true })).toHaveValue('Zaland');
  await expect(page.locator('.sidebar-profile img')).toHaveAttribute('src', saved.avatar);
  await expect(page.locator('header img')).toHaveAttribute('src', saved.avatar);
});
test('password mismatch prevents submit, valid change clears session and returns to login', async ({ page }) => {
  await setup(page); let sent;
  await page.route('**/api/auth/me/password/otp', route => {
    expect(route.request().postDataJSON()).toEqual({ password, version: 0, language: 'en' });
    return route.fulfill({ json: { challenge: 'a'.repeat(64), expiresIn: 300, resendAfter: 60 } });
  });
  await page.route('**/api/auth/me/password', route => { sent = route.request().postDataJSON(); return route.fulfill({ json: { user: { ...original, profileVersion: 1 }, signinRequired: true } }); });
  await page.goto('/account');
  await page.getByRole('button', { name: 'Change password', exact: true }).click();
  const form = page.locator('#own-password-form form');
  await form.getByLabel('Your current password').fill(password);
  await expect(form.getByLabel('New password', { exact: true })).toHaveCount(0);
  await form.getByRole('button', { name: 'Send verification code', exact: true }).click();
  await expect(form.getByText('Code sent to administrator', { exact: true })).toBeVisible();
  await form.getByLabel('Administrator verification code').fill('123456');
  await form.getByLabel('New password', { exact: true }).fill(newPassword);
  await form.getByLabel('Confirm new password', { exact: true }).fill('different');
  await form.getByRole('button', { name: 'Verify and change password', exact: true }).click();
  await expect(page.getByText('Passwords do not match.', { exact: true })).toBeVisible(); expect(sent).toBeUndefined();
  await form.getByLabel('Confirm new password', { exact: true }).fill(newPassword);
  await form.getByRole('button', { name: 'Verify and change password', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('Account updated. Sign in again with your current email and password.')).toBeVisible();
  expect(sent).toEqual({ password, newPassword, version: 0, challenge: 'a'.repeat(64), otp: '123456' });
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBeNull();
});
test('wrong password and stale profile fail visibly without logging out or retrying automatically', async ({ page }) => {
  await setup(page); let status = 403, writes = 0;
  await page.route('**/api/auth/me/profile', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { user: original } });
    writes++; return route.fulfill({ status, json: { message: status === 403 ? 'Your current password is incorrect.' : 'Profile changed. Reload before trying again.' } });
  });
  await page.goto('/account');
  const form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Save profile', exact: true }) });
  await form.getByLabel('Your current password').fill('wrong'); await form.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('alert')).toHaveText('Your current password is incorrect.');
  await expect(form.getByLabel('Your current password')).toHaveValue('');
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe('fictional-profile-token');
  status = 409; await form.getByLabel('Your current password').fill(password); await form.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('alert')).toHaveText('Profile changed. Reload before trying again.'); expect(writes).toBe(2);
});
test('admin edits another user, resets their password and deletes with confirmation', async ({ page }) => {
  await setup(page, 'hospital_admin');
  let account = { ...original, id: otherId }, deletion;
  await page.route('**/api/auth/users/' + otherId + '/profile', route => {
    if (route.request().method() === 'PATCH') { const body = route.request().postDataJSON(); expect(body.reason).toBe('Fictional correction'); account = { ...account, name: body.name, profileVersion: 1 }; }
    return route.fulfill({ json: { user: account } });
  });
  await page.route('**/api/auth/users/' + otherId + '/password', route => { const body = route.request().postDataJSON(); expect(body.version).toBe(1); expect(body.password).toBe(password); account = { ...account, profileVersion: 2 }; return route.fulfill({ json: { user: account, signinRequired: true } }); });
  await page.route('**/api/auth/users/' + otherId, route => { expect(route.request().method()).toBe('DELETE'); deletion = route.request().postDataJSON(); return route.fulfill({ json: {} }); });
  await page.route('**/api/auth/users?*', route => route.fulfill({ json: { users: [], pagination: { page: 1, total: 0, totalPages: 0 } } }));
  await page.goto('/users/' + otherId);
  let form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Save profile', exact: true }) });
  await form.getByLabel('Name', { exact: true }).fill('Updated'); await form.getByLabel('Reason', { exact: true }).fill('Fictional correction'); await form.getByLabel('Your current password').fill(password);
  await form.getByRole('button', { name: 'Save profile' }).click(); await expect(page.getByText('Profile saved successfully.', { exact: true })).toBeVisible();
  form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Reset user password', exact: true }) });
  await form.getByLabel('Your current password').fill(password); await form.getByLabel('New password', { exact: true }).fill(newPassword); await form.getByLabel('Confirm new password', { exact: true }).fill(newPassword); await form.getByLabel('Reason', { exact: true }).fill('Fictional verified reset'); await form.getByRole('button', { name: 'Reset user password' }).click();
  await expect(page.getByText('Password updated. Previous sessions are invalid.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe('fictional-profile-token');
  form = page.locator('#delete-user'); await form.getByLabel('Reason', { exact: true }).fill('Fictional duplicate'); await form.getByLabel('Your current password').fill(password);
  await form.getByRole('button', { name: 'Delete user' }).click(); expect(deletion).toBeUndefined();
  await form.getByLabel('Confirm account deletion.').check(); await form.getByRole('button', { name: 'Delete user' }).click();
  await expect(page).toHaveURL(/\/users$/); expect(deletion).toEqual({ password, reason: 'Fictional duplicate', version: 2 });
  await expect(page.getByText('Account deleted. Historical records are preserved.', { exact: true })).toBeVisible();
});
test('profile remains LTR and usable on mobile in three languages and themes', async ({ page }, info) => {
  await setup(page); await page.goto('/account'); await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(original.name);
  await page.getByRole('button', { name: 'Switch to dark mode' }).click(); await page.screenshot({ path: info.outputPath('profile-desktop-dark.png'), fullPage: true, animations: 'disabled' });
  await page.setViewportSize({ width: 320, height: 900 });
  for (const language of ['ps', 'fa', 'en']) {
    await page.locator('#ui-language').selectOption(language);
    await expect(page.getByRole('heading', { name: translations[language]?.['User profile'] || 'User profile', exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.screenshot({ path: info.outputPath('profile-mobile.png'), fullPage: true, animations: 'disabled' });
});

test('OTP request blocks duplicate sends and unavailable email remains an explicit error', async ({ page }) => {
  await setup(page);
  let sends = 0, release;
  await page.route('**/api/auth/me/password/otp', async route => {
    sends++;
    await new Promise(resolve => { release = resolve; });
    await route.fulfill({ status: 503, json: { message: 'Email recovery is not configured. Contact the hospital administrator.' } });
  });
  await page.goto('/account');
  await page.getByRole('button', { name: 'Change password', exact: true }).click();
  const form = page.locator('#own-password-form form');
  await form.getByLabel('Your current password').fill(password);
  await form.getByRole('button', { name: 'Send verification code', exact: true }).click();
  await expect(form.getByRole('button', { name: 'Please wait…', exact: true })).toBeDisabled();
  expect(sends).toBe(1); release();
  await expect(form.getByRole('alert')).toHaveText('Email recovery is not configured. Contact the hospital administrator.');
  await expect(form.getByLabel('Your current password')).toHaveValue('');
  await expect(form.getByLabel('Administrator verification code')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe('fictional-profile-token');
});

test('wrong OTP clears sensitive fields, preserves login and allows a deliberate resend after cooldown', async ({ page }) => {
  await setup(page); let writes = 0;
  await page.route('**/api/auth/me/password/otp', route => route.fulfill({ json: { challenge: 'a'.repeat(64), expiresIn: 300, resendAfter: 1 } }));
  await page.route('**/api/auth/me/password', route => { writes++; return route.fulfill({ status: 403, json: { message: 'Verification code is incorrect, expired or exhausted. Request a new code.' } }); });
  await page.goto('/account'); await page.getByRole('button', { name: 'Change password', exact: true }).click();
  const form = page.locator('#own-password-form form');
  await form.getByLabel('Your current password').fill(password);
  await form.getByRole('button', { name: 'Send verification code', exact: true }).click();
  await form.getByLabel('Administrator verification code').fill('123456');
  await form.getByLabel('New password', { exact: true }).fill(newPassword);
  await form.getByLabel('Confirm new password', { exact: true }).fill(newPassword);
  const storage = await page.evaluate(() => JSON.stringify({ local: localStorage, session: sessionStorage }));
  for (const secret of [password, newPassword, '123456', 'a'.repeat(64)]) expect(storage).not.toContain(secret);
  expect(page.url()).not.toContain('123456');
  await form.getByRole('button', { name: 'Verify and change password' }).click();
  await expect(form.getByRole('alert')).toHaveText('Verification code is incorrect, expired or exhausted. Request a new code.');
  await expect(form.getByLabel('Administrator verification code')).toHaveValue('');
  await expect(form.getByLabel('New password', { exact: true })).toHaveValue('');
  expect(writes).toBe(1);
  expect(await page.evaluate(() => localStorage.getItem('hospital-rx-token'))).toBe('fictional-profile-token');
  await form.getByRole('button', { name: 'Request another code', exact: true }).click();
  await expect(form.getByLabel('Administrator verification code')).toHaveCount(0);
  await expect(form.getByRole('button', { name: 'Send verification code', exact: true })).toBeEnabled();
});

for (const language of ['en', 'ps', 'fa']) {
  test('OTP form is translated and fits a narrow phone in ' + language, async ({ page }, info) => {
    await setup(page);
    await page.setViewportSize({ width: 320, height: 850 });
    await page.addInitScript(lang => localStorage.setItem('hospital-rx-preferences', JSON.stringify({ language: lang, theme: 'dark' })), language);
    await page.route('**/api/auth/me/password/otp', route => {
      expect(route.request().postDataJSON().language).toBe(language);
      return route.fulfill({ json: { challenge: 'a'.repeat(64), expiresIn: 300, resendAfter: 60 } });
    });
    const t = text => translations[language]?.[text] || text;
    await page.goto('/account');
    await page.getByRole('button', { name: t('Change password'), exact: true }).click();
    const form = page.locator('#own-password-form form');
    await form.getByLabel(t('Your current password')).fill(password);
    await form.getByRole('button', { name: t('Send verification code'), exact: true }).click();
    await expect(form.getByLabel(t('Administrator verification code'))).toBeVisible();
    await expect(form.getByRole('button', { name: t('Verify and change password'), exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath('password-otp-' + language + '.png'), fullPage: true, animations: 'disabled' });
    await form.getByRole('button', { name: t('Verify and change password'), exact: true }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath('password-otp-' + language + '-actions.png'), animations: 'disabled' });
  });
}
