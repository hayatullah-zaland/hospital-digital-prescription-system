import bcrypt from 'bcrypt';
import validator from 'validator';
import User from '../models/User.js';
import AuthSession, { sessionIdleMs } from '../models/AuthSession.js';
import { workflowError } from '../services/pharmacyWorkflow.js';

export async function listUsers(req, res) {
  try {
    const { page, limit, skip } = req.workflowPage;
    const users = await User.find({ deletedAt: null }).select('name lastName email role isActive authVersion profileVersion createdAt').sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean();
    const total = await User.countDocuments({ deletedAt: null });
    res.json({ users, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) { workflowError(res, error); }
}

export async function changeUserStatus(req, res) {
  const body = req.body;
  if (typeof body.isActive !== 'boolean' || typeof body.password !== 'string' || !validator.isByteLength(body.password, { min: 1, max: 72 })) return res.status(400).json({ message: 'Send isActive and confirm your current password' });
  try {
    const actor = await User.findById(req.user._id).select('+password');
    if (!actor || !(await bcrypt.compare(body.password, actor.password))) return res.status(401).json({ message: 'Approval password is incorrect' });
    const user = await User.findOne({ _id: req.params.id, deletedAt: null }).select('+history');
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'hospital_admin') return res.status(403).json({ message: 'Administrator accounts cannot be disabled through this endpoint' });
    if (user.authVersion !== body.version) return res.status(409).json({ message: 'Reload the current user authVersion' });
    if (user.isActive === body.isActive) return res.status(409).json({ message: 'User already has this status' });
    const previousVersion = user.authVersion;
    const before = String(user.isActive);
    user.isActive = body.isActive;
    // بیا فعالول پخواني tokens نه راژوندي کوي؛ هر بدلون نوې authVersion لري.
    user.authVersion += 1;
    user.history.push({ actor: req.user._id, action: 'user_status_changed', targetType: 'user', targetId: user.id, reason: body.reason.trim(), previousVersion, version: user.authVersion, changes: [{ field: 'isActive', before, after: String(user.isActive) }] });
    await user.save();
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive, authVersion: user.authVersion } });
  } catch (error) { workflowError(res, error); }
}

export async function listMySessions(req, res) {
  try {
    const { page, limit, skip } = req.workflowPage;
    const filter = { user: req.user._id, authVersion: req.user.authVersion, revokedAt: null, expiresAt: { $gt: new Date() } };
    const cutoff = new Date(Date.now() - sessionIdleMs);
    filter.$and = [{ $or: [
      { lastActivityAt: { $gt: cutoff } },
      { lastActivityAt: { $exists: false }, createdAt: { $gt: cutoff } },
    ] }];
    if (req.user.authVersion === 0) {
      delete filter.authVersion;
      filter.$or = [{ authVersion: 0 }, { authVersion: { $exists: false } }];
    }
    const sessions = await AuthSession.find(filter).select('_id createdAt lastActivityAt expiresAt').sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean();
    for (const session of sessions) {
      session.expiresAt = new Date(Math.min(session.expiresAt.getTime(), (session.lastActivityAt || session.createdAt).getTime() + sessionIdleMs));
    }
    const total = await AuthSession.countDocuments(filter);
    res.json({ sessions, currentSessionId: req.authSession._id, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) { workflowError(res, error); }
}

export async function revokeMySession(req, res) {
  try {
    const session = await AuthSession.findOneAndUpdate({ _id: req.params.id, user: req.user._id, revokedAt: null }, { $set: { revokedAt: new Date() } }, { new: true });
    if (!session) {
      if (!(await AuthSession.exists({ _id: req.params.id, user: req.user._id }))) return res.status(404).json({ message: 'Your session not found' });
    }
    res.json({ message: 'Session revoked' });
  } catch (error) { workflowError(res, error); }
}
