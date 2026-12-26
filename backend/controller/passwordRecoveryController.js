import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import User from '../models/User.js';
import PasswordRecovery from '../models/PasswordRecovery.js';
import { recoveryEmailConfig, sendPasswordOtpEmail } from '../services/recoveryEmail.js';

const accepted = 'If an active account matches this email, a verification code will be sent to the hospital administrator. Contact the administrator to receive your code.';
const invalid = 'Verification code is incorrect, expired or exhausted. Request a new code.';
const dummyCodeHash = bcrypt.hash('000000', 12);
function fail(message, status = 400) { const error = new Error(message); error.status = status; throw error; }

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
    const code = String(randomInt(0, 1000000)).padStart(6, '0');
    // نامعلوم ایمیل ته هم هماغه hash کار کوو، څو وخت یې ډېر توپیر ونه کړي.
    const codeHash = await bcrypt.hash(code, 12);
    const user = await User.findOne({ email, isActive: { $ne: false }, deletedAt: null }).select('email authVersion');
    if (user) {
      // tokenHash د پخواني unique index نوم دی؛ اوس یوازې د غوښتنې داخلي پېژندنه ده.
      const hash = randomBytes(32).toString('hex');
      const now = new Date();
      try {
        // یوه دقیقه وقفه او یو فعال کوډ؛ هممهاله غوښتنې duplicate _id ردوي.
        await PasswordRecovery.findOneAndUpdate({ _id: user._id, requestedAt: { $lte: new Date(now.getTime() - 60000) } },
          { $set: { tokenHash: hash, codeHash, attempts: 0, email, recipient: config.recipient, authVersion: user.authVersion, requestedAt: now, expiresAt: new Date(now.getTime() + 5 * 60000), sent: false } },
          { upsert: true, runValidators: true });
        delivery = { userId: user._id, email, code, hash, language: req.body.language || 'en' };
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
    await sendPasswordOtpEmail(config, delivery.code, delivery.language, randomUUID(), delivery.email, 'recovery');
    await PasswordRecovery.updateOne({ _id: delivery.userId, tokenHash: delivery.hash }, { $set: { sent: true } });
  } catch {
    await PasswordRecovery.deleteOne({ _id: delivery.userId, tokenHash: delivery.hash });
    throw new Error('Recovery email failed.');
  }
}

export async function resetPassword(req, res) {
  let session;
  try {
    const config = recoveryEmailConfig();
    if (!config) fail('Email recovery is not configured. Contact the hospital administrator.', 503);
    // ناسمې هڅې له transaction بهر په DB کې شمېرل کېږي او بېرته نه کمېږي.
    const saved = await PasswordRecovery.findOneAndUpdate({ email: req.body.email.trim().toLowerCase(),
      recipient: config.recipient, codeHash: { $type: 'string' }, sent: true, expiresAt: { $gt: new Date() }, attempts: { $lt: 5 } },
      { $inc: { attempts: 1 } }, { new: true }).select('+codeHash +tokenHash');
    const matches = await bcrypt.compare(req.body.otp, saved?.codeHash || await dummyCodeHash);
    if (!saved || !matches) fail(invalid);
    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const request = await PasswordRecovery.findOne({ _id: saved._id, tokenHash: saved.tokenHash, sent: true, expiresAt: { $gt: new Date() } }).session(session);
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
      // پاسورډ، د کوډ مصرف او audit په یوه معامله کې خوندي کېږي.
      user.history.push({ actor: user._id, action: 'user_password_recovered', targetType: 'user', targetId: user.id,
        previousVersion, version: user.profileVersion, reason: 'Password recovered with an administrator email code.' });
      await user.save({ session });
      await PasswordRecovery.deleteOne({ _id: request._id, tokenHash: saved.tokenHash }, { session });
    }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
    res.json({ message: 'Password reset successful. Sign in with your new password.' });
  } catch (error) {
    res.status(error.status || 503).json({ message: error.status ? error.message : 'Password reset could not be confirmed. Try signing in before requesting another code.' });
  } finally { if (session) await session.endSession(); }
}
