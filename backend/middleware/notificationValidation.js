import validator from 'validator';

export function validateNotificationInput(req, res, next) {
  if (Object.keys(req.query).length > 0) return res.status(400).json({ message: 'Query parameters are not accepted' });
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ message: 'Send a JSON object' });
  const allowed = ['recipientId', 'title', 'message', 'requestId'];
  for (const field of Object.keys(body)) {
    if (!allowed.includes(field)) return res.status(400).json({ message: 'Unknown notification field' });
  }
  if (typeof body.recipientId !== 'string' || !validator.isMongoId(body.recipientId)) return res.status(400).json({ message: 'Invalid recipient ID' });
  if (typeof body.requestId !== 'string' || !validator.isUUID(body.requestId, 4)) return res.status(400).json({ message: 'Send a UUID v4 requestId' });
  for (const field of ['title', 'message']) {
    let max = 100;
    if (field === 'message') max = 500;
    if (typeof body[field] !== 'string' || body[field].trim().length > max || !validator.isLength(body[field].trim(), { min: 2, max })) {
      return res.status(400).json({ message: 'Invalid notification ' + field });
    }
    // د خبرتیا متن plain text دی؛ HTML او control characters نه منو.
    if (/[<>\u0000-\u001f\u007f]/u.test(body[field])) return res.status(400).json({ message: 'Use plain text without HTML or control characters' });
  }
  next();
}

export function validateNotificationQuery(req, res, next) {
  for (const field of Object.keys(req.query)) {
    if (!['page', 'limit', 'read'].includes(field) || typeof req.query[field] !== 'string') return res.status(400).json({ message: 'Invalid notification query' });
  }
  const { page = '1', limit = '10', read } = req.query;
  if (!validator.isInt(page, { min: 1, max: Number.MAX_SAFE_INTEGER, allow_leading_zeroes: false }) || !validator.isInt(limit, { min: 1, max: 50, allow_leading_zeroes: false })) {
    return res.status(400).json({ message: 'Invalid pagination' });
  }
  const pageNumber = Number(page);
  const pageSize = Number(limit);
  const skip = (pageNumber - 1) * pageSize;
  if (!Number.isSafeInteger(skip)) return res.status(400).json({ message: 'Page is too large' });
  if (read !== undefined && read !== 'true' && read !== 'false') return res.status(400).json({ message: 'read must be true or false' });
  req.notificationList = { page: pageNumber, limit: pageSize, skip, read };
  next();
}

export function validateNotificationId(req, res, next) {
  if (!validator.isMongoId(req.params.id)) return res.status(400).json({ message: 'Invalid notification ID' });
  if (Object.keys(req.query).length > 0) return res.status(400).json({ message: 'Query parameters are not accepted' });
  if (req.method === 'PATCH' && req.body !== undefined && (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) || Object.keys(req.body).length > 0)) {
    return res.status(400).json({ message: 'Send no body or an empty JSON object' });
  }
  next();
}
