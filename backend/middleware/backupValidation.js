import validator from 'validator';
import { validBackupPassword } from '../services/databaseBackup.js';

export function validateBackup(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ message: 'Invalid backup request.' });
  for (const field of Object.keys(body)) {
    if (!['password', 'backupPassword', 'reason'].includes(field)) return res.status(400).json({ message: 'Invalid backup request.' });
  }
  if (typeof body.password !== 'string' || !validator.isLength(body.password, { min: 1, max: 128 })) return res.status(400).json({ message: 'Enter your current password.' });
  if (!validBackupPassword(body.backupPassword)) return res.status(400).json({ message: 'Use a backup password of 16 to 128 characters.' });
  if (body.backupPassword === body.password) return res.status(400).json({ message: 'Use a backup password different from your account password.' });
  if (typeof body.reason !== 'string' || !validator.isLength(body.reason.trim(), { min: 2, max: 300 })
    || /[<>\u0000-\u001f\u007f]/u.test(body.reason)) return res.status(400).json({ message: 'Enter a plain-text backup reason of 2 to 300 characters.' });
  next();
}
