import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(new URL('../../frontend/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const source = new URL('../docs/SYSTEM_COMPLETE_DATA_ENTRY_GUIDE_PS.md', import.meta.url);
const output = new URL('../docs/SYSTEM_COMPLETE_DATA_ENTRY_GUIDE_PS.pdf', import.meta.url);
const markdown = await readFile(source, 'utf8');
const regular = await readFile(new URL('../../frontend/src/assets/fonts/BahijZar-Regular.woff2', import.meta.url));
const bold = await readFile(new URL('../../frontend/src/assets/fonts/BahijZar-Bold.woff2', import.meta.url));
const sections = markdown.replaceAll('\r\n', '\n').split('<!-- page -->').map(text => text.trim()).filter(Boolean);

function escape(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function inline(text) {
  return escape(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<bdi class="latin">$1</bdi>');
}

// د همدې لارښود ساده Markdown په جدولونو او جلا LTR بېلګو بدلوو.
function render(text) {
  const lines = text.split('\n');
  let html = '';
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].trim();
    if (!line) continue;
    if (line.startsWith('```')) {
      const code = [];
      while (++index < lines.length && !lines[index].trim().startsWith('```')) code.push(lines[index]);
      html += '<pre>' + escape(code.join('\n')).replace(/https?:\/\/[^\s]+/g, '<a href="$&">$&</a>') + '</pre>';
    } else if (line.startsWith('# ')) html += '<h1>' + inline(line.slice(2)) + '</h1>';
    else if (line.startsWith('## ')) html += '<h2>' + inline(line.slice(3)) + '</h2>';
    else if (line.startsWith('|')) {
      html += '<table>';
      let first = true;
      do {
        const row = lines[index].trim();
        if (!/^[|\s:-]+$/.test(row)) {
          const tag = first ? 'th' : 'td';
          html += '<tr>';
          for (const cell of row.slice(1, -1).split('|')) {
            const latin = !/[\u0600-\u06ff]/.test(cell);
            html += '<' + tag + (latin ? ' class="latin"' : '') + '>' + inline(cell.trim()) + '</' + tag + '>';
          }
          html += '</tr>'; first = false;
        }
        index++;
      } while (index < lines.length && lines[index].trim().startsWith('|'));
      index--; html += '</table>';
    } else if (line.startsWith('- ')) {
      html += '<ul>';
      do { html += '<li>' + inline(lines[index].trim().slice(2)) + '</li>'; index++; }
      while (index < lines.length && lines[index].trim().startsWith('- '));
      index--; html += '</ul>';
    } else {
      let paragraph = line;
      while (index + 1 < lines.length && lines[index + 1].trim() && !/^(#|\||```|- )/.test(lines[index + 1].trim())) paragraph += ' ' + lines[++index].trim();
      html += '<p>' + inline(paragraph) + '</p>';
    }
  }
  return html;
}

let pages = '';
for (const [index, section] of sections.entries()) {
  pages += '<section class="page"><header><span>د روغتون د ډیجیټلي نسخې سیستم</span><span>له پیله تر پایه عملي لارښود</span></header><main>' + render(section) + '</main><footer><span>یوازې خیالي روزنیز معلومات - ۲۰۲۶-۱۲-۲۹</span><span>پاڼه ' + (index + 1) + ' / ' + sections.length + '</span></footer></section>';
}
const html = `<!doctype html><html lang="ps" dir="rtl"><head><meta charset="utf-8"><title>د ټول سیستم د ډیټا انټري بشپړ پښتو لارښود</title><style>
@font-face{font-family:Guide;src:url(data:font/woff2;base64,${regular.toString('base64')});font-weight:400}
@font-face{font-family:Guide;src:url(data:font/woff2;base64,${bold.toString('base64')});font-weight:700}
*{box-sizing:border-box}@page{size:A4;margin:0}body{margin:0;background:#e8edf5;color:#17243b;font:17px/1.65 Guide,serif}
.page{width:210mm;height:297mm;padding:14mm 16mm 16mm;margin:5mm auto;background:white;position:relative;break-after:page;overflow:hidden}.page:last-child{break-after:auto}
header{display:flex;justify-content:space-between;border-top:5px solid #4f46e5;padding-top:9px;font-size:14px;color:#65728a}main{padding-top:8px}
h1{font-size:28px;line-height:1.5;color:#26348b;margin:10px 0 12px}h2{font-size:21px;line-height:1.5;margin:13px 0 5px;color:#26348b}
p{margin:5px 0 9px}strong{font-weight:700}ul{margin:7px 0 10px;padding-inline-start:22px}li{margin:4px 0}
table{border-collapse:collapse;width:100%;margin:10px 0 12px;font-size:15.5px;line-height:1.55}th,td{border:1px solid #dce3ef;padding:6px 9px;vertical-align:top;text-align:right}th{background:#eef0ff;color:#26348b;font-weight:700}
pre{background:#f4f6fa;border:1px solid #dce3ef;border-radius:7px;padding:10px 13px;white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.65 Arial,sans-serif;direction:ltr;unicode-bidi:isolate;text-align:left;margin:9px 0 12px}
.latin{direction:ltr;unicode-bidi:isolate;text-align:left;font-family:Arial,sans-serif;font-size:0.88em}a{color:#3444aa;text-decoration:none}
footer{position:absolute;inset-inline:16mm;bottom:8mm;border-top:1px solid #dce3ef;padding-top:6px;display:flex;justify-content:space-between;color:#65728a;font-size:13px}
@media print{body{background:white}.page{margin:0}}
</style></head><body>${pages}</body></html>`;
const previewDirectory = path.join(tmpdir(), 'hospital-system-guide-review');
await mkdir(previewDirectory, { recursive: true });
const preview = path.join(previewDirectory, 'guide.html');
await writeFile(preview, html, 'utf8');

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(preview).href);
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => Array.from(document.querySelectorAll('.page')).flatMap((sheet, index) => {
    const main = sheet.querySelector('main').getBoundingClientRect();
    const footer = sheet.querySelector('footer').getBoundingClientRect();
    if (main.bottom > footer.top - 10 || sheet.scrollHeight > sheet.clientHeight || sheet.scrollWidth > sheet.clientWidth) return [{ page: index + 1, excess: Math.ceil(main.bottom - footer.top + 10) }];
    return [];
  }));
  if (overflow.length) throw new Error('Pages need layout adjustment: ' + JSON.stringify(overflow));
  await page.pdf({ path: fileURLToPath(output), preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
  console.log('Complete Pashto system guide: ' + sections.length + ' pages. ' + fileURLToPath(output));
  console.log('Print HTML preview: ' + preview);
} finally { await browser.close(); }
