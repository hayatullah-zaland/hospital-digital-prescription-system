import { createHash } from 'node:crypto';
import { writeFile, rename } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { parseDDInterCsv } from '../utils/ddinterCsv.js';

// یوازې رسمي public download کاروو؛ داخلي ویب API نه نقلوو.
const base = 'https://ddinter2.scbdd.com/static/media/download/';
const groups = ['A', 'B', 'D', 'H', 'L', 'P', 'R', 'V'];
const drugs = new Map();
const pairs = new Map();
const files = [];
try {
  const homepage = await fetch('https://ddinter2.scbdd.com/', { signal: AbortSignal.timeout(30000), redirect: 'error' });
  if (!homepage.ok) throw new Error('Source metadata is unavailable');
  const metadata = (await homepage.text()).match(/Current Release:\s*DDInter\s*([\d.]+)\s*\|\s*Last update:\s*(\d{4}-\d{2}-\d{2})/);
  if (!metadata || metadata[1] !== '2.0') throw new Error('Review the changed source release or update information');
  for (const group of groups) {
    const name = 'ddinter_downloads_code_' + group + '.csv';
    const response = await fetch(base + name, { signal: AbortSignal.timeout(60000), redirect: 'error' });
    if (!response.ok) throw new Error('Download failed: ' + name + ' (HTTP ' + response.status + ')');
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > 12 * 1024 * 1024) throw new Error('Unexpectedly large download');
    const rows = parseDDInterCsv(bytes.toString('utf8'));
    for (const [firstId, firstName, secondId, secondName, severity] of rows) {
      for (const [id, drugName] of [[firstId, firstName], [secondId, secondName]]) {
        if (drugs.has(id) && drugs.get(id) !== drugName) throw new Error('Conflicting drug names: ' + id);
        drugs.set(id, drugName);
      }
      const ids = [firstId, secondId].sort();
      const key = ids.join(':');
      if (pairs.has(key) && pairs.get(key)[2] !== severity) throw new Error('Conflicting interaction levels: ' + key);
      pairs.set(key, [ids[0], ids[1], severity]);
    }
    files.push({ name, url: base + name, sha256: createHash('sha256').update(bytes).digest('hex'), rows: rows.length });
    console.log(name + ': ' + rows.length + ' rows verified');
  }
  const data = {
    schemaVersion: 1,
    source: {
      name: 'DDInter 2.0', url: 'https://ddinter2.scbdd.com/',
      checkerUrl: 'https://ddinter2.scbdd.com/inter-checker/', termsUrl: 'https://ddinter2.scbdd.com/terms/',
      license: 'CC BY-NC-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
      attribution: 'DDInter, Computational Biology & Drug Design Group. Normalized from public CSV downloads; names and severity levels unchanged.',
      release: metadata[1], homepageUpdateDate: metadata[2], downloadedAt: new Date().toISOString(),
      coverage: 'partial_public_downloads', files,
    },
    drugs: [], pairs: Array.from(pairs.values()).sort((a, b) => a.join(':').localeCompare(b.join(':'))),
  };
  for (const [id, name] of drugs) data.drugs.push({ id, name });
  data.drugs.sort((a, b) => a.name.localeCompare(b.name));
  const payload = JSON.stringify(data);
  const compressed = gzipSync(payload, { level: 9 });
  const target = new URL('../config/ddinter-reference.json.gz', import.meta.url);
  const temporary = new URL('../config/ddinter-reference.json.gz.tmp', import.meta.url);
  // ټول فایلونه تر تایید وروسته یوځای بدلوو؛ نیمګړی download نه خپروو.
  await writeFile(temporary, compressed);
  await rename(temporary, target);
  console.log('DDInter reference saved: ' + data.drugs.length + ' drugs, ' + data.pairs.length + ' pairs, ' + compressed.length + ' compressed bytes.');
  console.log('Educational non-commercial reference only; no clinical or allergy clearance.');
} catch (error) {
  console.error('DDInter import stopped: ' + error.message);
  process.exitCode = 1;
}
