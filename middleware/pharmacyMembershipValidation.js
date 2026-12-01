import validator from 'validator';

export function validateMembershipInput(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ message: 'Send a JSON object' });
  const revoking = req.params.membershipId !== undefined;
  if (revoking && !validator.isMongoId(req.params.membershipId)) return res.status(400).json({ message: 'Invalid membership ID' });
  let allowed = ['version', 'reason', 'userId'];
  if (revoking) allowed = ['version', 'reason'];
  for (const field of Object.keys(body)) {
    if (!allowed.includes(field)) return res.status(400).json({ message: 'Unknown membership field' });
  }
  if (!revoking && (typeof body.userId !== 'string' || !validator.isMongoId(body.userId))) return res.status(400).json({ message: 'Send a pharmacist user ID' });
  if (!Number.isSafeInteger(body.version) || body.version < 0 || body.version >= Number.MAX_SAFE_INTEGER) return res.status(400).json({ message: 'Send the current pharmacy version' });
  if (typeof body.reason !== 'string' || body.reason.trim().length > 500 || !validator.isLength(body.reason.trim(), { min: 2, max: 500 }) || /[<>\u0000-\u001f\u007f]/u.test(body.reason)) return res.status(400).json({ message: 'Send a plain-text reason of 2 to 500 characters' });
  next();
}

export function validateMembershipQuery(req, res, next) {
  if (!validator.isMongoId(req.params.id)) return res.status(400).json({ message: 'Invalid pharmacy ID' });
  for (const field of Object.keys(req.query)) {
    if (!['page', 'limit', 'active'].includes(field) || typeof req.query[field] !== 'string') return res.status(400).json({ message: 'Invalid membership query' });
  }
  const { page = '1', limit = '10', active = 'all' } = req.query;
  if (!validator.isInt(page, { min: 1, max: Number.MAX_SAFE_INTEGER, allow_leading_zeroes: false }) || !validator.isInt(limit, { min: 1, max: 50, allow_leading_zeroes: false })) return res.status(400).json({ message: 'Invalid pagination' });
  const pageNumber = Number(page);
  const pageSize = Number(limit);
  const skip = (pageNumber - 1) * pageSize;
  if (!Number.isSafeInteger(skip) || !['all', 'true', 'false'].includes(active)) return res.status(400).json({ message: 'Invalid membership page or active filter' });
  req.membershipQuery = { page: pageNumber, limit: pageSize, skip, active };
  next();
}
