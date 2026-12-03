import Pharmacy from '../models/Pharmacy.js';

export function pharmacyView(pharmacy) {
  return {
    _id: pharmacy._id, code: pharmacy.code, name: pharmacy.name, type: pharmacy.type,
    address: pharmacy.address, phone: pharmacy.phone, email: pharmacy.email,
    approvalStatus: pharmacy.approvalStatus, isActive: pharmacy.isActive,
    version: pharmacy.version, mode: pharmacy.mode, notice: pharmacy.notice,
    createdAt: pharmacy.createdAt, updatedAt: pharmacy.updatedAt,
  };
}

export function pharmacyError(res, error) {
  if (error.code === 11000) return res.status(409).json({ message: 'This pharmacy code already exists' });
  if (error.name === 'VersionError') return res.status(409).json({ message: 'Pharmacy changed. Reload its current version' });
  if (error.name === 'ValidationError') return res.status(400).json({ message: 'Invalid pharmacy details' });
  return res.status(500).json({ message: 'Unable to process the pharmacy request. Please try again' });
}

// دا کوچنی ګډ ګام د هر اداري سمون لپاره version او audit یوځای زیاتوي.
export function recordPharmacyChange(pharmacy, actor, action, reason, changes, membership) {
  const event = { actor, action, targetType: 'pharmacy', targetId: String(pharmacy._id),
    at: new Date(), reason, previousVersion: pharmacy.version, version: pharmacy.version + 1,
    mode: 'simulated', changes };
  if (membership) { event.memberUser = membership.user; event.membershipId = membership._id; }
  pharmacy.history.push(event);
  pharmacy.version += 1;
  pharmacy.updatedBy = actor;
}

function pharmacyReadFilter(req) {
  const filter = { mode: 'simulated' };
  if (req.user.role !== 'hospital_admin') {
    filter.approvalStatus = 'approved';
    filter.isActive = true;
  }
  // Role یوازې بسنه نه کوي؛ فعال غړیتوب او د pharmacy مناسب ډول هم غواړي.
  if (req.user.role === 'hospital_pharmacist' || req.user.role === 'external_pharmacist') {
    filter.type = 'hospital';
    if (req.user.role === 'external_pharmacist') filter.type = 'external';
    filter.memberships = { $elemMatch: { user: req.user._id, role: req.user.role, isActive: true } };
  }
  return filter;
}

export async function createPharmacy(req, res) {
  try {
    await Pharmacy.init();
    const pharmacy = new Pharmacy({
      code: req.body.code.trim().toUpperCase(), name: req.body.name.trim(), type: req.body.type,
      createdBy: req.user._id, updatedBy: req.user._id,
    });
    if (req.body.address !== undefined) pharmacy.address = req.body.address.trim();
    if (req.body.phone !== undefined) pharmacy.phone = req.body.phone.trim();
    if (req.body.email !== undefined) pharmacy.email = req.body.email.trim();
    pharmacy.history.push({ actor: req.user._id, action: 'pharmacy_created', targetType: 'pharmacy',
      targetId: String(pharmacy._id), at: new Date(), reason: req.body.reason.trim(), version: 0, mode: 'simulated' });
    await pharmacy.save();
    res.status(201).json({ pharmacy: pharmacyView(pharmacy) });
  } catch (error) { pharmacyError(res, error); }
}

export async function getPharmacies(req, res) {
  try {
    const { page, limit, skip, search, type, approvalStatus } = req.pharmacyQuery;
    const filter = pharmacyReadFilter(req);
    if (type !== undefined) filter.type = type;
    if (approvalStatus !== undefined) filter.approvalStatus = approvalStatus;
    if (search) {
      const text = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [{ name: { $regex: text, $options: 'i' } }, { code: { $regex: text, $options: 'i' } }];
    }
    const pharmacies = await Pharmacy.find(filter).sort({ name: 1, _id: 1 }).skip(skip).limit(limit).lean();
    const total = await Pharmacy.countDocuments(filter);
    const views = [];
    for (const pharmacy of pharmacies) views.push(pharmacyView(pharmacy));
    res.json({ pharmacies: views, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) { pharmacyError(res, error); }
}

export async function getPharmacyById(req, res) {
  try {
    const filter = pharmacyReadFilter(req);
    filter._id = req.params.id;
    const pharmacy = await Pharmacy.findOne(filter).lean();
    if (!pharmacy) return res.status(404).json({ message: 'Pharmacy not found' });
    res.json({ pharmacy: pharmacyView(pharmacy) });
  } catch (error) { pharmacyError(res, error); }
}

export async function updatePharmacy(req, res) {
  try {
    const pharmacy = await Pharmacy.findById(req.params.id).select('+history');
    if (!pharmacy) return res.status(404).json({ message: 'Pharmacy not found' });
    if (pharmacy.version !== req.body.version) return res.status(409).json({ message: 'Pharmacy changed. Reload its current version' });
    const changes = [];
    for (const field of ['name', 'address', 'phone', 'email']) {
      if (req.body[field] !== undefined && req.body[field].trim() !== pharmacy[field]) {
        changes.push({ field, before: pharmacy[field], after: req.body[field].trim() });
      }
    }
    if (changes.length === 0) return res.status(400).json({ message: 'Send an actual pharmacy change' });
    if (req.body.name !== undefined) pharmacy.name = req.body.name.trim();
    if (req.body.address !== undefined) pharmacy.address = req.body.address.trim();
    if (req.body.phone !== undefined) pharmacy.phone = req.body.phone.trim();
    if (req.body.email !== undefined) pharmacy.email = req.body.email.trim();
    recordPharmacyChange(pharmacy, req.user._id, 'pharmacy_updated', req.body.reason.trim(), changes);
    await pharmacy.save();
    res.json({ pharmacy: pharmacyView(pharmacy) });
  } catch (error) { pharmacyError(res, error); }
}

async function changePharmacyApproval(req, res, approving) {
  try {
    const pharmacy = await Pharmacy.findById(req.params.id).select('+history');
    if (!pharmacy) return res.status(404).json({ message: 'Pharmacy not found' });
    if (pharmacy.version !== req.body.version) return res.status(409).json({ message: 'Pharmacy changed. Reload its current version' });
    let status = 'suspended';
    let action = 'pharmacy_suspended';
    if (approving) { status = 'approved'; action = 'pharmacy_approved'; }
    if (pharmacy.approvalStatus === status) return res.status(409).json({ message: 'Pharmacy already has this approval status' });
    if (!approving && pharmacy.approvalStatus !== 'approved') return res.status(409).json({ message: 'Only an approved pharmacy can be suspended' });
    const changes = [{ field: 'approvalStatus', before: pharmacy.approvalStatus, after: status },
      { field: 'isActive', before: String(pharmacy.isActive), after: String(approving) }];
    pharmacy.approvalStatus = status;
    pharmacy.isActive = approving;
    recordPharmacyChange(pharmacy, req.user._id, action, req.body.reason.trim(), changes);
    await pharmacy.save();
    res.json({ pharmacy: pharmacyView(pharmacy) });
  } catch (error) { pharmacyError(res, error); }
}

export function approvePharmacy(req, res) { return changePharmacyApproval(req, res, true); }
export function suspendPharmacy(req, res) { return changePharmacyApproval(req, res, false); }
