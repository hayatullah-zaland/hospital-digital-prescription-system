import mongoose from 'mongoose';
import validator from 'validator';
import InventoryBatch from '../models/InventoryBatch.js';
import AuditLog from '../models/AuditLog.js';
import { catalogSource } from '../models/Ingredient.js';
import { requireWorkflowPharmacy, workflowError } from '../services/pharmacyWorkflow.js';
import Medicine from '../models/Medicine.js';
import HospitalSettings, { defaultHospitalSettings } from '../models/HospitalSettings.js';
import { reportCsvCell } from '../utils/reportSummary.js';

export async function getInventoryReport(req, res) {
  for (const field of Object.keys(req.query)) {
    if (!['pharmacyId', 'format', 'stock'].includes(field) || typeof req.query[field] !== 'string') return res.status(400).json({ message: 'Invalid inventory report query' });
  }
  const { pharmacyId, format = 'json', stock } = req.query;
  if (typeof pharmacyId !== 'string' || !validator.isMongoId(pharmacyId) || !['json', 'csv', 'print'].includes(format)) return res.status(400).json({ message: 'Send a valid pharmacyId and report format' });
  if (stock !== undefined && !['low', 'expiring', 'expired', 'out'].includes(stock)) return res.status(400).json({ message: 'Invalid stock filter' });
  try {
    const pharmacy = await requireWorkflowPharmacy(pharmacyId, req.user);
    const at = new Date();
    const settings = await HospitalSettings.findById('hospital').select('lowStockThreshold expiryWarningDays').lean();
    const lowStockThreshold = settings?.lowStockThreshold ?? defaultHospitalSettings.lowStockThreshold;
    const expiryWarningDays = settings?.expiryWarningDays ?? defaultHospitalSettings.expiryWarningDays;
    const warningEnd = new Date(at.getTime() + expiryWarningDays * 86400000);
    const totals = await InventoryBatch.aggregate([
      { $match: { pharmacy: new mongoose.Types.ObjectId(pharmacyId) } },
      { $group: { _id: '$medicine', batches: { $sum: 1 }, totalUnits: { $sum: '$quantity' },
        usableUnits: { $sum: { $cond: [{ $gt: ['$expiresAt', at] }, '$quantity', 0] } },
        expiredUnits: { $sum: { $cond: [{ $lte: ['$expiresAt', at] }, '$quantity', 0] } } } },
      { $sort: { _id: 1 } }, { $limit: 501 },
    ]);
    if (totals.length > 500) return res.status(409).json({ message: 'Report exceeds the 500-medicine export limit' });
    const expiring = await InventoryBatch.aggregate([
      { $match: { pharmacy: new mongoose.Types.ObjectId(pharmacyId), expiresAt: { $gt: at, $lte: warningEnd } } },
      { $group: { _id: '$medicine', units: { $sum: '$quantity' } } },
    ]);
    const medicines = await Medicine.find({ _id: { $in: totals.map(row => row._id) } }).select('name code').lean();
    const catalog = new Map();
    for (const medicine of medicines) catalog.set(String(medicine._id), medicine);
    const expiringById = new Map();
    for (const row of expiring) expiringById.set(String(row._id), row.units);
    const rows = [];
    for (const row of totals) {
      const medicine = catalog.get(String(row._id));
      row.medicineName = medicine?.name || '';
      row.medicineCode = medicine?.code || '';
      row.expiringUnits = expiringById.get(String(row._id)) || 0;
      row.lowStock = row.usableUnits > 0 && row.usableUnits <= lowStockThreshold;
      if (stock === 'low' && !row.lowStock) continue;
      if (stock === 'expiring' && row.expiringUnits === 0) continue;
      if (stock === 'expired' && row.expiredUnits === 0) continue;
      if (stock === 'out' && row.usableUnits !== 0) continue;
      rows.push(row);
    }
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kabul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
    let scope = 'own_pharmacy_records';
    if (req.user.role === 'hospital_admin') scope = 'hospital_administration';
    const auditReport = { type: 'inventory', from: day, to: day, scope, format, pharmacyId };
    if (stock) auditReport.stock = stock;
    await AuditLog.create({ actor: req.user._id, action: format === 'json' ? 'report_viewed' : 'report_exported', targetType: 'report', targetId: 'inventory:' + pharmacyId, mode: 'simulated', report: auditReport });
    if (format === 'csv') {
      const csv = ['medicine_id,batches,total_units,usable_units,expired_units,medicine_name,medicine_code,expiring_units,mode,notice'];
      for (const row of rows) csv.push([String(row._id), row.batches, row.totalUnits, row.usableUnits, row.expiredUnits, reportCsvCell(row.medicineName), reportCsvCell(row.medicineCode), row.expiringUnits, 'simulated', reportCsvCell(catalogSource.notice)].join(','));
      res.set('Content-Disposition', 'attachment; filename="simulated-inventory-' + day + '.csv"');
      res.set('X-Safety-Notice', catalogSource.notice);
      return res.type('text/csv').send(csv.join('\r\n') + '\r\n');
    }
    res.json({ report: { type: 'inventory', pharmacy: pharmacyId, pharmacyName: pharmacy.name, scope, generatedAt: at,
      filters: { stock: stock || 'all' }, alertSettings: { lowStockThreshold, expiryWarningDays },
      semantics: 'Current stock snapshot; not historical balance', rows }, catalog: catalogSource });
  } catch (error) { workflowError(res, error); }
}
