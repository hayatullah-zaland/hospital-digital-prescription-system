import validator from 'validator';
import { messageRoles } from '../models/Message.js';

export function validateMessage(req, res, next) {
  const body = req.body;
  if (Object.keys(req.query).length || !body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ message: 'Invalid message input' });
  for (const key of Object.keys(body)) {
    if (!['recipientId', 'subject', 'body', 'requestId'].includes(key)) return res.status(400).json({ message: 'Invalid message input' });
  }
  if (typeof body.recipientId !== 'string' || !validator.isMongoId(body.recipientId) || typeof body.requestId !== 'string' || !validator.isUUID(body.requestId, 4)) return res.status(400).json({ message: 'Invalid message input' });
  for (const field of ['subject', 'body']) {
    let max = 100;
    let min = 2;
    if (field === 'body') max = 2000;
    if (field === 'body') min = 1;
    if (typeof body[field] !== 'string' || !validator.isLength(body[field].trim(), { min, max }) || /[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(body[field])) return res.status(400).json({ message: 'Invalid message input' });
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

export function validateConversation(req, res, next) {
  const allowed = req.path === '/updates' ? ['after'] : req.params.personId ? ['before'] : ['page', 'search', 'unread'];
  for (const key of Object.keys(req.query)) {
    if (!allowed.includes(key) || typeof req.query[key] !== 'string') return res.status(400).json({ message: 'Invalid message query' });
  }
  if (req.params.personId && (!validator.isMongoId(req.params.personId) || req.params.personId.toLowerCase() === String(req.user._id))) return res.status(400).json({ message: 'Invalid message input' });
  for (const key of ['before', 'after']) {
    if (req.query[key] !== undefined && !validator.isMongoId(req.query[key])) return res.status(400).json({ message: 'Invalid message query' });
  }
  if (req.query.page !== undefined && !validator.isInt(req.query.page, { min: 1, max: 100000, allow_leading_zeroes: false })) return res.status(400).json({ message: 'Invalid message query' });
  if (req.query.search?.length > 100) return res.status(400).json({ message: 'Invalid message query' });
  if (req.query.unread !== undefined && !['true', 'false'].includes(req.query.unread)) return res.status(400).json({ message: 'Invalid message query' });
  if (req.method === 'PATCH') {
    const body = req.body;
    if (Object.keys(req.query).length || !body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1 || typeof body.through !== 'string' || !validator.isMongoId(body.through)) return res.status(400).json({ message: 'Invalid message input' });
  }
  next();
}

export function validateContactQuery(req, res, next) {
  for (const key of Object.keys(req.query)) {
    if (!['page', 'search', 'role'].includes(key) || typeof req.query[key] !== 'string') return res.status(400).json({ message: 'Invalid message query' });
  }
  if (req.query.page !== undefined && !validator.isInt(req.query.page, { min: 1, max: 100000, allow_leading_zeroes: false })) return res.status(400).json({ message: 'Invalid message query' });
  if (req.query.search?.length > 100 || (req.query.role && !messageRoles.includes(req.query.role))) return res.status(400).json({ message: 'Invalid message query' });
  next();
}

export function validateMessagePresence(req, res, next) {
  if (Object.keys(req.query).length || (req.body !== undefined && (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) || Object.keys(req.body).length))) return res.status(400).json({ message: 'Invalid message input' });
  next();
}
