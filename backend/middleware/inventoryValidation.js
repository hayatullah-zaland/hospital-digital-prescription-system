import validator from 'validator';

export function validateInventory(req, res, next) {
  const body = req.body;
  if (req.params.action === 'dispense') {
    if (!Array.isArray(body.lines) || body.lines.length < 1 || body.lines.length > 20) return res.status(400).json({ message: 'Use 1 to 20 dispensing lines' });
    const seen = new Set();
    for (const line of body.lines) {
      if (!line || typeof line !== 'object' || Array.isArray(line)) return res.status(400).json({ message: 'Invalid dispensing line' });
      for (const field of Object.keys(line)) {
        if (!['batchId', 'quantity'].includes(field)) return res.status(400).json({ message: 'Unknown dispensing line field' });
      }
      if (typeof line.batchId !== 'string' || !validator.isMongoId(line.batchId) || seen.has(line.batchId.toLowerCase())) return res.status(400).json({ message: 'Use distinct valid batch IDs' });
      if (!Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > 1000000) return res.status(400).json({ message: 'Use integer quantities 1 to 1000000' });
      seen.add(line.batchId.toLowerCase());
    }
  } else if (req.params.action === 'adjustment') {
    if (!Number.isSafeInteger(body.delta) || body.delta === 0 || Math.abs(body.delta) > 1000000) return res.status(400).json({ message: 'Use a nonzero integer delta within 1000000 units' });
  } else {
    if (!Number.isSafeInteger(body.quantity) || body.quantity < 1 || body.quantity > 1000000) return res.status(400).json({ message: 'Use integer quantity 1 to 1000000' });
    if (typeof body.expiresAt !== 'string' || !validator.isISO8601(body.expiresAt, { strict: true }) || !/T.*(?:Z|[+-]\d\d:\d\d)$/.test(body.expiresAt) || !Number.isFinite(Date.parse(body.expiresAt)) || new Date(body.expiresAt) <= new Date()) return res.status(400).json({ message: 'Use a future ISO expiresAt with timezone' });
  }
  next();
}
