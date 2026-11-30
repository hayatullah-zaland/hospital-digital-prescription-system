import validator from 'validator';
import { rateLimit } from 'express-rate-limit';

// د غلط پاسورډ هڅې د حساب له مخې محدودوو، نه د هر نوي session له مخې.
export const signatureAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false,
  keyGenerator: req => String(req.user._id), skipSuccessfulRequests: true,
  requestWasSuccessful: req => req.signaturePasswordConfirmed === true,
  message: { message: 'Too many approval password attempts. Try again after 15 minutes' },
});

export function validatePrescriptionSigning(req, res, next) {
  if (!validator.isMongoId(req.params.id)) return res.status(400).json({ message: 'Invalid prescription ID' });
  if (Object.keys(req.query).length > 0) return res.status(400).json({ message: 'Query parameters are not accepted' });
  if (req.method !== 'POST') return next();
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ message: 'Send a JSON object' });
  for (const field of Object.keys(body)) {
    if (!['revision', 'safetyCheckId', 'password', 'mode', 'acknowledgeSimulation'].includes(field)) return res.status(400).json({ message: 'Unknown approval field' });
  }
  if (!Number.isSafeInteger(body.revision) || body.revision < 1 || typeof body.safetyCheckId !== 'string' || !validator.isMongoId(body.safetyCheckId)) return res.status(400).json({ message: 'Send the current numeric revision and safetyCheckId' });
  if (typeof body.password !== 'string' || validator.isEmpty(body.password) || !validator.isByteLength(body.password, { max: 72 })) return res.status(400).json({ message: 'Confirm your current password' });
  // Clinical لاسلیک ته د simulated پایلې له لارې اجازه نه ورکوو.
  if (body.mode !== 'simulated' || body.acknowledgeSimulation !== true) return res.status(400).json({ message: 'Only explicitly acknowledged simulated approval is available' });
  next();
}
