import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';

let reference;

// مرجع جلا ده؛ د خیالي catalog او د لاسلیک شواهد نه بدلوي.
export function prepareDDInterReference(data) {
  if (data.schemaVersion !== 1 || data.source?.name !== 'DDInter 2.0' || data.source.license !== 'CC BY-NC-SA 4.0' || !Array.isArray(data.source.files) || data.source.files.length !== 8) throw new Error('Invalid reference metadata');
  if (!Array.isArray(data.drugs) || !data.drugs.length || !Array.isArray(data.pairs) || !data.pairs.length) throw new Error('Missing reference data');
  const drugs = new Map();
  const pairs = new Map();
  for (const drug of data.drugs) {
    if (!/^DDInter\d+$/.test(drug.id) || typeof drug.name !== 'string' || !drug.name.trim() || drugs.has(drug.id)) throw new Error('Invalid reference drug');
    drugs.set(drug.id, { id: drug.id, name: drug.name });
  }
  for (const pair of data.pairs) {
    if (!Array.isArray(pair) || pair.length !== 3 || !drugs.has(pair[0]) || !drugs.has(pair[1]) || pair[0] >= pair[1] || !['Major', 'Moderate', 'Minor', 'Unknown'].includes(pair[2])) throw new Error('Invalid reference pair');
    const key = pair[0] + ':' + pair[1];
    if (pairs.has(key)) throw new Error('Duplicate reference pair');
    pairs.set(key, pair[2]);
  }
  return {
    drugs, pairs,
    source: { ...data.source, drugCount: drugs.size, pairCount: pairs.size, datasetHash: createHash('sha256').update(JSON.stringify(data)).digest('hex') },
  };
}

export async function loadDDInterReference() {
  if (reference) return reference;
  try {
    const bytes = await readFile(new URL('../config/ddinter-reference.json.gz', import.meta.url));
    reference = prepareDDInterReference(JSON.parse(gunzipSync(bytes, { maxOutputLength: 64 * 1024 * 1024 }).toString('utf8')));
    return reference;
  } catch {
    // نیمګړی یا ورک فایل هېڅکله تشه «خوندي» پایله نه ورکوي.
    reference = null;
    return null;
  }
}

export function searchDDInterDrugs(data, query) {
  const search = query.toLowerCase();
  const matches = [];
  let total = 0;
  for (const drug of data.drugs.values()) {
    if (drug.name.toLowerCase().includes(search) || drug.id.toLowerCase() === search) {
      total++;
      if (matches.length < 20) matches.push(drug);
    }
  }
  return { drugs: matches, total, truncated: total > matches.length };
}

export function checkDDInterPairs(data, ids) {
  const selected = [];
  for (const id of ids) {
    if (!data.drugs.has(id)) return null;
    selected.push(data.drugs.get(id));
  }
  const pairs = [];
  let listedPairCount = 0;
  for (let first = 0; first < selected.length; first++) {
    for (let second = first + 1; second < selected.length; second++) {
      const drugs = [selected[first], selected[second]];
      const key = [drugs[0].id, drugs[1].id].sort().join(':');
      const severity = data.pairs.get(key);
      if (severity) listedPairCount++;
      pairs.push({ drugs, status: severity ? 'listed' : 'unknown', severity: severity || null });
    }
  }
  return {
    mode: 'educational_reference', status: listedPairCount ? 'reference_findings' : 'unknown',
    checkedAt: new Date().toISOString(), drugs: selected, pairs,
    coverage: { complete: false, pairCount: pairs.length, listedPairCount, unknownPairCount: pairs.length - listedPairCount },
    usableForClinicalCare: false, usableForSigning: false, allergyChecked: false, source: data.source,
  };
}
