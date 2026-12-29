import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// د براوزر shaping د پښتو توري او جلا انګلیسي بکسونه سم ساتي.
const require = createRequire(new URL('../../frontend/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const source = new URL('../docs/DDINTER_DATA_ENTRY_GUIDE_PS.html', import.meta.url);
const target = new URL('../docs/DDINTER_DATA_ENTRY_GUIDE_PS.pdf', import.meta.url);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage();
  await page.goto(source.href);
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => {
    const failures = [];
    for (const [index, sheet] of Array.from(document.querySelectorAll('.page')).entries()) {
      const footer = sheet.querySelector('.footer').getBoundingClientRect();
      const content = sheet.querySelector('.content').getBoundingClientRect();
      if (content.bottom > footer.top - 8 || sheet.scrollWidth > sheet.clientWidth || sheet.scrollHeight > sheet.clientHeight) failures.push(index + 1);
    }
    return failures;
  });
  if (overflow.length) throw new Error('Guide content exceeds page bounds: ' + overflow.join(', '));
  await page.pdf({ path: fileURLToPath(target), preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
  console.log('Seven-page Pashto guide generated: ' + fileURLToPath(target));
} finally {
  await browser.close();
}
