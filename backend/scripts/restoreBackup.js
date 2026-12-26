import { stat, readFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import { openDatabaseBackup, restoreDatabaseBackup, backupLimits } from '../services/databaseBackup.js';

function inputFailure(message) {
  const error = new Error(message);
  error.status = 400;
  throw error;
}

// پټ معلومات له environment اخلو؛ URI او پاسورډ په command history کې مه لیکئ.
async function main() {
  const [mode, filename, extra] = process.argv.slice(2);
  if (!['--check', '--restore'].includes(mode) || !filename || extra) {
    inputFailure('Usage: npm run backup:check -- "file.hrxbackup" OR npm run backup:restore -- "file.hrxbackup"');
  }
  const password = process.env.BACKUP_PASSWORD;
  delete process.env.BACKUP_PASSWORD;
  if ((await stat(filename)).size > backupLimits.maxBytes + 65536) inputFailure('Backup file is too large.');
  const archive = await openDatabaseBackup(await readFile(filename), password);
  if (mode === '--check') {
    console.log(JSON.stringify({ status: 'valid', createdAt: archive.createdAt, records: archive.recordCount, collections: archive.collections.length }));
    return;
  }
  // د روان MONGO_URI پر ځای یوازې څرګند ټاکل شوی د restore سرور کاروو.
  const uri = process.env.BACKUP_RESTORE_URI;
  if (!uri || !/^mongodb(\+srv)?:\/\//.test(uri)) inputFailure('Set BACKUP_RESTORE_URI for an isolated restore server.');
  const client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
  try {
    await client.connect();
    console.log(JSON.stringify({ status: 'verified', ...await restoreDatabaseBackup(archive, client) }));
  } finally { await client.close(); }
}

main().catch(error => {
  // یوازې خپلې پېژندل شوې خطاوې ښیو؛ د driver پیغام کې پټ URI راتلای شي.
  const message = error.status ? error.message : 'Backup operation failed. Check the file, password, restore connection and permissions.';
  console.error(message);
  process.exitCode = 1;
});
