import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import AuthSession, { sessionIdleMs } from '../models/AuthSession.js';
import { createDatabaseBackup, backupLimits } from '../services/databaseBackup.js';
import AutomaticBackup from '../models/AutomaticBackup.js';
import { automaticBackupConfig } from './automaticBackupController.js';

let preparing = false;

export async function getBackupStatus(req, res) {
  try {
    const latest = await AuditLog.findOne({ action: 'database_backup_prepared' }).sort({ at: -1 }).select('at -_id').lean();
    const weekly = await AutomaticBackup.findById('weekly').lean();
    res.json({ lastPreparedAt: latest?.at || null, maxMiB: backupLimits.maxBytes / 1024 / 1024,
      maxRecords: backupLimits.maxRecords, automatic: Boolean(automaticBackupConfig() && weekly?.connectedAt),
      automaticConfigured: Boolean(automaticBackupConfig()), lastAutomaticStoredAt: weekly?.lastStoredAt || null,
      nextAutomaticAt: weekly?.nextRunAt || null, automaticError: weekly?.lastError || '', driveFileId: weekly?.driveFileId || '' });
  } catch { res.status(500).json({ message: 'Unable to load backup status. Try again.' }); }
}

export async function downloadBackup(req, res) {
  if (preparing) return res.status(409).json({ message: 'Another backup is being prepared. Try again later.' });
  preparing = true;
  try {
    const actor = await User.findById(req.user._id).select('+password');
    if (!actor || actor.role !== 'hospital_admin' || actor.isActive === false || actor.deletedAt
      || actor.authVersion !== req.user.authVersion) return res.status(403).json({ message: 'Backup access is no longer available.' });
    if (!await bcrypt.compare(req.body.password, actor.password)) return res.status(403).json({ message: 'Your current password is incorrect.' });
    const backup = await createDatabaseBackup(mongoose.connection.db, mongoose.connection.getClient(), req.body.backupPassword);
    const stillAllowed = await User.exists({ _id: actor._id, role: 'hospital_admin', isActive: true, deletedAt: null, authVersion: actor.authVersion });
    const sessionActive = await AuthSession.exists({ _id: req.authSession._id, revokedAt: null, expiresAt: { $gt: new Date() },
      $or: [{ lastActivityAt: { $gt: new Date(Date.now() - sessionIdleMs) } },
        { lastActivityAt: { $exists: false }, createdAt: { $gt: new Date(Date.now() - sessionIdleMs) } }] });
    if (!stillAllowed || !sessionActive) return res.status(403).json({ message: 'Backup access is no longer available.' });
    // Audit ناکام شي، شخصي بیک‌اپ نه خپروو؛ پاسورډونه پکې نه ثبتوو.
    await AuditLog.create({ actor: actor._id, action: 'database_backup_prepared', targetType: 'database_backup',
      targetId: randomUUID(), reason: req.body.reason.trim() });
    res.set('Content-Type', 'application/octet-stream');
    res.set('Content-Disposition', 'attachment; filename="hospital-rx-' + backup.createdAt.replaceAll(':', '-') + '.hrxbackup"');
    res.set('X-Content-Type-Options', 'nosniff');
    res.send(backup.buffer);
  } catch (error) {
    res.status(error.status || 500).json({ message: error.status ? error.message : 'Unable to prepare a consistent, audited backup. Try again.' });
  } finally { preparing = false; }
}
