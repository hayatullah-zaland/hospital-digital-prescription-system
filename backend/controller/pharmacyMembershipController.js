import Pharmacy from '../models/Pharmacy.js';
import User from '../models/User.js';
import { pharmacyView, pharmacyError, recordPharmacyChange } from './pharmacyController.js';

function membershipView(member) {
  return { _id: member._id, user: member.user, role: member.role, isActive: member.isActive,
    grantedBy: member.grantedBy, grantedAt: member.grantedAt,
    revokedBy: member.revokedBy, revokedAt: member.revokedAt };
}

export async function getPharmacyMemberships(req, res) {
  try {
    const pharmacy = await Pharmacy.findById(req.params.id).select('+memberships').lean();
    if (!pharmacy) return res.status(404).json({ message: 'Pharmacy not found' });
    const { page, limit, skip, active } = req.membershipQuery;
    const members = [];
    for (const member of pharmacy.memberships || []) {
      if (active === 'true' && !member.isActive) continue;
      if (active === 'false' && member.isActive) continue;
      members.push(membershipView(member));
    }
    res.json({ pharmacyId: pharmacy._id, version: pharmacy.version, memberships: members.slice(skip, skip + limit),
      pagination: { page, limit, total: members.length, totalPages: Math.ceil(members.length / limit) } });
  } catch (error) { pharmacyError(res, error); }
}

export async function grantPharmacyMembership(req, res) {
  try {
    const pharmacy = await Pharmacy.findById(req.params.id).select('+memberships +history');
    if (!pharmacy) return res.status(404).json({ message: 'Pharmacy not found' });
    if (pharmacy.version !== req.body.version) return res.status(409).json({ message: 'Pharmacy changed. Reload its current version' });
    if (pharmacy.approvalStatus !== 'approved' || !pharmacy.isActive) return res.status(409).json({ message: 'Approve and activate the pharmacy before granting membership' });
    const user = await User.findById(req.body.userId).select('role').lean();
    if (!user) return res.status(404).json({ message: 'Pharmacist user not found' });
    let expectedRole = 'hospital_pharmacist';
    if (pharmacy.type === 'external') expectedRole = 'external_pharmacist';
    if (user.role !== expectedRole) return res.status(400).json({ message: 'The pharmacist role must match the pharmacy type' });
    let membership;
    for (const member of pharmacy.memberships) {
      if (member.user.equals(user._id)) { membership = member; break; }
    }
    if (membership && membership.isActive) return res.status(409).json({ message: 'This user already has an active membership' });
    let before = 'absent';
    if (membership) {
      // بیا اجازه هماغه ID ساتي؛ پخوانی grant/revoke په history کې پاتې دی.
      before = 'revoked';
      membership.role = user.role;
      membership.isActive = true;
      membership.grantedBy = req.user._id;
      membership.grantedAt = new Date();
      membership.revokedBy = null;
      membership.revokedAt = null;
    } else {
      if (pharmacy.memberships.length >= 50) return res.status(409).json({ message: 'A pharmacy may have at most 50 distinct member accounts' });
      pharmacy.memberships.push({ user: user._id, role: user.role, grantedBy: req.user._id });
      membership = pharmacy.memberships[pharmacy.memberships.length - 1];
    }
    recordPharmacyChange(pharmacy, req.user._id, 'pharmacy_member_granted', req.body.reason.trim(),
      [{ field: 'membershipStatus', before, after: 'active' }], membership);
    await pharmacy.save();
    res.status(201).json({ pharmacy: pharmacyView(pharmacy), membership: membershipView(membership) });
  } catch (error) { pharmacyError(res, error); }
}

export async function revokePharmacyMembership(req, res) {
  try {
    const pharmacy = await Pharmacy.findById(req.params.id).select('+memberships +history');
    if (!pharmacy) return res.status(404).json({ message: 'Pharmacy not found' });
    if (pharmacy.version !== req.body.version) return res.status(409).json({ message: 'Pharmacy changed. Reload its current version' });
    const membership = pharmacy.memberships.id(req.params.membershipId);
    if (!membership) return res.status(404).json({ message: 'Membership not found in this pharmacy' });
    if (!membership.isActive) return res.status(409).json({ message: 'Membership is already revoked' });
    membership.isActive = false;
    membership.revokedBy = req.user._id;
    membership.revokedAt = new Date();
    recordPharmacyChange(pharmacy, req.user._id, 'pharmacy_member_revoked', req.body.reason.trim(),
      [{ field: 'membershipStatus', before: 'active', after: 'revoked' }], membership);
    // غړیتوب، version او audit د registry د سمونونو په شان یو atomic save دي.
    await pharmacy.save();
    res.json({ pharmacy: pharmacyView(pharmacy), membership: membershipView(membership) });
  } catch (error) { pharmacyError(res, error); }
}
