import { randomBytes, scrypt, createCipheriv, createDecipheriv } from 'node:crypto';
import { promisify } from 'node:util';
import { gzip, gunzip } from 'node:zlib';
import mongoose from 'mongoose';

const EJSON = mongoose.mongo.BSON.EJSON;
const deriveKey = promisify(scrypt);
const compress = promisify(gzip);
const decompress = promisify(gunzip);
const magic = Buffer.from('HRXBACKUP1\n');
export const backupLimits = { maxBytes: 20 * 1024 * 1024, maxRecords: 50000, maxCollections: 100 };
const excludedCollections = ['authsessions', 'backuprestorejobs', 'passwordrecoveries', 'passwordchangeotps', 'automaticbackups'];
const collectionOptions = ['validator', 'validationLevel', 'validationAction', 'collation'];

function failure(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  throw error;
}
function validName(name) { return typeof name === 'string' && /^[a-z][a-z0-9_]{0,79}$/.test(name); }
export function validBackupPassword(value) {
  return typeof value === 'string' && value.length >= 16 && value.length <= 128 && value.trim().length >= 16;
}
async function definitions(db) {
  const collections = await db.listCollections({}, { maxTimeMS: 10000 }).toArray();
  const result = [];
  for (const collection of collections) {
    if (collection.name.startsWith('system.') || excludedCollections.includes(collection.name)) continue;
    if (!validName(collection.name) || collection.type !== 'collection') failure('This database needs an operator-managed native backup.', 422);
    for (const option of Object.keys(collection.options)) {
      if (!collectionOptions.includes(option)) failure('This database needs an operator-managed native backup.', 422);
    }
    const indexes = await db.collection(collection.name).listIndexes({ maxTimeMS: 10000 }).toArray();
    for (const index of indexes) { delete index.v; delete index.ns; delete index.background; }
    result.push({ name: collection.name, options: collection.options, indexes });
  }
  result.sort((a, b) => a.name.localeCompare(b.name));
  if (result.length > backupLimits.maxCollections) failure('The database exceeds the small-backup limit. Use an operator-managed native backup.', 413);
  return result;
}

// ټول تړلي ریکارډونه د یوې شېبې له snapshot څخه اخلو؛ sessions نه نقلوو.
export async function createDatabaseBackup(db, client, password) {
  if (!validBackupPassword(password)) failure('Use a backup password of 16 to 128 characters.');
  const metadata = await definitions(db);
  const archive = { format: 'hospital-rx-backup', version: 1, createdAt: new Date().toISOString(),
    sourceDatabase: db.databaseName, excludedCollections, recordCount: 0, collections: [] };
  let bytes = Buffer.byteLength(JSON.stringify(metadata)) + 1024;
  const session = client.startSession();
  try {
    session.startTransaction({ readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' }, readPreference: 'primary' });
    for (const entry of metadata) {
      const documents = [];
      const cursor = db.collection(entry.name).find({}, { session, promoteValues: false, maxTimeMS: 30000 });
      try {
        for await (const document of cursor) {
          const text = EJSON.stringify(document, { relaxed: false });
          bytes += Buffer.byteLength(JSON.stringify(text)) + 1;
          archive.recordCount++;
          if (bytes > backupLimits.maxBytes || archive.recordCount > backupLimits.maxRecords) {
            failure('The database exceeds the small-backup limit. Use an operator-managed native backup.', 413);
          }
          documents.push(text);
        }
      } finally { await cursor.close(); }
      archive.collections.push({ ...entry, documents });
    }
    // د کاپي پر وخت د collections یا indexes بدلون نیمګړی فایل نه جوړوي.
    if (JSON.stringify(metadata) !== JSON.stringify(await definitions(db))) failure('Database structure changed. Try the backup again.', 409);
    await session.commitTransaction();
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    if (error.code === 20 || error.codeName === 'IllegalOperation') failure('A replica-set database is required for a consistent backup.', 503);
    throw error;
  } finally { await session.endSession(); }
  const plain = Buffer.from(JSON.stringify(archive));
  if (plain.length > backupLimits.maxBytes) failure('The database exceeds the small-backup limit. Use an operator-managed native backup.', 413);
  const packed = await compress(plain);
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = await deriveKey(password, salt, 32, { N: 32768, maxmem: 64 * 1024 * 1024 });
  try {
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(magic);
    const encrypted = Buffer.concat([cipher.update(packed), cipher.final()]);
    return { buffer: Buffer.concat([magic, salt, iv, cipher.getAuthTag(), encrypted]),
      createdAt: archive.createdAt, recordCount: archive.recordCount, collectionCount: archive.collections.length };
  } finally { key.fill(0); plain.fill(0); packed.fill(0); }
}

// ناسمه کیلي یا بدل شوی فایل تر هر ډول DB لیکلو مخکې رد کېږي.
export async function openDatabaseBackup(buffer, password) {
  if (!validBackupPassword(password) || buffer.length < magic.length + 45 || buffer.length > backupLimits.maxBytes + 65536
    || !buffer.subarray(0, magic.length).equals(magic)) failure('Invalid backup file or backup password.');
  const start = magic.length;
  const key = await deriveKey(password, buffer.subarray(start, start + 16), 32, { N: 32768, maxmem: 64 * 1024 * 1024 });
  let plain;
  try {
    const decipher = createDecipheriv('aes-256-gcm', key, buffer.subarray(start + 16, start + 28));
    decipher.setAAD(magic);
    decipher.setAuthTag(buffer.subarray(start + 28, start + 44));
    const packed = Buffer.concat([decipher.update(buffer.subarray(start + 44)), decipher.final()]);
    try { plain = await decompress(packed, { maxOutputLength: backupLimits.maxBytes }); }
    finally { packed.fill(0); }
    const archive = JSON.parse(plain.toString('utf8'));
    validateArchive(archive);
    return archive;
  } catch { failure('Invalid backup file or backup password.'); }
  finally { key.fill(0); if (plain) plain.fill(0); }
}

function validateArchive(archive) {
  if (archive.format !== 'hospital-rx-backup' || archive.version !== 1 || typeof archive.sourceDatabase !== 'string'
    || !Number.isFinite(Date.parse(archive.createdAt)) || !Array.isArray(archive.collections)
    || archive.collections.length > backupLimits.maxCollections) failure('Invalid backup structure.');
  const names = new Set();
  let count = 0;
  for (const collection of archive.collections) {
    if (!validName(collection.name) || names.has(collection.name) || excludedCollections.includes(collection.name)
      || collection.name === 'backuprestorejobs' || !Array.isArray(collection.documents) || !Array.isArray(collection.indexes)
      || !collection.options || typeof collection.options !== 'object' || Array.isArray(collection.options)) failure('Invalid backup collection.');
    names.add(collection.name);
    for (const option of Object.keys(collection.options)) if (!collectionOptions.includes(option)) failure('Unsupported collection options.');
    for (const index of collection.indexes) {
      if (!index || typeof index.name !== 'string' || !index.key || typeof index.key !== 'object') failure('Invalid backup index.');
    }
    for (const text of collection.documents) {
      if (typeof text !== 'string') failure('Invalid backup document.');
      const document = EJSON.parse(text, { relaxed: false });
      if (!document || typeof document !== 'object' || Array.isArray(document) || document._id === undefined) failure('Invalid backup document.');
      count++;
      if (count > backupLimits.maxRecords) failure('Backup record limit exceeded.');
    }
  }
  if (count !== archive.recordCount) failure('Invalid backup record count.');
}

// موجود DB نه پاکوو؛ هر restore خپل نوی او جلا نوم لري.
export async function restoreDatabaseBackup(archive, client) {
  validateArchive(archive);
  const databaseName = 'hospital_rx_restore_' + Date.now() + '_' + randomBytes(4).toString('hex');
  if (databaseName === archive.sourceDatabase) failure('Restore target must be isolated.');
  const db = client.db(databaseName);
  if ((await db.listCollections().toArray()).length) failure('Restore target must be empty.');
  const jobs = db.collection('backuprestorejobs');
  await jobs.insertOne({ _id: 'restore', status: 'restoring', sourceDate: archive.createdAt, startedAt: new Date() });
  try {
    for (const collection of archive.collections) {
      await db.createCollection(collection.name, collection.options);
      const target = db.collection(collection.name);
      // کوچنۍ ډلې حافظه سپموي؛ اصلي BSON ډولونه ساتو.
      for (let offset = 0; offset < collection.documents.length; offset += 100) {
        const documents = [];
        for (const text of collection.documents.slice(offset, offset + 100)) documents.push(EJSON.parse(text, { relaxed: false }));
        await target.insertMany(documents, { ordered: true });
      }
      for (const index of collection.indexes) {
        if (index.name === '_id_') continue;
        const options = { ...index };
        delete options.key;
        await target.createIndex(index.key, options);
      }
      // شمېر او محتوا دواړه پرتله کوو؛ یوازې insert بریا کافي نه ده.
      const restored = [];
      for await (const document of target.find({}, { promoteValues: false })) restored.push(EJSON.stringify(document, { relaxed: false }));
      const expected = [...collection.documents].sort();
      restored.sort();
      if (JSON.stringify(restored) !== JSON.stringify(expected)) failure('Restored records did not match the backup.');
    }
    await jobs.updateOne({ _id: 'restore' }, { $set: { status: 'verified', completedAt: new Date(), recordCount: archive.recordCount } });
    return { databaseName, recordCount: archive.recordCount, collectionCount: archive.collections.length, sessionsRestored: false };
  } catch {
    await jobs.updateOne({ _id: 'restore' }, { $set: { status: 'failed', failedAt: new Date() } }).catch(() => {});
    failure('Restore failed in isolated database ' + databaseName + '. Do not use this database.');
  }
}
