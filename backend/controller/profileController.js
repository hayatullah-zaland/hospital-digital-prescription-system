import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { workflowError, workflowFailure } from './pharmacyWorkflow.js';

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
async function targetUser(req) {
  const user = await User.findOne({ _id: req.params.id || req.user._id, deletedAt: null }).select('+history +avatar +password');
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
export async function changePassword(req, res) {
  try {
    await confirmedActor(req);
    const user = await targetUser(req);
    if (req.params.id && user.id === String(req.user._id)) return res.status(400).json({ message: 'Use My account to change your own password.' });
    if (await bcrypt.compare(req.body.newPassword, user.password)) return res.status(400).json({ message: 'Choose a password different from the current one.' });
    user.password = await bcrypt.hash(req.body.newPassword, 12);
    user.authVersion += 1;
    recordChange(req, user, req.params.id ? 'user_password_reset' : 'user_password_changed');
    await user.save();
    res.json({ user: profileUser(user), signinRequired: true });
  } catch (error) { workflowError(res, error); }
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
