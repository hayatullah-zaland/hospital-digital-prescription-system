import { test, expect } from '@playwright/test';

// د لسو اجزاوو حد او د بېلابېلو پاڼو ټاکنه له خیالي معلوماتو سره ګورو.
test('medicine ingredient selection is unique, limited to ten and survives picker paging', async ({ page }) => {
  const user = { id: '507f1f77bcf86cd799439011', name: 'Fictional Admin', email: 'admin@example.test', role: 'hospital_admin' };
  const choices = [];
  for (let index = 1; index <= 11; index++) choices.push({ _id: index.toString(16).padStart(24, '0'), name: 'Fictional Ingredient ' + index, code: 'DEMO-' + index });
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { user, token: 'fictional-token' } }));
  await page.route('**/api/dashboard/summary*', route => route.fulfill({ json: { summary: { notifications: { unread: 0 } } } }));
  await page.route('**/api/medicines?*', route => route.fulfill({ json: { medicines: [], pagination: { page: 1, total: 0, totalPages: 0 } } }));
  await page.route('**/api/ingredients?*', route => {
    const pageNumber = Number(new URL(route.request().url()).searchParams.get('page'));
    return route.fulfill({ json: { ingredients: choices.slice((pageNumber - 1) * 10, pageNumber * 10), pagination: { page: pageNumber, totalPages: 2, total: 11 } } });
  });
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassphrase123!');
  await page.getByLabel('Account role').selectOption(user.role);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('link', { name: 'Medicine catalog', exact: true }).click();
  await page.getByRole('button', { name: 'Register medicine', exact: true }).click();
  for (const item of choices.slice(0, 10)) {
    await page.getByLabel('Choose simulated ingredient', { exact: true }).selectOption(item._id);
    await page.getByRole('button', { name: 'Add ingredient', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Add ingredient', exact: true })).toBeDisabled();
  }
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByLabel('Choose simulated ingredient', { exact: true }).selectOption(choices[10]._id);
  await expect(page.getByText('10 of 10 ingredients selected')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add ingredient', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Remove ingredient DEMO-1', exact: true }).click();
  await page.getByRole('button', { name: 'Add ingredient', exact: true }).click();
  await expect(page.getByText('10 of 10 ingredients selected')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove ingredient DEMO-11', exact: true })).toBeVisible();
});
