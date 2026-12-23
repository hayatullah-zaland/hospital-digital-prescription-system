import validator from 'validator';
import { validAvatar } from './profileValidation.js';

export function validateSettingsQuery(req, res, next) {
  if (Object.keys(req.query).length > 0) return res.status(400).json({ message: 'Query parameters are not accepted' });
  next();
}

export function validateHospitalSettings(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ message: 'Send a JSON object' });
  const allowed = ['hospitalName', 'logo', 'address', 'phone', 'email', 'lowStockThreshold', 'expiryWarningDays', 'version', 'reason'];
  let hasSettings = false;
  for (const field of Object.keys(body)) {
    if (!allowed.includes(field)) return res.status(400).json({ message: 'Unknown settings field' });
    if (field !== 'version' && field !== 'reason') hasSettings = true;
  }
  if (!hasSettings || !Number.isSafeInteger(body.version) || body.version < 0 || body.version >= Number.MAX_SAFE_INTEGER) return res.status(400).json({ message: 'Send a settings field and the current numeric version' });
  if (body.logo !== undefined && !validAvatar(body.logo)) return res.status(400).json({ message: 'Choose a valid small PNG or JPEG hospital logo.' });
  for (const field of ['lowStockThreshold', 'expiryWarningDays']) {
    const max = field === 'lowStockThreshold' ? 1000000 : 365;
    if (body[field] !== undefined && (!Number.isSafeInteger(body[field]) || !validator.isInt(String(body[field]), { min: 1, max }))) return res.status(400).json({ message: 'Invalid inventory alert settings' });
  }
  const limits = { hospitalName: 100, address: 300, phone: 25, email: 100, reason: 500 };
  for (const field of ['hospitalName', 'address', 'phone', 'email', 'reason']) {
    if (body[field] === undefined && field !== 'reason') continue;
    let min = 0;
    if (field === 'reason' || field === 'hospitalName') min = 2;
    if (typeof body[field] !== 'string' || body[field].trim().length > limits[field] || !validator.isLength(body[field].trim(), { min, max: limits[field] }) || /[<>\u0000-\u001f\u007f]/u.test(body[field])) return res.status(400).json({ message: 'Invalid plain-text ' + field });
  }
  if (body.email && body.email.trim() && !validator.isEmail(body.email.trim())) return res.status(400).json({ message: 'Invalid contact email' });
  if (body.phone && body.phone.trim() && !/^\+?\d{7,15}$/.test(body.phone.trim().replace(/[ ()-]/g, ''))) return res.status(400).json({ message: 'Use a phone number with 7 to 15 digits' });
  next();
}
