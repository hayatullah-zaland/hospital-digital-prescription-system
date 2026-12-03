import validator from 'validator';

export function validatePharmacyId(req, res, next) {
  if (!validator.isMongoId(req.params.id)) return res.status(400).json({ message: 'Invalid pharmacy ID' });
  if (Object.keys(req.query).length > 0) return res.status(400).json({ message: 'Query parameters are not accepted here' });
  next();
}

export function validatePharmacyQuery(req, res, next) {
  for (const field of Object.keys(req.query)) {
    if (!['page', 'limit', 'search', 'type', 'approvalStatus'].includes(field) || typeof req.query[field] !== 'string') return res.status(400).json({ message: 'Invalid pharmacy query' });
  }
  const { page = '1', limit = '10', search = '', type, approvalStatus } = req.query;
  if (!validator.isInt(page, { min: 1, max: Number.MAX_SAFE_INTEGER, allow_leading_zeroes: false }) || !validator.isInt(limit, { min: 1, max: 50, allow_leading_zeroes: false })) return res.status(400).json({ message: 'Invalid pagination' });
  const pageNumber = Number(page);
  const pageSize = Number(limit);
  const skip = (pageNumber - 1) * pageSize;
  if (!Number.isSafeInteger(skip)) return res.status(400).json({ message: 'Page is too large' });
  if (!validator.isLength(search.trim(), { max: 100 }) || /[\u0000-\u001f\u007f]/u.test(search)) return res.status(400).json({ message: 'Invalid pharmacy search' });
  if (type !== undefined && !['hospital', 'external'].includes(type)) return res.status(400).json({ message: 'Invalid pharmacy type' });
  if ((req.user.role === 'hospital_pharmacist' && type === 'external') || (req.user.role === 'external_pharmacist' && type === 'hospital')) return res.status(403).json({ message: 'This pharmacy type is outside your pharmacist role' });
  if (approvalStatus !== undefined && !['pending', 'approved', 'suspended'].includes(approvalStatus)) return res.status(400).json({ message: 'Invalid approval status' });
  if (approvalStatus !== undefined && req.user.role !== 'hospital_admin') return res.status(403).json({ message: 'Approval status filtering is for administrators only' });
  req.pharmacyQuery = { page: pageNumber, limit: pageSize, skip, search: search.trim(), type, approvalStatus };
  next();
}

export function validatePharmacyInput(req, res, next) {
  if (Object.keys(req.query).length > 0) return res.status(400).json({ message: 'Query parameters are not accepted here' });
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ message: 'Send a JSON object' });
  const creating = req.method === 'POST' && !req.params.id;
  const editing = req.method === 'PATCH';
  let allowed = ['version', 'reason'];
  if (creating) allowed = ['code', 'name', 'type', 'address', 'phone', 'email', 'reason'];
  if (editing) allowed = ['name', 'address', 'phone', 'email', 'version', 'reason'];
  let hasEdit = false;
  for (const field of Object.keys(body)) {
    if (!allowed.includes(field)) return res.status(400).json({ message: 'Unknown pharmacy field' });
    if (['name', 'address', 'phone', 'email'].includes(field)) hasEdit = true;
  }
  if (!creating && (!Number.isSafeInteger(body.version) || body.version < 0 || body.version >= Number.MAX_SAFE_INTEGER)) return res.status(400).json({ message: 'Send the current numeric version' });
  if (editing && !hasEdit) return res.status(400).json({ message: 'Send a pharmacy contact field to change' });
  if (creating) {
    if (typeof body.code !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9-]{2,39}$/.test(body.code.trim())) return res.status(400).json({ message: 'Use a pharmacy code of 3 to 40 letters, numbers or hyphens' });
    if (!['hospital', 'external'].includes(body.type)) return res.status(400).json({ message: 'type must be hospital or external' });
  }
  const limits = { name: 100, address: 300, phone: 25, email: 100, reason: 500 };
  for (const field of ['name', 'address', 'phone', 'email', 'reason']) {
    if (body[field] === undefined && field !== 'reason' && !(creating && field === 'name')) continue;
    let min = 0;
    if (field === 'name' || field === 'reason') min = 2;
    if (typeof body[field] !== 'string' || body[field].trim().length > limits[field] || !validator.isLength(body[field].trim(), { min, max: limits[field] }) || /[<>\u0000-\u001f\u007f]/u.test(body[field])) return res.status(400).json({ message: 'Invalid plain-text ' + field });
  }
  if (body.email && body.email.trim() && !validator.isEmail(body.email.trim())) return res.status(400).json({ message: 'Invalid contact email' });
  if (body.phone && body.phone.trim() && !/^\+?\d{7,15}$/.test(body.phone.trim().replace(/[ ()-]/g, ''))) return res.status(400).json({ message: 'Use a phone number with 7 to 15 digits' });
  next();
}
