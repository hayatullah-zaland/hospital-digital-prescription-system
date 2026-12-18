import validator from 'validator';

export function validateMessage(req, res, next) {
  const body = req.body;
  if (Object.keys(req.query).length || !body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ message: 'Invalid message input' });
  for (const key of Object.keys(body)) {
    if (!['recipientId', 'subject', 'body', 'requestId'].includes(key)) return res.status(400).json({ message: 'Invalid message input' });
  }
  if (typeof body.recipientId !== 'string' || !validator.isMongoId(body.recipientId) || typeof body.requestId !== 'string' || !validator.isUUID(body.requestId, 4)) return res.status(400).json({ message: 'Invalid message input' });
  for (const field of ['subject', 'body']) {
    let max = 100;
    if (field === 'body') max = 2000;
    if (typeof body[field] !== 'string' || !validator.isLength(body[field].trim(), { min: 2, max }) || /[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(body[field])) return res.status(400).json({ message: 'Invalid message input' });
  }
  next();
}

export function validateMessageQuery(req, res, next) {
  for (const key of Object.keys(req.query)) {
    if (!['page', 'box', 'search', 'unread'].includes(key) || typeof req.query[key] !== 'string') return res.status(400).json({ message: 'Invalid message query' });
  }
  const { page = '1', box = 'inbox', search = '', unread = 'false' } = req.query;
  if (!validator.isInt(page, { min: 1, max: 100000, allow_leading_zeroes: false }) || !['inbox', 'sent'].includes(box) || !['true', 'false'].includes(unread) || search.length > 100) return res.status(400).json({ message: 'Invalid message query' });
  req.messageList = { page: Number(page), box, search: search.trim(), unread };
  next();
}

export function validateMessageId(req, res, next) {
  if (!validator.isMongoId(req.params.id) || Object.keys(req.query).length) return res.status(400).json({ message: 'Invalid message input' });
  if (req.method === 'PATCH' && req.body !== undefined && (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) || Object.keys(req.body).length)) return res.status(400).json({ message: 'Invalid message input' });
  next();
}
