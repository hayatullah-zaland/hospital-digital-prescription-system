import mongoose from 'mongoose';
import validator from 'validator';
import InventoryBatch from '../models/InventoryBatch.js';
import AuditLog from '../models/AuditLog.js';
import { catalogSource } from '../models/Ingredient.js';
import { requireWorkflowPharmacy, workflowError } from '../services/pharmacyWorkflow.js';

export async function getInventoryReport(req, res) {
  for (const field of Object.keys(req.query)) {
    if (!['pharmacyId', 'format'].includes(field) || typeof req.query[field] !== 'string') return res.status(400).json({ message: 'Invalid inventory report query' });
  }
  const { pharmacyId, format = 'json' } = req.query;
  if (typeof pharmacyId !== 'string' || !validator.isMongoId(pharmacyId) || !['json', 'csv'].includes(format)) return res.status(400).json({ message: 'Send a valid pharmacyId and json/csv format' });
  try {
    await requireWorkflowPharmacy(pharmacyId, req.user);
    const at = new Date();
    const rows = await InventoryBatch.aggregate([
      { $match: { pharmacy: new mongoose.Types.ObjectId(pharmacyId) } },
      { $group: { _id: '$medicine', batches: { $sum: 1 }, totalUnits: { $sum: '$quantity' },
        usableUnits: { $sum: { $cond: [{ $gt: ['$expiresAt', at] }, '$quantity', 0] } },
        expiredUnits: { $sum: { $cond: [{ $lte: ['$expiresAt', at] }, '$quantity', 0] } } } },
      { $sort: { _id: 1 } }, { $limit: 501 },
    ]);
    if (rows.length > 500) return res.status(409).json({ message: 'Report exceeds the 500-medicine export limit' });
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kabul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
    let scope = 'own_pharmacy_records';
    if (req.user.role === 'hospital_admin') scope = 'hospital_administration';
    await AuditLog.create({ actor: req.user._id, action: format === 'csv' ? 'report_exported' : 'report_viewed', targetType: 'report', targetId: 'inventory:' + pharmacyId, mode: 'simulated', report: { type: 'inventory', from: day, to: day, scope, format } });
    if (format === 'csv') {
      const csv = ['medicine_id,batches,total_units,usable_units,expired_units'];
      for (const row of rows) csv.push([String(row._id), row.batches, row.totalUnits, row.usableUnits, row.expiredUnits].join(','));
      res.set('Content-Disposition', 'attachment; filename="simulated-inventory-' + day + '.csv"');
      res.set('X-Safety-Notice', catalogSource.notice);
      return res.type('text/csv').send(csv.join('\r\n') + '\r\n');
    }
    res.json({ report: { type: 'inventory', pharmacy: pharmacyId, scope, generatedAt: at, semantics: 'Current stock snapshot; not historical balance', rows }, catalog: catalogSource });
  } catch (error) { workflowError(res, error); }
}
