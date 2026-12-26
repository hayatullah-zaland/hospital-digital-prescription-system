import { readFile } from 'node:fs/promises';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import validator from 'validator';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import AutomaticBackup from '../models/AutomaticBackup.js';
import { createDatabaseBackup, validBackupPassword } from '../services/databaseBackup.js';

export function automaticBackupConfig() {
  const token = process.env.WEEKLY_BACKUP_TOKEN;
  const password = process.env.WEEKLY_BACKUP_PASSWORD;
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token) || !validBackupPassword(password)) return null;
  return { token, password };
}

export function nextWeeklyBackup(after = new Date()) {
  // شنبه د کابل ۲ بجې، یعنې د جمعې ۲۱:۳۰ UTC؛ Google یې په یوه ساعت کې چلوي.
  const next = new Date(Date.UTC(after.getUTCFullYear(), after.getUTCMonth(), after.getUTCDate(), 21, 30));
  next.setUTCDate(next.getUTCDate() + (5 - after.getUTCDay() + 7) % 7);
  if (next <= after) next.setUTCDate(next.getUTCDate() + 7);
  return next;
}

export function protectAutomaticBackup(req, res, next) {
  const config = automaticBackupConfig();
  const header = req.get('Authorization') || '';
  const supplied = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!config || !/^[a-f0-9]{64}$/.test(supplied) || !timingSafeEqual(Buffer.from(supplied), Buffer.from(config.token))) {
    return res.status(401).json({ message: 'Automatic backup access denied.' });
  }
  if (Object.keys(req.query).length) return res.status(400).json({ message: 'Invalid automatic backup request.' });
  req.automaticBackup = config;
  next();
}

export async function downloadGoogleDriveSetup(req, res) {
  try {
    const config = automaticBackupConfig();
    if (!config) return res.status(503).json({ message: 'Weekly backup is not configured on the server.' });
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(field => field !== 'password')
      || typeof body.password !== 'string' || !validator.isByteLength(body.password, { min: 1, max: 72 })) return res.status(400).json({ message: 'Enter your current password.' });
    const actor = await User.findById(req.user._id).select('+password');
    if (!actor || actor.role !== 'hospital_admin' || actor.deletedAt || actor.isActive === false || actor.authVersion !== req.user.authVersion) return res.status(403).json({ message: 'Backup access is no longer available.' });
    if (!await bcrypt.compare(body.password, actor.password)) return res.status(403).json({ message: 'Your current password is incorrect.' });
    const origin = new URL(process.env.WEEKLY_BACKUP_APP_URL || process.env.RENDER_EXTERNAL_URL);
    if (origin.protocol !== 'https:' || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) throw new Error('Invalid application origin');
    let script = await readFile(new URL('../scripts/weeklyBackupGoogleDrive.gs', import.meta.url), 'utf8');
    script = script.replace('__BACKUP_URL__', JSON.stringify(origin.origin + '/api/settings/backups/automatic'));
    script = script.replace('__BACKUP_TOKEN__', JSON.stringify(config.token));
    await AuditLog.create({ actor: actor._id, action: 'database_backup_setup_downloaded', targetType: 'database_backup', targetId: randomUUID(), reason: 'Private Google Drive weekly backup setup downloaded.' });
    res.set('Content-Type', 'text/plain; charset=utf-8');
    res.set('Content-Disposition', 'attachment; filename="hospital-rx-weekly-backup.gs"');
    res.set('X-Content-Type-Options', 'nosniff');
    res.send(script);
  } catch { res.status(500).json({ message: 'Unable to prepare Google Drive setup. Try again.' }); }
}

export async function connectAutomaticBackup(req, res) {
  if (req.body && (typeof req.body !== 'object' || Array.isArray(req.body) || Object.keys(req.body).length)) return res.status(400).json({ message: 'Invalid automatic backup request.' });
  try {
    await AutomaticBackup.findByIdAndUpdate('weekly', { $set: { connectedAt: new Date() } }, { upsert: true, runValidators: true });
    res.json({ connected: true });
  } catch { res.status(503).json({ message: 'Unable to connect weekly backup.' }); }
}

export async function prepareAutomaticBackup(req, res) {
  if (req.body && (typeof req.body !== 'object' || Array.isArray(req.body) || Object.keys(req.body).length)) return res.status(400).json({ message: 'Invalid automatic backup request.' });
  const runId = randomUUID();
  try {
    const state = await AutomaticBackup.findById('weekly');
    if (!state?.connectedAt) return res.status(409).json({ message: 'Connect Google Drive first.' });
    const now = new Date();
    if (state.lastStoredAt && state.nextRunAt > now) return res.status(204).end();
    const reserved = await AutomaticBackup.findOneAndUpdate({ _id: 'weekly', leaseUntil: { $lte: now },
      $or: [{ nextRunAt: null }, { nextRunAt: { $lte: now } }] },
      { $set: { runId, leaseUntil: new Date(now.getTime() + 5 * 60000), lastPreparedAt: null } }, { new: true });
    if (!reserved) return res.status(409).json({ message: 'Another backup is being prepared. Try again later.' });
    const owner = await User.findOne({ role: 'hospital_admin', isActive: { $ne: false }, deletedAt: null }).sort({ createdAt: 1 });
    if (!owner) throw new Error('No active backup administrator');
    const backup = await createDatabaseBackup(mongoose.connection.db, mongoose.connection.getClient(), req.automaticBackup.password);
    await AuditLog.create({ actor: owner._id, action: 'database_backup_automatic_prepared', targetType: 'database_backup', targetId: runId, reason: 'Automatic weekly encrypted export for Google Drive.' });
    await AutomaticBackup.updateOne({ _id: 'weekly', runId }, { $set: { lastPreparedAt: new Date(backup.createdAt), lastError: '' } });
    res.set('Content-Type', 'application/octet-stream');
    res.set('Content-Disposition', 'attachment; filename="hospital-rx-weekly-' + backup.createdAt.replaceAll(':', '-') + '.hrxbackup"');
    res.set('X-Backup-Run-Id', runId);
    res.set('X-Content-Type-Options', 'nosniff');
    res.send(backup.buffer);
  } catch {
    await AutomaticBackup.updateOne({ _id: 'weekly', runId }, { $set: { leaseUntil: new Date(0), lastError: 'prepare_failed' } });
    res.status(503).json({ message: 'Automatic backup preparation failed.' });
  }
}

export async function acknowledgeAutomaticBackup(req, res) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(field => !['runId', 'fileId'].includes(field))
    || typeof body.runId !== 'string' || !validator.isUUID(body.runId, 4) || typeof body.fileId !== 'string' || !/^[a-zA-Z0-9_-]{10,200}$/.test(body.fileId)) return res.status(400).json({ message: 'Invalid automatic backup request.' });
  try {
    const now = new Date();
    const state = await AutomaticBackup.findOneAndUpdate({ _id: 'weekly', runId: body.runId, lastPreparedAt: { $ne: null }, driveFileId: { $ne: body.fileId } },
      { $set: { lastStoredAt: now, driveFileId: body.fileId, nextRunAt: nextWeeklyBackup(now), leaseUntil: new Date(0), lastError: '' } }, { new: true });
    if (!state && !await AutomaticBackup.exists({ _id: 'weekly', runId: body.runId, driveFileId: body.fileId, lastStoredAt: { $ne: null } })) return res.status(409).json({ message: 'Backup receipt does not match the current run.' });
    res.json({ saved: true });
  } catch { res.status(503).json({ message: 'Unable to record the Google Drive backup.' }); }
}
