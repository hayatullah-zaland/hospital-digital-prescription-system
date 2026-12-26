import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { test } from 'node:test';

const template = await readFile(new URL('../scripts/weeklyBackupGoogleDrive.gs', import.meta.url), 'utf8');
const token = 'b'.repeat(64);
const runId = '18763439-8d52-4cb8-a9be-cf7ea0ef69e0';
function fixture() {
  const state = { properties: {}, files: [], requests: [], triggers: [], sleeps: [], folderCount: 0, private: true, receiptFails: false, runStatus: 200, runType: 'application/octet-stream', released: 0 };
  const properties = { getProperty: key => state.properties[key] || null, setProperty: (key, value) => { state.properties[key] = value; }, deleteProperty: key => { delete state.properties[key]; } };
  const folder = { getId: () => 'private-folder-id', getUrl: () => 'https://drive.google.com/drive/folders/private-folder-id', isTrashed: () => false,
    getSharingAccess: () => state.private ? 'PRIVATE' : 'ANYONE', getEditors: () => [], getViewers: () => [],
    createFile(blob) { const file = { getId: () => 'fictional-file-' + state.files.length, isTrashed: () => false, setDescription() {} }; state.files.push({ blob, file }); return file; } };
  const trigger = { getHandlerFunction: () => 'runWeeklyHospitalBackup' };
  const builder = { timeBased() { return this; }, everyWeeks(value) { state.weeks = value; return this; }, onWeekDay(value) { state.day = value; return this; },
    atHour(value) { state.hour = value; return this; }, inTimezone(value) { state.timezone = value; return this; }, create() { state.triggers.push(trigger); } };
  const context = vm.createContext({
    PropertiesService: { getScriptProperties: () => properties },
    DriveApp: { Access: { PRIVATE: 'PRIVATE' }, createFolder: () => { state.folderCount++; return folder; }, getFolderById: () => folder, getFileById: id => state.files.find(item => item.file.getId() === id).file },
    ScriptApp: { WeekDay: { SATURDAY: 'SATURDAY' }, getProjectTriggers: () => [...state.triggers], deleteTrigger: item => { state.triggers.splice(state.triggers.indexOf(item), 1); }, newTrigger: handler => { assert.equal(handler, 'runWeeklyHospitalBackup'); return builder; } },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => { state.released++; } }) },
    Utilities: { sleep: value => state.sleeps.push(value) }, console: { log() {} },
    UrlFetchApp: { fetch(url, options) {
      state.requests.push({ url, options });
      assert.equal(options.headers.Authorization, 'Bearer ' + token);
      assert.equal(options.followRedirects, false);
      let status = 200;
      if (url.endsWith('/run')) status = state.runStatus;
      if (url.endsWith('/receipt') && state.receiptFails) status = 503;
      return { getResponseCode: () => status, getAllHeaders: () => ({ 'x-backup-run-id': runId, 'content-type': state.runType, 'content-disposition': 'attachment; filename="hospital-rx-weekly-2026-12-26T00-00-00.000Z.hrxbackup"' }),
        getBlob: () => ({ setName(name) { this.name = name; return this; }, setContentType(type) { this.type = type; return this; } }) };
    } },
  });
  vm.runInContext(template.replace('__BACKUP_URL__', JSON.stringify('https://hospital.example.test/api/settings/backups/automatic')).replace('__BACKUP_TOKEN__', JSON.stringify(token)), context);
  return { state, context };
}

test('installation creates a private folder, first encrypted file and one Kabul weekly trigger', () => {
  const { state, context } = fixture();
  const unrelated = { getHandlerFunction: () => 'anotherTask' }; state.triggers.push(unrelated);
  context.installWeeklyHospitalBackup();
  assert.equal(state.folderCount, 1); assert.equal(state.files.length, 1);
  assert.equal(state.weeks, 1); assert.equal(state.day, 'SATURDAY'); assert.equal(state.hour, 2); assert.equal(state.timezone, 'Asia/Kabul');
  assert.ok(state.files[0].blob.name.endsWith('.hrxbackup')); assert.equal(state.files[0].blob.type, 'application/octet-stream');
  assert.deepEqual(state.requests.map(item => item.url.split('/').pop()), ['connect', 'run', 'receipt']);
  assert.equal(state.properties.HOSPITAL_BACKUP_PENDING_RECEIPT, undefined);
  state.runStatus = 204; context.installWeeklyHospitalBackup();
  assert.equal(state.folderCount, 1); assert.equal(state.files.length, 1); assert.equal(state.triggers.length, 2); assert.ok(state.triggers.includes(unrelated));
});

test('a shared folder is rejected before any backup is requested', () => {
  const { state, context } = fixture(); state.private = false;
  assert.throws(() => context.installWeeklyHospitalBackup(), /Keep the backup folder private/);
  assert.equal(state.files.length, 0); assert.equal(state.requests.length, 0); assert.equal(state.triggers.length, 0);
});

test('failed receipt is retried without downloading or creating a second archive', () => {
  const { state, context } = fixture(); state.receiptFails = true;
  assert.throws(() => context.installWeeklyHospitalBackup(), /temporarily unavailable/);
  assert.ok(state.properties.HOSPITAL_BACKUP_PENDING_RECEIPT); assert.equal(state.files.length, 1); assert.equal(state.released, 1);
  const previousCalls = state.requests.length; state.receiptFails = false;
  context.runWeeklyHospitalBackup();
  assert.equal(state.requests.length, previousCalls + 1); assert.ok(state.requests.at(-1).url.endsWith('/receipt'));
  assert.equal(state.files.length, 1); assert.equal(state.properties.HOSPITAL_BACKUP_PENDING_RECEIPT, undefined); assert.equal(state.released, 2);
});

test('unexpected content and denied requests never become Drive files', () => {
  const { state, context } = fixture(); state.runType = 'application/json';
  assert.throws(() => context.installWeeklyHospitalBackup(), /did not return an encrypted backup/);
  assert.equal(state.files.length, 0);
  state.runType = 'application/octet-stream'; state.runStatus = 401;
  const previousCalls = state.requests.length;
  assert.throws(() => context.runWeeklyHospitalBackup(), /HTTP 401/);
  assert.equal(state.requests.length, previousCalls + 1); assert.equal(state.files.length, 0); assert.equal(state.sleeps.length, 0);
});

test('server failures retry only three times and an invalid setup makes no request', () => {
  const { state, context } = fixture(); state.runStatus = 503;
  assert.throws(() => context.installWeeklyHospitalBackup(), /temporarily unavailable/);
  assert.equal(state.requests.filter(item => item.url.endsWith('/run')).length, 3); assert.deepEqual(state.sleeps, [10000, 10000]);
  const previousCalls = state.requests.length; context.HOSPITAL_BACKUP_BASE = 'http://insecure.example.test';
  assert.throws(() => context.backupRequest('/run'), /fresh private setup/); assert.equal(state.requests.length, previousCalls);
});
