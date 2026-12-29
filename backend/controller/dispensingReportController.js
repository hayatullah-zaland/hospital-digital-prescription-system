import DispenseRecord from '../models/DispenseRecord.js';
import AuditLog from '../models/AuditLog.js';
import { requireWorkflowPharmacy, workflowError } from '../services/pharmacyWorkflow.js';
import { previousReportPeriod, reportComparison, reportCsvCell } from '../utils/reportSummary.js';

export async function getDispensingReport(req, res) {
  try {
    const { period, format } = req.reportQuery;
    const pharmacy = await requireWorkflowPharmacy(req.query.pharmacyId, req.user);
    const previous = previousReportPeriod(period);
    const filter = { pharmacy: pharmacy._id, mode: 'simulated', createdAt: { $gte: period.startAt, $lt: period.endAt } };
    // د سپارلو عملیات شمېرل کېږي؛ جزوي سپارل د بشپړې نسخې معنا نه لري.
    const [result] = await DispenseRecord.aggregate([
      { $match: filter },
      { $project: { transmission: 1, createdAt: 1, lines: 1, units: { $sum: '$lines.quantity' } } },
      { $facet: {
        daily: [
          { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kabul' } }, count: { $sum: 1 }, units: { $sum: '$units' } } },
          { $sort: { _id: 1 } },
        ],
        prescriptions: [{ $group: { _id: '$transmission' } }, { $count: 'count' }],
        medicines: [
          { $unwind: '$lines' }, { $group: { _id: '$lines.medicine', units: { $sum: '$lines.quantity' } } },
          { $sort: { units: -1, _id: 1 } }, { $limit: 10 },
          { $lookup: { from: 'medicines', localField: '_id', foreignField: '_id', as: 'medicine' } },
          { $project: { _id: 0, medicineId: '$_id', units: 1, name: { $ifNull: [{ $arrayElemAt: ['$medicine.name', 0] }, ''] }, code: { $ifNull: [{ $arrayElemAt: ['$medicine.code', 0] }, ''] } } },
        ],
      } },
    ]);
    let total = 0, units = 0;
    const rows = [];
    for (const row of result.daily) { total += row.count; units += row.units; rows.push({ date: row._id, status: 'dispense_event', count: row.count, units: row.units }); }
    let scope = 'own_pharmacy_records';
    if (req.user.role === 'hospital_admin') scope = 'hospital_administration';
    const report = { type: 'dispensing', scope, period, generatedAt: new Date(), pharmacy: pharmacy._id, pharmacyName: pharmacy.name,
      total, units, uniquePrescriptions: result.prescriptions[0]?.count || 0, rows, byStatus: { dispense_event: total }, topMedicines: result.medicines,
      mode: 'simulated', notice: 'Academic simulated dispensing; not for actual patient care. Counts are dispensing events, including partial supplies; not completed prescriptions.',
    };
    const previousTotal = await DispenseRecord.countDocuments({ ...filter, createdAt: { $gte: previous.startAt, $lt: previous.endAt } });
    report.comparison = reportComparison(period, total, previousTotal);
    await AuditLog.create({ actor: req.user._id, action: format === 'json' ? 'report_viewed' : 'report_exported', targetType: 'report', targetId: 'dispensing:' + pharmacy._id,
      mode: 'simulated', report: { type: 'dispensing', from: period.from, to: period.to, scope, format, pharmacyId: pharmacy._id } });
    if (format === 'csv') {
      const csv = ['row_type,report_type,scope,mode,date,count,units,notice,period_from,period_to,previous_total,count_change,percent_change'];
      csv.push(['summary', 'dispensing', scope, 'simulated', '', total, units, reportCsvCell(report.notice), period.from, period.to, report.comparison.previousTotal, report.comparison.change, report.comparison.percent ?? ''].join(','));
      for (const row of rows) csv.push(['daily', 'dispensing', scope, 'simulated', row.date, row.count, row.units, reportCsvCell(report.notice), period.from, period.to, '', '', ''].join(','));
      res.set('X-Safety-Mode', 'simulated');
      res.set('X-Safety-Notice', report.notice);
      res.set('Content-Disposition', 'attachment; filename="simulated-dispensing-' + period.from + '-' + period.to + '.csv"');
      return res.type('text/csv').send(csv.join('\r\n') + '\r\n');
    }
    res.json({ report });
  } catch (error) { workflowError(res, error); }
}
