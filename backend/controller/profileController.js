import bcrypt from 'bcrypt';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import User from '../models/User.js';
import PasswordChangeOtp from '../models/PasswordChangeOtp.js';
import { recoveryEmailConfig, sendPasswordOtpEmail } from '../services/recoveryEmail.js';
import { workflowError, workflowFailure, workflowTransaction } from '../services/pharmacyWorkflow.js';

export function loginUser(user) {
  const result = { id: user.id, name: user.name, email: user.email, role: user.role };
  if (user.lastName) result.lastName = user.lastName;
  if (user.avatar) result.avatar = user.avatar;
  return result;
}
function profileUser(user) {
  return { ...loginUser(user), lastName: user.lastName || '', phone: user.phone || '', address: user.address || '', avatar: user.avatar || '', isActive: user.isActive, profileVersion: user.profileVersion || 0, createdAt: user.createdAt };
}
export async function getProfile(req, res) {
  try {
    if (Object.keys(req.query).length) return res.status(400).json({ message: 'Invalid account details.' });
    const user = await User.findOne({ _id: req.params.id || req.user._id, deletedAt: null }).select('+avatar');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user: profileUser(user) });
  } catch (error) { workflowError(res, error); }
}

async function confirmedActor(req) {
  const actor = await User.findById(req.user._id).select('+password');
  if (!actor || actor.deletedAt || actor.isActive === false || actor.authVersion !== req.user.authVersion) workflowFailure(401, 'Please signin again');
  if (!(await bcrypt.compare(req.body.password, actor.password))) workflowFailure(403, 'Your current password is incorrect.');
  return actor;
}
async function targetUser(req, session = null) {
  const user = await User.findOne({ _id: req.params.id || req.user._id, deletedAt: null }).select('+history +avatar +password').session(session);
  if (!user) workflowFailure(404, 'User not found');
  if ((user.profileVersion || 0) !== req.body.version) workflowFailure(409, 'Profile changed. Reload before trying again.');
  // له profile لوستلو وروسته پاسورډ بدل شوی وي، پخوانی تایید نه کاروو.
  if (user.id === String(req.user._id) && user.authVersion !== req.user.authVersion) workflowFailure(401, 'Please signin again');
  return user;
}
function recordChange(req, user, action) {
  const previousVersion = user.profileVersion || 0;
  user.profileVersion = previousVersion + 1;
  // انځور، پاسورډ، hash او شخصي متن audit ته نه نقلوو.
  user.history.push({ actor: req.user._id, action, targetType: 'user', targetId: user.id, reason: req.body.reason || '', previousVersion, version: user.profileVersion });
}
export async function updateProfile(req, res) {
  try {
    await confirmedActor(req);
    const user = await targetUser(req);
    const email = req.body.email.trim().toLowerCase();
    const emailChanged = user.email !== email;
    user.name = req.body.name.trim();
    user.lastName = req.body.lastName.trim();
    user.email = email;
    user.phone = req.body.phone;
    user.address = req.body.address.trim();
    user.avatar = req.body.avatar;
    if (emailChanged) user.authVersion += 1;
    recordChange(req, user, 'user_profile_updated');
    await user.save();
    res.json({ user: profileUser(user), signinRequired: emailChanged });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'This email is already registered' });
    workflowError(res, error);
  }
}
export async function requestPasswordOtp(req, res) {
  let challenge;
  try {
    const config = recoveryEmailConfig();
    if (!config) return res.status(503).json({ message: 'Email recovery is not configured. Contact the hospital administrator.' });
    await confirmedActor(req);
    const user = await targetUser(req);
    const code = String(randomInt(0, 1000000)).padStart(6, '0');
    challenge = randomBytes(32).toString('hex');
    const now = new Date();
    try {
      // نوی کوډ پخوانی باطلوي؛ تر یوې دقیقې مخکې بل کوډ نه لېږو.
      await PasswordChangeOtp.findOneAndUpdate({ _id: user._id, requestedAt: { $lte: new Date(now.getTime() - 60000) } },
        { $set: { challenge, codeHash: await bcrypt.hash(code, 12), email: user.email, recipient: config.recipient, authSession: req.authSession._id,
          authVersion: user.authVersion, profileVersion: user.profileVersion || 0, attempts: 0,
          requestedAt: now, expiresAt: new Date(now.getTime() + 5 * 60000), sent: false } }, { upsert: true, runValidators: true });
    } catch (error) {
      if (error.code === 11000) return res.status(429).json({ message: 'Wait one minute before requesting another verification code.' });
      throw error;
    }
    await sendPasswordOtpEmail(config, code, req.body.language || 'en', randomUUID(), user.email, 'change');
    const result = await PasswordChangeOtp.updateOne({ _id: user._id, challenge }, { $set: { sent: true } });
    if (result.matchedCount !== 1) workflowFailure(409, 'Request a new verification code.');
    res.json({ challenge, expiresIn: 300, resendAfter: 60 });
  } catch (error) {
    if (challenge) await PasswordChangeOtp.deleteOne({ _id: req.user._id, challenge });
    if (error.status) return workflowError(res, error);
    res.status(503).json({ message: 'Unable to send a verification code. Try again later.' });
  }
}

export async function changePassword(req, res) {
  try {
    await confirmedActor(req);
    if (!req.params.id) {
      const config = recoveryEmailConfig();
      if (!config) workflowFailure(503, 'Email recovery is not configured. Contact the hospital administrator.');
      // هڅه له transaction مخکې شمېرل کېږي؛ ناسم کوډ بېرته نه کمېږي.
      const otp = await PasswordChangeOtp.findOneAndUpdate({ _id: req.user._id, challenge: req.body.challenge, recipient: config.recipient,
        authSession: req.authSession._id, authVersion: req.user.authVersion, profileVersion: req.body.version,
        sent: true, expiresAt: { $gt: new Date() }, attempts: { $lt: 5 } }, { $inc: { attempts: 1 } }, { new: true }).select('+codeHash');
      if (!otp || !(await bcrypt.compare(req.body.otp, otp.codeHash))) workflowFailure(403, 'Verification code is incorrect, expired or exhausted. Request a new code.');
      const user = await workflowTransaction(async session => {
        const current = await targetUser(req, session);
        if (current.email !== otp.email || current.isActive === false) workflowFailure(409, 'Request a new verification code.');
        const consumed = await PasswordChangeOtp.findOneAndDelete({ _id: current._id, challenge: otp.challenge, sent: true, expiresAt: { $gt: new Date() } }, { session });
        if (!consumed) workflowFailure(403, 'Verification code is incorrect, expired or exhausted. Request a new code.');
        await savePassword(req, current, session);
        return current;
      });
      return res.json({ user: profileUser(user), signinRequired: true });
    }
    const user = await targetUser(req);
    if (user.id === String(req.user._id)) return res.status(400).json({ message: 'Use My account to change your own password.' });
    await savePassword(req, user);
    res.json({ user: profileUser(user), signinRequired: true });
  } catch (error) { workflowError(res, error); }
}
async function savePassword(req, user, session = null) {
  if (await bcrypt.compare(req.body.newPassword, user.password)) workflowFailure(400, 'Choose a password different from the current one.');
  user.password = await bcrypt.hash(req.body.newPassword, 12);
  user.authVersion += 1;
  recordChange(req, user, req.params.id ? 'user_password_reset' : 'user_password_changed');
  await user.save({ session });
}
export async function deleteUser(req, res) {
  try {
    await confirmedActor(req);
    const user = await targetUser(req);
    if (user.role === 'hospital_admin' || user.id === String(req.user._id)) return res.status(403).json({ message: 'Administrator accounts cannot be deleted.' });
    // حساب حذف نښه کوو؛ د نسخو او audit اړیکې نه ماتوو.
    user.deletedAt = new Date();
    user.isActive = false;
    user.authVersion += 1;
    user.avatar = '';
    recordChange(req, user, 'user_deleted');
    await user.save();
    res.json({ message: 'Account deleted. Historical records are preserved.' });
  } catch (error) { workflowError(res, error); }
}
