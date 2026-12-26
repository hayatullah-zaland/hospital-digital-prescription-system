import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';
import { projectHelpSteps } from '../../src/utils/projectHelp.js';

async function newConversation(page) {
  await page.getByRole('button', { name: 'Chat options', exact: true }).click();
  await page.getByRole('menuitem', { name: 'New conversation', exact: true }).click();
}

async function login(page, role = 'hospital_admin', aiEnabled = false, provider = 'openai') {
  const user = { id: 'chatbot-test-user', name: 'Fictional Member', email: 'guide@example.test', role };
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { user, token: 'fictional-chat-token' } }));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user } }));
  await page.route('**/api/auth/logout', route => route.fulfill({ json: {} }));
  await page.route('**/api/chatbot/status', route => route.fulfill({ json: { enabled: aiEnabled, provider } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 }, generatedAt: '2026-12-21T06:00:00Z' } } }));
  await page.route('**/api/patients?*', route => route.fulfill({ json: { patients: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } } }));
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByLabel('Account role').selectOption(role);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
}

test('Groq setup points to the correct key page and discloses the active service', async ({ page }) => {
  await login(page, 'hospital_admin', false, 'groq');
  await page.getByRole('button', { name: 'Open system chatbot' }).click();
  await expect(page.getByRole('link', { name: 'Get an API key' })).toHaveAttribute('href', 'https://console.groq.com/keys');
  await page.getByRole('button', { name: 'Close chatbot' }).click();
  await page.route('**/api/chatbot/status', route => route.fulfill({ json: { enabled: true, provider: 'groq' } }));
  await page.route('**/api/chatbot', route => route.fulfill({ status: 503, json: { code: 'provider_auth' } }));
  await page.reload();
  await page.getByRole('button', { name: 'Open system chatbot' }).click();
  await expect(page.getByRole('dialog')).toContainText('Messages are sent to Groq');
  await page.getByLabel('Your question').fill('Explain this project');
  await page.getByRole('button', { name: 'Send question' }).click();
  await expect(page.getByRole('alert')).toContainText('rejected its API key');
  await expect(page.getByRole('alert')).not.toContainText('OpenAI');
});

test('OpenRouter setup links to its own keys and explains who receives a generated question', async ({ page }) => {
  await login(page, 'hospital_admin', false, 'openrouter');
  await page.getByRole('button', { name: 'Open system chatbot' }).click();
  await expect(page.getByRole('link', { name: 'Get an API key' })).toHaveAttribute('href', 'https://openrouter.ai/settings/keys');
  await expect(page.getByRole('dialog')).toContainText('AI is not connected');
  await page.route('**/api/chatbot/status', route => route.fulfill({ json: { enabled: true, provider: 'openrouter' } }));
  await page.route('**/api/chatbot', route => {
    expect(Object.keys(route.request().postDataJSON()).sort()).toEqual(['history', 'language', 'question']);
    return route.fulfill({ json: { reply: 'A generated project explanation from the selected service.' } });
  });
  await page.reload();
  await page.getByRole('button', { name: 'Open system chatbot' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Messages are sent through OpenRouter to a model provider');
  await expect(page.getByRole('link', { name: 'Get an API key' })).toHaveCount(0);
  await page.getByLabel('Your question').fill('Explain this project');
  await page.getByRole('button', { name: 'Send question' }).click();
  await expect(dialog.getByRole('log')).toContainText('A generated project explanation');
});

test('shared free capacity shows a cooldown, prevents repeated AI calls and keeps project help available', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/chatbot', route => {
    calls++;
    if (calls === 1) return route.fulfill({ status: 503, json: { code: 'provider_busy', retryAfterSeconds: 60 } });
    return route.fulfill({ json: { reply: 'Answer after provider recovery.' } });
  });
  await login(page, 'hospital_admin', true, 'openrouter');
  await page.clock.install();
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(new Date(now + 1000));
  await page.getByRole('button', { name: 'Open system chatbot' }).click();
  const dialog = page.getByRole('dialog');
  await page.getByLabel('Your question').fill('How do I send messages?');
  await page.getByRole('button', { name: 'Send question' }).click();
  await expect(dialog.getByRole('log')).toContainText('free AI model is temporarily busy');
  await expect(dialog.getByRole('log')).not.toContainText('credits or request limits');
  await expect(dialog.getByRole('status')).toContainText('Try AI again in 60 seconds');
  const retry = dialog.getByRole('button', { name: 'Try again', exact: true });
  await expect(retry).toBeDisabled();
  await page.getByLabel('Your question').press('Enter');
  expect(calls).toBe(1);
  await dialog.getByText('Browse help topics', { exact: true }).click();
  await dialog.locator('details').getByRole('button', { name: 'Patients', exact: true }).click();
  await expect(dialog.getByRole('log')).toContainText('Reception can save immediately');
  expect(calls).toBe(1);
  await page.clock.fastForward(60000);
  await expect(retry).toBeEnabled();
  await retry.click();
  await expect(dialog.getByRole('log')).toContainText('Answer after provider recovery.');
  expect(calls).toBe(2);
});

test('project agent offers role-specific choices after a greeting and follows sequential steps', async ({ page }, info) => {
  await login(page);
  await page.getByRole('button', { name: 'Open system chatbot' }).click();
  const dialog = page.getByRole('dialog');
  await page.getByLabel('Your question').fill('hi');
  await page.getByLabel('Your question').press('Enter');
  const choice = dialog.getByRole('group', { name: 'What would you like help with?' });
  await expect(choice).toBeVisible();
  await expect(choice.getByRole('button', { name: 'Show guidance' })).toBeDisabled();
  await choice.getByRole('radio', { name: 'Patients', exact: true }).check();
  await page.screenshot({ path: info.outputPath('project-agent-choices.png') });
  await choice.getByRole('button', { name: 'Show guidance' }).click();
  await expect(dialog.getByRole('log')).toContainText('Reception can save immediately');
  await dialog.getByRole('button', { name: 'Show steps', exact: true }).last().click();
  await expect(dialog.getByRole('log')).toContainText('Step 1 of 3');
  await expect(dialog.getByRole('log')).toContainText(projectHelpSteps.patients[0]);
  await page.getByLabel('Your question').fill('next');
  await page.getByLabel('Your question').press('Enter');
  await expect(dialog.getByRole('log')).toContainText('Step 2 of 3');
  await dialog.getByRole('button', { name: 'Next step', exact: true }).last().click();
  await expect(dialog.getByRole('log')).toContainText('Step 3 of 3');
  await expect(dialog.getByRole('log')).toContainText('Reception does not need administrator approval');
  await page.getByRole('button', { name: 'Chat options', exact: true }).click();
  await expect(dialog.getByRole('menuitem', { name: 'New conversation' })).toBeVisible();
  await expect(dialog.getByRole('log')).toContainText('Step 3 of 3');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('menu')).toHaveCount(0);
  await newConversation(page);
  await expect(choice).toHaveCount(0);
});

test('one assistant sends bounded chat to the backend, displays errors and clears pending answers', async ({ page }, info) => {
  let calls = 0;
  await page.route('**/api/chatbot', async route => {
    calls++;
    const body = route.request().postDataJSON();
    expect(body.language).toBe('en');
    expect(body).not.toHaveProperty('apiKey');
    expect(Object.keys(body).sort()).toEqual(['history', 'language', 'question']);
    if (calls === 1) {
      expect(body.question).toBe('Explain the patient journey');
      expect(body.history).toEqual([]);
      await route.fulfill({ json: { reply: 'Hospital Rx connects reception, doctors and pharmacies. <b>Plain text</b>' } });
    } else if (calls === 2) {
      expect(body.history).toHaveLength(2);
      await route.fulfill({ status: 429, json: { code: 'provider_limit' } });
    } else {
      await new Promise(resolve => setTimeout(resolve, 700));
      await route.fulfill({ json: { reply: 'Late answer must not reappear.' } }).catch(() => {});
    }
  });
  await login(page, 'hospital_admin', true);
  await page.getByRole('button', { name: 'Open system chatbot' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('sent to OpenAI');
  await expect(dialog.getByRole('heading', { name: 'Hi! How can I help you today?' })).toBeVisible();
  await expect(dialog.locator('.chat-suggestion')).toHaveCount(3);
  await expect(dialog.locator('.chat-mascot-large .chat-mascot-badge')).toBeVisible();
  await expect(dialog.locator('.chat-agent-status')).toHaveText('AI enabled');
  await page.screenshot({ path: info.outputPath('chatbot-welcome.png'), animations: 'disabled' });
  await dialog.getByRole('button', { name: 'Explain the patient journey', exact: true }).click();
  await expect(dialog.getByRole('log')).toContainText('connects reception, doctors');
  await expect(dialog.getByRole('log')).toContainText('<b>Plain text</b>');
  await expect(dialog.getByRole('log').locator('b')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('chatbot-ai.png') });
  await page.getByLabel('Your question').fill('What happens next?');
  await page.getByRole('button', { name: 'Send question' }).click();
  await expect(dialog.getByRole('alert')).toContainText('credits or request limits');
  await expect(page.getByLabel('Your question')).toHaveValue('What happens next?');
  await page.getByRole('button', { name: 'Send question' }).click();
  await expect(page.getByRole('button', { name: 'Send question' })).toBeDisabled();
  await newConversation(page);
  await expect(page.getByRole('button', { name: 'Send question' })).toBeEnabled();
  await expect(dialog.getByRole('log')).not.toContainText('Hospital Rx connects reception');
  await page.waitForTimeout(900);
  await expect(dialog.getByRole('log')).not.toContainText('Late answer');
});

test('navbar opens a floating right card with keyboard focus and guide navigation', async ({ page }, info) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await login(page);
  const trigger = page.getByRole('button', { name: 'Open system chatbot' });
  await expect(trigger).toContainText('Ask AI');
  const profile = await page.locator('header a[href="/account"]').boundingBox();
  const icon = await trigger.boundingBox();
  expect(icon.x).toBeGreaterThanOrEqual(profile.x + profile.width);
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'System chatbot' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('transform', 'none');
  await expect(page.getByLabel('Your question')).toBeFocused();
  const bounds = await dialog.boundingBox();
  expect(bounds.x + bounds.width).toBe(1342);
  expect(bounds.width).toBe(410);
  expect(bounds.height).toBe(664);
  expect(bounds.y).toBe(88);
  const suggestions = await dialog.locator('.chat-suggestions').boundingBox();
  const composer = await dialog.locator('.chat-composer').boundingBox();
  expect(suggestions.y + suggestions.height).toBeLessThanOrEqual(composer.y);
  const composeArea = await dialog.locator('.chat-compose-area').boundingBox();
  expect(suggestions.y + suggestions.height).toBeLessThanOrEqual(composeArea.y - 4);
  await page.screenshot({ path: info.outputPath('chatbot-reference-desktop.png'), animations: 'disabled' });
  await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => document.querySelector('#system-chatbot').contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.mouse.click(100, 100);
  await expect(dialog).toBeHidden();
  await trigger.click();
  await dialog.getByRole('button', { name: 'Explain the patient journey', exact: true }).click();
  await dialog.getByText('Browse help topics', { exact: true }).click();
  await dialog.getByRole('button', { name: 'Patients', exact: true }).click();
  await expect(dialog.getByRole('log')).toContainText('Reception can save immediately');
  const filledBounds = await dialog.boundingBox();
  expect(filledBounds.height).toBe(bounds.height);
  await page.screenshot({ path: info.outputPath('chatbot-desktop.png') });
  await page.getByRole('button', { name: 'Close chatbot' }).click();
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await trigger.click();
  await expect(dialog).toHaveCSS('background-color', 'rgb(19, 30, 48)');
  await page.screenshot({ path: info.outputPath('chatbot-dark-desktop.png'), animations: 'disabled' });
  await dialog.getByRole('link', { name: 'Open this section' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Patients', exact: true })).toBeVisible();
});

test('one assistant provides local page help and general AI answers with plain-text copying', async ({ page }, info) => {
  let calls = 0;
  const question = 'What is a computer\nnetwork?';
  await page.addInitScript(() => {
    window.chatCopies = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async text => { window.chatCopies.push(text); },
    } });
  });
  await page.route('**/api/chatbot', async route => {
    calls++;
    expect(route.request().postDataJSON().question).toBe(question);
    await route.fulfill({ json: { reply: 'Plain answer\nWith a second line.' } });
  });
  await login(page, 'hospital_admin', true);
  await page.getByRole('link', { name: 'Patients', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Patients', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Open system chatbot' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'AI assistance', exact: true })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'System guide', exact: true })).toHaveCount(0);
  await dialog.getByRole('button', { name: /Help with this page/ }).click();
  await expect(dialog.getByRole('log')).toContainText(projectHelpSteps.patients[0]);
  await dialog.getByRole('button', { name: 'Copy answer', exact: true }).click();
  await expect(dialog.getByRole('button', { name: 'Answer copied' })).toBeVisible();
  expect(await page.evaluate(() => window.chatCopies)).toEqual([projectHelpSteps.patients[0]]);
  await dialog.getByText('Browse help topics', { exact: true }).click();
  await dialog.getByRole('button', { name: 'Messages', exact: true }).click();
  await expect(dialog.getByRole('log')).toContainText('Silent recipient-only toasts');
  expect(calls).toBe(0);
  await page.getByLabel('Your question').fill(question);
  const original = await dialog.boundingBox();
  await dialog.getByRole('button', { name: 'Expand chat' }).click();
  const expanded = await dialog.boundingBox();
  expect(expanded.width).toBe(740);
  expect(expanded.x + expanded.width).toBe(original.x + original.width);
  expect(expanded.height).toBe(original.height);
  await expect(page.getByLabel('Your question')).toHaveValue(question);
  await page.getByLabel('Your question').press('Enter');
  await expect(dialog.getByRole('log')).toContainText('Plain answer');
  expect(await dialog.locator('[data-chat-kind="question"] p[dir="auto"]').last().innerText()).toBe(question);
  await dialog.getByRole('button', { name: 'Copy answer', exact: true }).last().click();
  expect(await page.evaluate(() => window.chatCopies.at(-1))).toBe('Plain answer\nWith a second line.');
  await page.screenshot({ path: info.outputPath('chatbot-expanded.png') });
  await dialog.getByRole('button', { name: 'Restore chat size' }).click();
  expect((await dialog.boundingBox()).width).toBe(original.width);
  expect(calls).toBe(1);
  await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('Denied'); }; });
  await dialog.getByRole('button', { name: 'Answer copied' }).click();
  await expect(dialog.getByRole('status')).toContainText('Unable to copy');
});

test('stop ignores late replies, failure automatically provides project help and AI recovers', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/chatbot', async route => {
    calls++;
    if (calls === 1) {
      await new Promise(resolve => setTimeout(resolve, 800));
      await route.fulfill({ json: { reply: 'Cancelled late answer.' } }).catch(() => {});
    } else if (calls < 4) await route.fulfill({ status: 503, json: { code: 'provider_auth' } });
    else {
      const body = route.request().postDataJSON();
      expect(body.question).toBe('Explain how rain forms');
      expect(body.history.length).toBeLessThanOrEqual(6);
      await route.fulfill({ json: { reply: 'General answer after recovery.' } });
    }
  });
  await login(page, 'hospital_admin', true);
  await page.getByRole('button', { name: 'Open system chatbot' }).click();
  const dialog = page.getByRole('dialog');
  await page.getByLabel('Your question').fill('How do I send messages?');
  await page.getByLabel('Your question').press('Enter');
  await expect.poll(() => calls).toBe(1);
  await expect(dialog.getByRole('button', { name: 'Send question', exact: true })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Stop answer', exact: true }).click();
  await expect(page.getByLabel('Your question')).toHaveValue('How do I send messages?');
  await expect(dialog.getByRole('button', { name: 'Send question' })).toBeEnabled();
  await page.waitForTimeout(900);
  await expect(dialog.getByRole('log')).not.toContainText('Cancelled late answer');
  await page.getByLabel('Your question').press('Enter');
  await expect(dialog.getByRole('alert')).toContainText('rejected its API key');
  await expect(dialog.getByRole('log')).toContainText('New message to see People');
  await expect(dialog.locator('[data-chat-kind="topic"]').getByText('Hospital Rx Agent', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect.poll(() => calls).toBe(3);
  await expect(dialog.getByRole('alert')).toHaveCount(2);
  await expect(dialog.getByRole('button', { name: 'Use system guide', exact: true })).toHaveCount(0);
  await page.getByLabel('Your question').fill('Explain how rain forms');
  await page.getByLabel('Your question').press('Enter');
  await expect(dialog.getByRole('log')).toContainText('General answer after recovery.');
  expect(calls).toBe(4);
});

for (const [language, question, expected] of [
  ['ps', 'د ناروغانو ثبت څنګه وکړم؟', 'ریسپشن ناروغ سمدستي خوندي کولای شي'],
  ['fa', 'چطور بیمار را ثبت کنم؟', 'پذیرش می‌تواند فوراً ذخیره کند'],
]) test(language + ' mobile chat translates guides without changing the right side', async ({ page }, info) => {
  await login(page, 'receptionist');
  await page.setViewportSize({ width: 320, height: 812 });
  await page.locator('#ui-language').selectOption(language);
  const t = key => translations[language][key] || key;
  await page.getByRole('button', { name: t('Open system chatbot') }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('.chat-welcome-eyebrow')).toHaveText(t('A little help, a lot easier'));
  await expect(dialog.locator('.chat-agent-status')).toHaveText(t('Project help available'));
  await page.screenshot({ path: info.outputPath('chatbot-' + language + '-welcome.png'), animations: 'disabled' });
  await expect(dialog.locator('.chat-mode-button')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: t('Expand chat'), exact: true })).toBeHidden();
  await page.getByLabel(t('Your question')).fill(question);
  await page.getByLabel(t('Your question')).press('Enter');
  await expect(dialog.getByRole('log')).toContainText(expected);
  await dialog.getByRole('button', { name: t('Show steps'), exact: true }).click();
  await expect(dialog.getByRole('log')).toContainText(t(projectHelpSteps.patients[0]));
  await page.getByLabel(t('Your question')).fill(language === 'ps' ? 'بل ګام' : 'مرحله بعد');
  await page.getByLabel(t('Your question')).press('Enter');
  await expect(dialog.getByRole('log')).toContainText(t(projectHelpSteps.patients[1]));
  const bounds = await dialog.boundingBox();
  expect(bounds.x).toBe(8); expect(bounds.width).toBe(304);
  const send = await dialog.getByRole('button', { name: t('Send question') }).boundingBox();
  expect(send.x + send.width).toBeLessThan(bounds.x + bounds.width);
  expect(send.y + send.height).toBeLessThan(bounds.y + bounds.height);
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  expect(await page.locator('html').getAttribute('dir')).toBe('ltr');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(dialog).toHaveCSS('font-family', /Bahij Zar/);
  await page.screenshot({ path: info.outputPath('chatbot-' + language + '-mobile.png') });
  await page.getByRole('button', { name: t('Close chatbot') }).click();
  await expect(dialog).toBeHidden();
});

test('phone chat keeps its composer inside a reduced visual viewport', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await login(page, 'receptionist');
  await page.getByRole('button', { name: 'Open system chatbot' }).click();
  const dialog = page.getByRole('dialog');
  await expect(page.getByLabel('Your question')).toHaveCSS('font-size', '16px');
  // دا د کیبورډ له امله د لیدل کېدونکې پردې کمېدل تمثیلوي.
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport, 'height', { configurable: true, value: 360 });
    Object.defineProperty(window.visualViewport, 'offsetTop', { configurable: true, value: 40 });
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await expect(dialog).toHaveCSS('height', '344px');
  expect((await dialog.boundingBox()).y).toBe(48);
  const send = dialog.getByRole('button', { name: 'Send question' });
  const bounds = await send.boundingBox();
  expect(bounds.y + bounds.height).toBeLessThan(400);
  await page.getByLabel('Your question').fill('How do I register a patient?');
  await send.click();
  await expect(dialog.getByRole('log')).toContainText('Patients');
  await page.screenshot({ path: info.outputPath('phone-chat-keyboard-viewport.png'), animations: 'disabled' });
  await page.evaluate(() => {
    delete window.visualViewport.height;
    delete window.visualViewport.offsetTop;
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await expect(dialog).toHaveCSS('height', '828px');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(dialog.getByRole('button', { name: 'Expand chat', exact: true })).toBeHidden();
  const landscape = await dialog.boundingBox();
  expect(landscape.y + landscape.height).toBeLessThanOrEqual(382);
  const landscapeSend = await send.boundingBox();
  expect(landscapeSend.y + landscapeSend.height).toBeLessThan(390);
  await expect(dialog.getByRole('button', { name: 'Close chatbot' })).toBeVisible();
});

test('patient gets honest fallback, no restricted links, clear and logout remove chat', async ({ page }) => {
  await login(page, 'patient');
  await page.getByRole('button', { name: 'Open system chatbot' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Users', exact: true })).toHaveCount(0);
  await page.getByLabel('Your question').fill('hi');
  await page.getByLabel('Your question').press('Enter');
  await expect(dialog.getByRole('radio', { name: 'Patients', exact: true })).toHaveCount(0);
  await expect(dialog.getByRole('radio', { name: 'My account', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(dialog.getByRole('button', { name: 'Choose a project section' })).toBeVisible();
  await page.getByRole('button', { name: 'Send question' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Enter a question');
  await page.getByLabel('Your question').fill('delete user');
  await page.getByLabel('Your question').press('Enter');
  await expect(dialog.getByRole('log')).toContainText('Your account cannot open it');
  await expect(dialog.getByRole('link')).toHaveCount(0);
  await page.getByLabel('Your question').fill('<img src=x onerror=alert(1)>');
  await page.getByLabel('Your question').press('Enter');
  await expect(dialog.getByRole('log')).toContainText('I could not identify the project section');
  await expect(dialog.locator('img')).toHaveCount(0);
  await newConversation(page);
  await expect(dialog.getByRole('log')).not.toContainText('delete user');
  await page.getByLabel('Your question').fill('my profile');
  await page.getByLabel('Your question').press('Enter');
  await page.getByRole('button', { name: 'Close chatbot' }).click();
  await page.getByRole('button', { name: 'Open system chatbot' }).click();
  await expect(dialog.getByRole('log')).toContainText('my profile');
  expect(await page.evaluate(() => Object.values(localStorage).join(' ').includes('my profile'))).toBe(false);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Open system chatbot' }).click();
  await expect(page.getByRole('dialog').getByRole('log')).not.toContainText('my profile');
  await page.getByRole('button', { name: 'Close chatbot' }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('#system-chatbot')).toHaveCount(0);
});
