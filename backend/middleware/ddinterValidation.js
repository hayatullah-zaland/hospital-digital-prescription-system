import validator from 'validator';

export function validateDDInterQuery(req, res, next) {
  const fields = Object.keys(req.query);
  if (fields.length !== 1 || fields[0] !== 'search' || typeof req.query.search !== 'string' || !validator.isLength(req.query.search.trim(), { min: 2, max: 100 }) || /[\x00-\x1f\x7f]/.test(req.query.search)) {
    return res.status(400).json({ message: 'Search DDInter with 2 to 100 characters' });
  }
  req.ddinterSearch = req.query.search.trim();
  next();
}

export function validateDDInterCheck(req, res, next) {
  const body = req.body;
  if (Object.keys(req.query).length || !body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1 || !Array.isArray(body.drugIds) || body.drugIds.length < 2 || body.drugIds.length > 5) {
    return res.status(400).json({ message: 'Send only 2 to 5 distinct DDInter drug IDs' });
  }
  const ids = [];
  for (const id of body.drugIds) {
    if (typeof id !== 'string' || !validator.matches(id, /^DDInter\d{1,8}$/) || ids.includes(id)) return res.status(400).json({ message: 'Send only 2 to 5 distinct DDInter drug IDs' });
    ids.push(id);
  }
  req.ddinterIds = ids;
  next();
}
