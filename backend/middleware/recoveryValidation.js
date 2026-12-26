import validator from 'validator';
import { rateLimit } from 'express-rate-limit';

export const forgotPasswordLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5,
  standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many recovery requests. Try again in 15 minutes.' } });
export const resetPasswordLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10,
  standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many recovery requests. Try again in 15 minutes.' } });

export function validateRecovery(action) {
  return (req, res, next) => {
    const body = req.body;
    if (Object.keys(req.query).length || !body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ message: 'Invalid password recovery request.' });
    const fields = action === 'forgot' ? ['email', 'language'] : ['token', 'newPassword'];
    for (const field of Object.keys(body)) if (!fields.includes(field)) return res.status(400).json({ message: 'Invalid password recovery request.' });
    if (action === 'forgot') {
      if (typeof body.email !== 'string' || body.email.length > 254 || !validator.isEmail(body.email.trim())
        || (body.language !== undefined && !['en', 'ps', 'fa'].includes(body.language))) return res.status(400).json({ message: 'Enter a valid email address.' });
    } else {
      if (typeof body.token !== 'string' || !/^[a-f0-9]{64}$/.test(body.token)) return res.status(400).json({ message: 'This reset link is invalid or expired. Request a new link.' });
      if (typeof body.newPassword !== 'string' || !validator.isLength(body.newPassword, { min: 12 }) || !validator.isByteLength(body.newPassword, { max: 72 })) {
        return res.status(400).json({ message: 'Password must have at least 12 characters and at most 72 UTF-8 bytes' });
      }
    }
    next();
  };
}
