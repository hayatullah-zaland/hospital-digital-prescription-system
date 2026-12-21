import validator from 'validator';
import { rateLimit } from 'express-rate-limit';

export const chatbotLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20,
  keyGenerator: req => String(req.user._id),
  standardHeaders: 'draft-8', legacyHeaders: false,
  message: { code: 'rate_limit' },
});

export function validateChatbot(req, res, next) {
  const body = req.body;
  const invalid = () => res.status(400).json({ code: 'invalid_question' });
  if (!body || Array.isArray(body) || typeof body !== 'object') return invalid();
  for (const key of Object.keys(body)) {
    if (!['question', 'language', 'history'].includes(key)) return invalid();
  }
  if (typeof body.question !== 'string' || !validator.isLength(body.question.trim(), { min: 1, max: 500 }) || body.question.length > 1000) return invalid();
  if (!['en', 'ps', 'fa'].includes(body.language)) return invalid();
  if (body.history !== undefined) {
    if (!Array.isArray(body.history) || body.history.length > 6) return invalid();
    // یوازې محدودې پخوانۍ خبرې منو؛ د سیسټم لارښوونې نه منو.
    for (const entry of body.history) {
      if (!entry || !['user', 'assistant'].includes(entry.role) || typeof entry.text !== 'string') return invalid();
      if (!validator.isLength(entry.text, { min: 1, max: 2000 }) || Object.keys(entry).length !== 2) return invalid();
    }
  }
  next();
}
