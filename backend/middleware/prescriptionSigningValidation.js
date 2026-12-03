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
    if (!['revision', 'safetyCheckId', 'password', 'mode', 'acknowledgeSimulation', 'dispensePlan'].includes(field)) return res.status(400).json({ message: 'Unknown approval field' });
  }
  if (!Number.isSafeInteger(body.revision) || body.revision < 1 || typeof body.safetyCheckId !== 'string' || !validator.isMongoId(body.safetyCheckId)) return res.status(400).json({ message: 'Send the current numeric revision and safetyCheckId' });
  if (typeof body.password !== 'string' || validator.isEmpty(body.password) || !validator.isByteLength(body.password, { max: 72 })) return res.status(400).json({ message: 'Confirm your current password' });
  // Clinical لاسلیک ته د simulated پایلې له لارې اجازه نه ورکوو.
  if (body.mode !== 'simulated' || body.acknowledgeSimulation !== true) return res.status(400).json({ message: 'Only explicitly acknowledged simulated approval is available' });
  if (body.dispensePlan !== undefined) {
    if (!Array.isArray(body.dispensePlan) || body.dispensePlan.length < 1 || body.dispensePlan.length > 20) return res.status(400).json({ message: 'Send 1 to 20 dispensePlan lines' });
    const seen = new Set();
    for (const line of body.dispensePlan) {
      if (!line || typeof line !== 'object' || Array.isArray(line) || Object.keys(line).some(field => !['medicineId', 'quantity'].includes(field))) return res.status(400).json({ message: 'Invalid dispensePlan line' });
      if (typeof line.medicineId !== 'string' || !validator.isMongoId(line.medicineId) || seen.has(line.medicineId.toLowerCase()) || !Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > 1000000) return res.status(400).json({ message: 'Use distinct medicine IDs and integer quantities 1 to 1000000' });
      seen.add(line.medicineId.toLowerCase());
    }
  }
  next();
}
