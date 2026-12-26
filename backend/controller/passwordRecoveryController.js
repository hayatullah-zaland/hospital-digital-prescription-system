import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import User from '../models/User.js';
import PasswordRecovery from '../models/PasswordRecovery.js';
import { recoveryEmailConfig, sendRecoveryEmail } from './recoveryEmail.js';

const accepted = 'If an active account matches this email, a reset link will be sent. Check your inbox and spam folder.';
const invalid = 'This reset link is invalid or expired. Request a new link.';
function fail(message, status = 400) { const error = new Error(message); error.status = status; throw error; }
function tokenHash(token) { return createHash('sha256').update(token).digest('hex'); }

export function getRecoveryStatus(req, res) {
  if (Object.keys(req.query).length) return res.status(400).json({ message: 'Invalid password recovery request.' });
  res.json({ enabled: Boolean(recoveryEmailConfig()) });
}

export async function forgotPassword(req, res) {
  const config = recoveryEmailConfig();
  if (!config) return res.status(503).json({ message: 'Email recovery is not configured. Contact the hospital administrator.' });
  const started = Date.now();
  let delivery;
  try {
    const email = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email, isActive: { $ne: false }, deletedAt: null }).select('email authVersion');
    if (user) {
      const token = randomBytes(32).toString('hex');
      const hash = tokenHash(token);
      const now = new Date();
      try {
        // یوه دقیقه وقفه او یو فعال لینک؛ هممهاله غوښتنې duplicate _id ردوي.
        await PasswordRecovery.findOneAndUpdate({ _id: user._id, requestedAt: { $lte: new Date(now.getTime() - 60000) } },
          { $set: { tokenHash: hash, email, authVersion: user.authVersion, requestedAt: now, expiresAt: new Date(now.getTime() + 15 * 60000), sent: false } },
          { upsert: true, runValidators: true });
        delivery = { userId: user._id, email, token, hash, language: req.body.language || 'en' };
      } catch (error) { if (error.code !== 11000) throw error; }
    }
    // د ایمیل ځنډ ځواب نه بدلوي؛ معلوم او نامعلوم حساب ته یو شان متن ورکوو.
    await pause(Math.max(0, 350 - (Date.now() - started)));
    res.status(202).json({ message: accepted });
    if (delivery) deliver(config, delivery).catch(() => console.warn('Password recovery email could not be completed. Check the email service configuration.'));
  } catch { res.status(503).json({ message: 'Password recovery is temporarily unavailable. Try again later.' }); }
}

async function deliver(config, delivery) {
  try {
    await sendRecoveryEmail(config, delivery.email, delivery.token, delivery.language, randomUUID());
    await PasswordRecovery.updateOne({ _id: delivery.userId, tokenHash: delivery.hash }, { $set: { sent: true } });
  } catch {
    await PasswordRecovery.deleteOne({ _id: delivery.userId, tokenHash: delivery.hash });
    throw new Error('Recovery email failed.');
  }
}

export async function resetPassword(req, res) {
  let session;
  try {
    session = await mongoose.startSession();
    const hash = tokenHash(req.body.token);
    await session.withTransaction(async () => {
      const request = await PasswordRecovery.findOne({ tokenHash: hash, sent: true, expiresAt: { $gt: new Date() } }).session(session);
      if (!request) fail(invalid);
      const filter = { _id: request._id, email: request.email, isActive: { $ne: false }, deletedAt: null };
      if (request.authVersion === 0) filter.$or = [{ authVersion: 0 }, { authVersion: { $exists: false } }];
      else filter.authVersion = request.authVersion;
      const user = await User.findOne(filter).select('+password +history').session(session);
      if (!user) fail(invalid);
      if (await bcrypt.compare(req.body.newPassword, user.password)) fail('Choose a password different from the current one.');
      const previousVersion = user.profileVersion || 0;
      user.password = await bcrypt.hash(req.body.newPassword, 12);
      user.authVersion += 1;
      user.profileVersion = previousVersion + 1;
      // پاسورډ، د لینک مصرف او audit په یوه معامله کې خوندي کېږي.
      user.history.push({ actor: user._id, action: 'user_password_recovered', targetType: 'user', targetId: user.id,
        previousVersion, version: user.profileVersion, reason: 'Password recovered through email verification.' });
      await user.save({ session });
      await PasswordRecovery.deleteOne({ _id: request._id, tokenHash: hash }, { session });
    }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
    res.json({ message: 'Password reset successful. Sign in with your new password.' });
  } catch (error) {
    res.status(error.status || 503).json({ message: error.status ? error.message : 'Password reset could not be confirmed. Try signing in before requesting another link.' });
  } finally { if (session) await session.endSession(); }
}
