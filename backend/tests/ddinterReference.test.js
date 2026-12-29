import assert from 'node:assert/strict';
import { after, before, mock, test } from 'node:test';
import { once } from 'node:events';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import ddinterRoutes from '../routes/ddinterRoutes.js';
import { parseDDInterCsv } from '../utils/ddinterCsv.js';
import { checkDDInterPairs, loadDDInterReference, prepareDDInterReference, searchDDInterDrugs } from '../services/ddinterReference.js';

// طبي پایلې نه اختراع کوو؛ دا یوازې د محاسبې خیالي جوړښتونه دي.
const header = 'DDInterID_A,Drug_A,DDInterID_B,Drug_B,Level';
function fixture() {
  return {
    schemaVersion: 1, source: { name: 'DDInter 2.0', license: 'CC BY-NC-SA 4.0', files: Array(8).fill({}) },
    drugs: [{ id: 'DDInter1', name: 'Fictional A' }, { id: 'DDInter2', name: 'Fictional B' }, { id: 'DDInter3', name: 'Fictional C' }, { id: 'DDInter4', name: 'Fictional D' }, { id: 'DDInter5', name: 'Fictional E' }],
    pairs: [['DDInter1', 'DDInter2', 'Unknown']],
  };
}

test('CSV handles BOM, CRLF, quoted commas, escaped quotes and trailing blank rows', () => {
  const rows = parseDDInterCsv('\uFEFF' + header + '\r\nDDInter1,"Fictional, ""A""",DDInter2,Fictional B,Major\r\n\r\n');
  assert.deepEqual(rows, [['DDInter1', 'Fictional, "A"', 'DDInter2', 'Fictional B', 'Major']]);
});

test('CSV rejects changed columns, truncated data, self-pairs, unsupported levels and broken quotes', () => {
  for (const csv of [header, 'wrong\n1,2,3', header + '\nDDInter1,A,DDInter2,B', header + '\nDDInter1,A,DDInter1,B,Major', header + '\nDDInter1,A,DDInter2,B,Safe', header + '\nDDInter1,"A,DDInter2,B,Major']) {
    assert.throws(() => parseDDInterCsv(csv));
  }
});

test('reference data rejects absent drugs, duplicate or reversed pairs and unsupported severity', () => {
  for (const pair of [['DDInter1', 'DDInter99', 'Major'], ['DDInter2', 'DDInter1', 'Major'], ['DDInter1', 'DDInter2', 'Safe']]) {
    const data = fixture(); data.pairs = [pair];
    assert.throws(() => prepareDDInterReference(data));
  }
  const data = fixture(); data.pairs.push(data.pairs[0]);
  assert.throws(() => prepareDDInterReference(data));
});

test('pair lookup is unordered, preserves Unknown severity, and never grants clinical clearance', () => {
  const data = prepareDDInterReference(fixture());
  const check = checkDDInterPairs(data, ['DDInter2', 'DDInter1', 'DDInter3']);
  assert.equal(check.pairs.length, 3);
  assert.equal(check.pairs[0].severity, 'Unknown');
  assert.equal(check.pairs[1].status, 'unknown');
  assert.equal(check.status, 'reference_findings');
  assert.deepEqual(check.coverage, { complete: false, pairCount: 3, listedPairCount: 1, unknownPairCount: 2 });
  assert.equal(check.usableForClinicalCare, false);
  assert.equal(check.usableForSigning, false);
  assert.equal(check.allergyChecked, false);
  assert.equal(checkDDInterPairs(data, ['DDInter1', 'DDInter999']), null);
});

test('all unlisted pairs remain unknown; five selections check all ten pairs', () => {
  const data = prepareDDInterReference(fixture());
  assert.equal(checkDDInterPairs(data, ['DDInter1', 'DDInter3']).status, 'unknown');
  assert.equal(checkDDInterPairs(data, Array.from(data.drugs.keys())).pairs.length, 10);
});

test('drug search is case-insensitive, literal, bounded and does not auto-map clinical catalog names', () => {
  const fixtureData = fixture();
  for (let index = 6; index <= 30; index++) fixtureData.drugs.push({ id: 'DDInter' + index, name: 'Fictional ' + index });
  const data = prepareDDInterReference(fixtureData);
  const result = searchDDInterDrugs(data, 'FICTIONAL');
  assert.equal(result.drugs.length, 20);
  assert.equal(result.total, 30);
  assert.equal(result.truncated, true);
  assert.equal(searchDDInterDrugs(data, 'ddinter1').drugs[0].id, 'DDInter1');
  assert.equal(searchDDInterDrugs(data, '.*').total, 0);
});

test('an interrupted official import preserves the existing complete archive', () => {
  const archive = new URL('../config/ddinter-reference.json.gz', import.meta.url);
  const before = readFileSync(archive);
  const bootstrap = `globalThis.fetch = async url => {
    if (url === 'https://ddinter2.scbdd.com/') return new Response('Current Release: DDInter 2.0 | Last update: 2024-05-14');
    if (url.endsWith('_A.csv')) return new Response(${JSON.stringify(header + '\nDDInter1,Fictional A,DDInter2,Fictional B,Unknown')});
    return new Response('', { status: 503 });
  };`;
  const result = spawnSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(bootstrap), fileURLToPath(new URL('../scripts/importDDInter.js', import.meta.url))], { windowsHide: true, encoding: 'utf8', timeout: 15000 });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /1 rows verified/);
  assert.match(result.stderr, /Download failed/);
  assert.deepEqual(readFileSync(archive), before);
});

let server;
let base;
let bundled;
const previousSecret = process.env.JWT_SECRET;
const accounts = {};
function token(role) { return jwt.sign({ id: accounts[role]._id, sid: '507f1f77bcf86cd799439099' }, process.env.JWT_SECRET, { expiresIn: '5m' }); }
async function request(method, path, role, body) {
  const headers = {};
  if (role) headers.Authorization = 'Bearer ' + token(role);
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  assert.equal(response.headers.get('cache-control'), 'no-store');
  return { status: response.status, data: await response.json() };
}
before(async () => {
  process.env.JWT_SECRET = 'fictional-ddinter-route-tests-only';
  let index = 1;
  for (const role of ['hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist', 'receptionist', 'patient']) accounts[role] = { _id: String(index++).padStart(24, '0'), role, authVersion: 0 };
  mock.method(AuthSession, 'findOne', async () => ({ authVersion: 0 }));
  mock.method(User, 'findById', async id => Object.values(accounts).find(user => user._id === id));
  bundled = await loadDDInterReference();
  const app = express();
  app.use(express.json()); app.use('/api/interaction-reference', ddinterRoutes);
  server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api/interaction-reference';
});
after(async () => {
  await new Promise(resolve => server.close(resolve)); mock.restoreAll();
  if (previousSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = previousSecret;
});

test('bundled official reference is readable, attributed and has all eight download hashes', () => {
  assert.ok(bundled);
  assert.ok(bundled.drugs.size > 0 && bundled.pairs.size > 0);
  assert.equal(bundled.source.coverage, 'partial_public_downloads');
  assert.match(bundled.source.attribution, /DDInter/);
  for (const file of bundled.source.files) {
    assert.match(file.url, /^https:\/\/ddinter2\.scbdd\.com\/static\/media\/download\//);
    assert.match(file.sha256, /^[a-f0-9]{64}$/);
  }
});

test('API requires authentication and permits only administrator, doctor and hospital pharmacist', async () => {
  assert.equal((await request('GET', '', null)).status, 401);
  for (const role of ['patient', 'receptionist', 'external_pharmacist']) {
    for (const [method, path, body] of [['GET', '', undefined], ['GET', '/drugs?search=ab', undefined], ['POST', '/check', { drugIds: ['DDInter1', 'DDInter2'] }]]) assert.equal((await request(method, path, role, body)).status, 403);
  }
  for (const role of ['hospital_admin', 'doctor', 'hospital_pharmacist']) {
    const response = await request('GET', '', role);
    assert.equal(response.status, 200); assert.equal(response.data.usableForClinicalCare, false);
  }
});

test('API validates queries, rejects extra patient data and limits checks to 2–5 distinct reference IDs', async () => {
  for (const query of ['', '?search=x', '?search=ab&extra=1', '?search=a&search=b', '?search=' + 'x'.repeat(101)]) assert.equal((await request('GET', '/drugs' + query, 'doctor')).status, 400);
  for (const body of [{}, { drugIds: ['DDInter1'] }, { drugIds: ['DDInter1', 'DDInter1'] }, { drugIds: ['bad', 'DDInter1'] }, { drugIds: Array(6).fill('DDInter1') }, { drugIds: ['DDInter1', 'DDInter2'], patientId: 'private' }]) assert.equal((await request('POST', '/check', 'doctor', body)).status, 400);
  assert.equal((await request('POST', '/check', 'doctor', { drugIds: ['DDInter99999999', 'DDInter1'] })).status, 400);
});

test('API searches and checks actual bundled IDs with read-only nonclinical results', async () => {
  const firstPair = bundled.pairs.keys().next().value.split(':');
  const search = await request('GET', '/drugs?search=' + firstPair[0], 'doctor');
  assert.equal(search.status, 200); assert.equal(search.data.drugs[0].id, firstPair[0]);
  const result = await request('POST', '/check', 'doctor', { drugIds: firstPair });
  assert.equal(result.status, 200); assert.equal(result.data.check.pairs[0].severity, bundled.pairs.get(firstPair.join(':')));
  assert.equal(result.data.check.usableForSigning, false);
  assert.equal(result.data.check.coverage.complete, false);
  assert.equal(result.data.check.source.datasetHash, bundled.source.datasetHash);
});
