import validator from 'validator';

export function workflowPage(req, res, next) {
  for (const field of Object.keys(req.query)) {
    if (!['page', 'limit', 'pharmacyId', 'status'].includes(field) || typeof req.query[field] !== 'string') return res.status(400).json({ message: 'Invalid list query' });
  }
  const { page = '1', limit = '10', pharmacyId, status } = req.query;
  if (!validator.isInt(page, { min: 1, max: 1000000 }) || !validator.isInt(limit, { min: 1, max: 50 })) return res.status(400).json({ message: 'Use page >= 1 and limit 1 to 50' });
  if (pharmacyId !== undefined && !validator.isMongoId(pharmacyId)) return res.status(400).json({ message: 'Invalid pharmacy ID' });
  if (status !== undefined && !['queued', 'received', 'accepted', 'rejected', 'partially_dispensed', 'dispensed', 'cancelled'].includes(status)) return res.status(400).json({ message: 'Invalid transmission status' });
  req.workflowPage = { page: Number(page), limit: Number(limit), skip: (Number(page) - 1) * Number(limit) };
  next();
}

export function workflowId(req, res, next) {
  if (!validator.isMongoId(req.params.id)) return res.status(400).json({ message: 'Invalid record ID' });
  next();
}

export function workflowBody(allowed, required = []) {
  return (req, res, next) => {
    const body = req.body;
    if (Object.keys(req.query).length || !body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ message: 'Send a JSON object without queries' });
    for (const field of Object.keys(body)) {
      if (!allowed.includes(field)) return res.status(400).json({ message: 'Unknown workflow field' });
    }
    for (const field of required) {
      if (body[field] === undefined) return res.status(400).json({ message: field + ' is required' });
    }
    for (const field of ['userId', 'pharmacyId', 'medicineId', 'batchId', 'replacementId', 'appointmentId']) {
      if (body[field] !== undefined && (typeof body[field] !== 'string' || !validator.isMongoId(body[field]))) return res.status(400).json({ message: 'Invalid ' + field });
    }
    if (body.requestId !== undefined && (typeof body.requestId !== 'string' || !validator.isUUID(body.requestId, '4'))) return res.status(400).json({ message: 'Use a UUID v4 requestId' });
    if (body.version !== undefined && (!Number.isSafeInteger(body.version) || body.version < 0 || body.version >= Number.MAX_SAFE_INTEGER)) return res.status(400).json({ message: 'Invalid current version' });
    for (const field of ['reason', 'batchNumber']) {
      const max = field === 'reason' ? 500 : 80;
      if (body[field] !== undefined && (typeof body[field] !== 'string' || !validator.isLength(body[field].trim(), { min: 2, max }) || /[<>\u0000-\u001f\u007f]/u.test(body[field]))) return res.status(400).json({ message: 'Invalid plain-text ' + field });
    }
    next();
  };
}
