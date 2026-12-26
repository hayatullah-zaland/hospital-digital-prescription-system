import { test, expect } from './browserTest.js';
import { translations } from '../../src/locales/translations.js';

const doctorId = '507f1f77bcf86cd799439011';
const rxId = '607f1f77bcf86cd799439022';
const patientId = '707f1f77bcf86cd799439033';
const medicineId = '807f1f77bcf86cd799439044';
const base = '/api/prescriptions/' + rxId;
const medicine = { medicine: medicineId, name: 'Fictional Medicine A', strength: '10 demo units', form: 'tablet', dosage: 'Training dose only', frequency: 'Training frequency only', duration: 'Training duration only', instructions: 'Academic example. Not treatment advice.', code: 'DEMO-A', catalogVersion: 1 };
const prescription = { _id: rxId, doctor: { _id: doctorId, name: 'Changed current doctor name' }, patient: { _id: patientId, name: 'Changed current patient name' }, format: 'catalog_v1', status: 'signed', revision: 3, diagnosis: 'Changed current diagnosis', medicines: [medicine], updatedAt: '2026-12-26T04:00:00Z' };

function verified(lines = [medicine]) {
  return { verification: { integrity: 'valid', mode: 'simulated', usableForClinicalCare: false }, cancellation: null, corrections: [], signature: { algorithm: 'HMAC-SHA256', keyId: 'academic_hmac_v1', payload: {
    prescriptionId: rxId, contentHash: 'fictional-content-hash', signedAt: '2026-12-26T04:30:00Z', mode: 'simulated',
    patientSnapshot: { id: patientId, name: 'Fictional Patient at Signing', dateOfBirth: '2000-06-15T00:00:00Z' },
    doctorSnapshot: { id: doctorId, name: 'Dr. Fictional Prescriber', registrationNumber: 'DEMO-123', specialization: 'Fictional department', department: 'Training clinic' },
    contentSnapshot: { revision: 3, diagnosis: 'Signed fictional diagnosis', notes: 'Signed patient instructions.', medicines: lines },
    dispensePlan: [{ medicine: medicineId, quantity: 10 }], safetyEvidence: { id: patientId, checkedAt: '2026-12-26T04:00:00Z' },
  } } };
}

async function setup(page, { role = 'doctor', language = 'en', evidence = verified(), record = prescription } = {}) {
  await page.addInitScript(({ language }) => {
    localStorage.setItem('hospital-rx-token', 'fictional-print-token');
    localStorage.setItem('hospital-rx-preferences', JSON.stringify({ theme: 'dark', language }));
    window.__printCalls = 0;
    window.print = () => { window.__printCalls++; };
  }, { language });
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { id: role === 'doctor' ? doctorId : 'fictional-admin', name: 'Logged-in Staff Name', role } } }));
  await page.route('**' + base, route => route.fulfill({ json: { prescription: record } }));
  await page.route('**' + base + '/signature', route => route.fulfill({ json: evidence }));
  await page.route('**/api/settings/branding', route => route.fulfill({ json: { branding: { hospitalName: 'Fictional Teaching Hospital', logo: '/favicon.svg' } } }));
  await page.route('**/api/settings/hospital', route => route.fulfill({ json: { settings: { hospitalName: 'Fictional Teaching Hospital', logo: '/favicon.svg', address: 'Fictional Kabul address', phone: '+93 700 000 000', email: 'training@example.test' } } }));
  await page.goto('/prescriptions/' + rxId);
}

for (const role of ['doctor', 'hospital_admin']) test(role + ' prints the attending doctor snapshot, never the current account or mutable record', async ({ page }) => {
  await setup(page, { role });
  await page.getByRole('button', { name: 'Print prescription', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Prescription print preview' });
  const paper = dialog.getByRole('article', { name: 'Printable prescription' });
  await expect(paper).toContainText('Fictional Teaching Hospital');
  await expect(paper).toContainText('Dr. Fictional Prescriber');
  await expect(paper).toContainText('Fictional Patient at Signing');
  await expect(paper).toContainText('Signed fictional diagnosis');
  await expect(paper).toContainText(medicine.instructions);
  await expect(paper).toContainText('Academic simulation only. Not for clinical use.');
  await expect(paper).not.toContainText('Logged-in Staff Name');
  await expect(paper).not.toContainText('Changed current');
  await expect(paper.getByRole('img', { name: 'Hospital logo' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Print / Save PDF', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__printCalls)).toBe(1);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Print prescription', exact: true })).toBeFocused();
});

for (const scenario of ['draft', 'cancelled', 'replaced', 'invalid']) test(scenario + ' prescription has no active print button', async ({ page }) => {
  const evidence = verified();
  const record = { ...prescription };
  if (scenario === 'draft') record.status = 'draft';
  if (scenario === 'cancelled') evidence.cancellation = { reason: 'Fictional cancellation', createdAt: '2026-12-26T05:00:00Z' };
  if (scenario === 'replaced') evidence.corrections = [{ _id: patientId, original: rxId, replacement: patientId, reason: 'Fictional correction' }];
  if (scenario === 'invalid') evidence.verification.integrity = 'invalid';
  await setup(page, { evidence, record });
  await expect(page.getByText('Changed current diagnosis', { exact: true })).toBeVisible();
  if (scenario === 'cancelled') await expect(page.getByText('This prescription has been cancelled.')).toBeVisible();
  if (scenario === 'replaced') await expect(page.getByRole('heading', { name: 'Linked prescription corrections' })).toBeVisible();
  if (scenario === 'invalid') await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Print prescription', exact: true })).toHaveCount(0);
});

for (const scenario of ['cancelled', 'invalid', 'changed', 'unavailable']) test('print rechecks the server and blocks ' + scenario + ' evidence after preview', async ({ page }) => {
  await setup(page);
  await page.getByRole('button', { name: 'Print prescription', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const evidence = verified();
  if (scenario === 'cancelled') evidence.cancellation = { reason: 'Cancelled during preview' };
  if (scenario === 'invalid') evidence.verification.integrity = 'invalid';
  if (scenario === 'changed') evidence.signature.payload.contentHash = 'different-content';
  await page.route('**' + base + '/signature', route => route.fulfill({ status: scenario === 'unavailable' ? 503 : 200, json: evidence }));
  await dialog.getByRole('button', { name: 'Print / Save PDF', exact: true }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(dialog.getByRole('article')).toHaveCount(0);
  expect(await page.evaluate(() => window.__printCalls)).toBe(0);
});

for (const language of ['en', 'ps', 'fa']) test(language + ' A4 output isolates the prescription and preserves phone and language layout', async ({ page }, info) => {
  const t = key => translations[language]?.[key] || key;
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page, { language });
  await page.getByRole('button', { name: t('Print prescription'), exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(dialog.locator('.prescription-paper')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#root')).toHaveCSS('display', 'none');
  await expect(dialog.locator('.rx-preview-toolbar')).toHaveCSS('display', 'none');
  await page.evaluate(() => document.fonts.ready);
  const result = await page.pdf({ path: info.outputPath('prescription-print-' + language + '.pdf'), format: 'A4', preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false });
  expect(result.subarray(0, 4).toString()).toBe('%PDF');
  await page.emulateMedia({ media: 'screen' });
});

test('a long signed prescription flows onto multiple pages without omitting medicine lines', async ({ page }, info) => {
  const lines = [];
  for (let index = 1; index <= 20; index++) lines.push({ ...medicine, name: 'Fictional Medicine ' + index, instructions: 'Fictional training instructions. '.repeat(8) });
  await setup(page, { evidence: verified(lines) });
  await page.getByRole('button', { name: 'Print prescription', exact: true }).click();
  const paper = page.getByRole('article', { name: 'Printable prescription' });
  await expect(paper.locator('.rx-medicine-list > li')).toHaveCount(20);
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: info.outputPath('prescription-print-long.pdf'), format: 'A4', preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false });
});
