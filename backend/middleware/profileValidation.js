import validator from 'validator';
import { rateLimit } from 'express-rate-limit';

export const profileAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20,
  keyGenerator: req => String(req.user._id),
  standardHeaders: 'draft-8', legacyHeaders: false,
  message: { message: 'Too many account changes. Try again in 15 minutes.' },
});

// یوازې JPEG/PNG data URLs منو؛ SVG او بهرني URL نه ذخیره کوو.
export function validAvatar(value) {
  if (value === '') return true;
  if (typeof value !== 'string' || value.length > 110000) return false;
  const match = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length < 32 || bytes.length > 80 * 1024 || bytes.toString('base64') !== match[2]) return false;
  if (match[1] === 'png') return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && bytes.toString('ascii', 12, 16) === 'IHDR' && bytes.readUInt32BE(16) > 0 && bytes.readUInt32BE(16) <= 512 && bytes.readUInt32BE(20) > 0 && bytes.readUInt32BE(20) <= 512;
  return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 && bytes[bytes.length - 2] === 255 && bytes[bytes.length - 1] === 217;
}

export function validateProfileAction(action) {
  return (req, res, next) => {
    const body = req.body;
    if (Object.keys(req.query).length || !body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ message: 'Invalid account details.' });
    let allowed = ['version', 'password'];
    if (action === 'profile') allowed = [...allowed, 'name', 'lastName', 'phone', 'address', 'email', 'avatar'];
    if (action === 'password') allowed.push('newPassword');
    if (action === 'password' && !req.params.id) allowed.push('challenge', 'otp');
    if (action === 'otp') allowed.push('language');
    if (req.params.id) allowed.push('reason');
    for (const field of Object.keys(body)) {
      if (!allowed.includes(field)) return res.status(400).json({ message: 'Invalid account details.' });
    }
    if (!Number.isSafeInteger(body.version) || body.version < 0 || body.version >= Number.MAX_SAFE_INTEGER || typeof body.password !== 'string' || !validator.isByteLength(body.password, { min: 1, max: 72 })) return res.status(400).json({ message: 'Invalid account details.' });
    if (req.params.id && !plain(body.reason, 2, 500)) return res.status(400).json({ message: 'Enter a reason with 2 to 500 plain-text characters.' });
    if (action === 'otp' && body.language !== undefined && !['en', 'ps', 'fa'].includes(body.language)) return res.status(400).json({ message: 'Invalid account details.' });
    if (action === 'password' && !req.params.id && (typeof body.challenge !== 'string' || !/^[a-f0-9]{64}$/.test(body.challenge) || typeof body.otp !== 'string' || !/^[0-9]{6}$/.test(body.otp))) return res.status(400).json({ message: 'Enter the six-digit code provided by the hospital administrator.' });
    if (action === 'password' && (typeof body.newPassword !== 'string' || !validator.isLength(body.newPassword, { min: 12 }) || !validator.isByteLength(body.newPassword, { max: 72 }))) return res.status(400).json({ message: 'Password must have at least 12 characters and at most 72 UTF-8 bytes' });
    if (action === 'profile') {
      if (!plain(body.name, 2, 100) || !plain(body.lastName, 0, 100) || !plain(body.address, 0, 300) || typeof body.email !== 'string' || body.email.length > 254 || !validator.isEmail(body.email.trim()) || typeof body.phone !== 'string' || (body.phone !== '' && !/^\+?[0-9]{7,15}$/.test(body.phone)) || !validAvatar(body.avatar)) return res.status(400).json({ message: 'Check the profile fields and image.' });
    }
    next();
  };
}
function plain(value, min, max) {
  return typeof value === 'string' && value.trim().length <= max && validator.isLength(value.trim(), { min, max }) && !/[<>\u0000-\u001f\u007f]/u.test(value);
}
