import validator from 'validator';
import mongoose from 'mongoose';
import { auditActions } from '../models/AuditLog.js';

// راپور او audit دواړه هماغه bounded کابل موده کاروي.
function readPeriod(from, to) {
  if (to === undefined) to = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kabul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  if (typeof to !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(to) || !validator.isISO8601(to, { strict: true })) return { message: 'Use a valid YYYY-MM-DD to date' };
  if (from === undefined) from = new Date(Date.parse(to + 'T00:00:00Z') - 29 * 86400000).toISOString().slice(0, 10);
  if (typeof from !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(from) || !validator.isISO8601(from, { strict: true })) return { message: 'Use a valid YYYY-MM-DD from date' };
  const startAt = new Date(from + 'T00:00:00+04:30');
  const endAt = new Date(Date.parse(to + 'T00:00:00+04:30') + 86400000);
  const days = (endAt - startAt) / 86400000;
  if (days < 1 || days > 90) return { message: 'Choose an ordered date range of 1 to 90 days' };
  return { from, to, timeZone: 'Asia/Kabul', startAt, endAt, days };
}

export function validateReportQuery(req, res, next) {
  if (!['appointments', 'prescriptions', 'safety-checks'].includes(req.params.type)) return res.status(404).json({ message: 'Report not found' });
  if (req.user.role === 'receptionist' && req.params.type !== 'appointments') return res.status(403).json({ message: 'Receptionists can view appointment reports only' });
  for (const field of Object.keys(req.query)) {
    if (!['from', 'to', 'format'].includes(field) || typeof req.query[field] !== 'string') return res.status(400).json({ message: 'Invalid report query' });
  }
  let format = req.query.format;
  if (format === undefined) format = 'json';
  if (!['json', 'csv'].includes(format)) return res.status(400).json({ message: 'format must be json or csv' });
  const period = readPeriod(req.query.from, req.query.to);
  if (period.message) return res.status(400).json({ message: period.message });
  req.reportQuery = { type: req.params.type, format, period };
  next();
}

export function validateAuditQuery(req, res, next) {
  for (const field of Object.keys(req.query)) {
    if (!['from', 'to', 'page', 'limit', 'actorId', 'action'].includes(field) || typeof req.query[field] !== 'string') return res.status(400).json({ message: 'Invalid audit query' });
  }
  const { page = '1', limit = '10', actorId, action } = req.query;
  if (!validator.isInt(page, { min: 1, max: Number.MAX_SAFE_INTEGER, allow_leading_zeroes: false }) || !validator.isInt(limit, { min: 1, max: 50, allow_leading_zeroes: false })) return res.status(400).json({ message: 'Invalid pagination' });
  const pageNumber = Number(page);
  const pageSize = Number(limit);
  const skip = (pageNumber - 1) * pageSize;
  if (!Number.isSafeInteger(skip)) return res.status(400).json({ message: 'Page is too large' });
  if (actorId !== undefined && !validator.isMongoId(actorId)) return res.status(400).json({ message: 'Invalid actor ID' });
  if (action !== undefined && !auditActions.includes(action)) return res.status(400).json({ message: 'Invalid audit action' });
  const period = readPeriod(req.query.from, req.query.to);
  if (period.message) return res.status(400).json({ message: period.message });
  const filter = { at: { $gte: period.startAt, $lt: period.endAt } };
  if (actorId) filter.actor = new mongoose.Types.ObjectId(actorId);
  if (action) filter.action = action;
  req.auditQuery = { page: pageNumber, limit: pageSize, skip, period, filter };
  next();
}
