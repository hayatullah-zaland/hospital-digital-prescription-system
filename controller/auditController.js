import AuditLog from '../models/AuditLog.js';
import HospitalSettings from '../models/HospitalSettings.js';
import Prescription from '../models/Prescription.js';
import Pharmacy from '../models/Pharmacy.js';
import User from '../models/User.js';

export async function getAuditLogs(req, res) {
  try {
    const { page, limit, skip, period, filter } = req.auditQuery;
    // Report events جلا دي؛ settings او signature خپل atomic audit لري.
    // ټول یوځای کوو؛ ترتیب او pagination د ګډ لېست له مخې دي.
    const results = await AuditLog.aggregate([
      { $match: filter },
      { $unionWith: { coll: HospitalSettings.collection.name, pipeline: [
        { $match: { _id: 'hospital' } }, { $unwind: '$history' },
        { $replaceWith: '$history' }, { $match: filter },
      ] } },
      { $unionWith: { coll: Prescription.collection.name, pipeline: [
        { $match: { 'signature.audit': { $exists: true } } },
        { $replaceWith: '$signature.audit' }, { $match: filter },
      ] } },
      { $unionWith: { coll: Pharmacy.collection.name, pipeline: [
        { $unwind: '$history' }, { $replaceWith: '$history' }, { $match: filter },
      ] } },
      { $unionWith: { coll: User.collection.name, pipeline: [
        { $unwind: '$history' }, { $replaceWith: '$history' }, { $match: filter },
      ] } },
      { $sort: { at: -1, _id: -1 } },
      { $facet: { logs: [{ $skip: skip }, { $limit: limit }], total: [{ $count: 'value' }] } },
    ]);
    let total = 0;
    if (results[0].total.length > 0) total = results[0].total[0].value;
    res.json({ logs: results[0].logs, period, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load audit logs. Please try again' });
  }
}
