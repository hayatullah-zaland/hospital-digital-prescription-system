import Appointment, { appointmentStatuses } from '../models/Appointment.js';
import Prescription from '../models/Prescription.js';
import SafetyCheck, { safetyNotice } from '../models/SafetyCheck.js';
import AuditLog from '../models/AuditLog.js';

function reportCsv(report) {
  const lines = ['row_type,report_type,scope,mode,notice,date,status,count'];
  // CSV ته یوازې ثابت labels، تایید شوې نېټې او شمېرې ځي؛ شخصي متن نه ځي.
  const notice = '"' + report.notice.replaceAll('"', '""') + '"';
  lines.push(['summary', report.type, report.scope, report.mode, notice, '', 'all', report.total].join(','));
  for (const row of report.rows) lines.push(['daily', report.type, report.scope, report.mode, notice, row.date, row.status, row.count].join(','));
  return lines.join('\r\n') + '\r\n';
}

export async function getReport(req, res) {
  try {
    const { type, format, period } = req.reportQuery;
    let model = Appointment;
    let dateField = 'startAt';
    let statuses = appointmentStatuses;
    if (type === 'prescriptions') {
      model = Prescription;
      dateField = 'createdAt';
      statuses = ['draft', 'signed', 'legacy', 'other'];
    }
    if (type === 'safety-checks') {
      model = SafetyCheck;
      dateField = 'checkedAt';
      statuses = ['clear', 'warning', 'unknown'];
    }
    const filter = {};
    filter[dateField] = { $gte: period.startAt, $lt: period.endAt };
    let scope = 'hospital_administration';
    if (req.user.role === 'doctor') {
      scope = 'own_doctor_records';
      filter.doctor = req.user._id;
    }
    if (type === 'safety-checks') filter.mode = 'simulated';
    // DB کې یې په ورځ او حالت راټولوو؛ طبي ریکارډونه HTTP ته نه راوړو.
    const groups = await model.aggregate([
      { $match: filter },
      { $group: { _id: { date: { $dateToString: { format: '%Y-%m-%d', date: '$' + dateField, timezone: 'Asia/Kabul' } }, status: { $ifNull: ['$status', 'legacy'] } }, count: { $sum: 1 } } },
      { $sort: { '_id.date': 1, '_id.status': 1 } },
    ]);
    const report = { type, scope, period, generatedAt: new Date(), total: 0, byStatus: {}, rows: [], mode: 'not_applicable', notice: '' };
    for (const status of statuses) report.byStatus[status] = 0;
    report.byStatus.other = 0;
    if (type === 'prescriptions') report.notice = 'Prescription counts include academic simulated approvals and legacy records; not clinical authorization.';
    if (type === 'safety-checks') {
      report.mode = 'simulated';
      report.notice = safetyNotice;
      report.semantics = 'Historical check attempts; not current safety or unique prescriptions';
    }
    for (const group of groups) {
      let status = group._id.status;
      if (!statuses.includes(status)) status = 'other';
      report.total += group.count;
      report.byStatus[status] += group.count;
      report.rows.push({ date: group._id.date, status, count: group.count });
    }
    // Audit ثبت نه شي، راپور یا export بریالی نه ورکوو.
    let action = 'report_viewed';
    if (format === 'csv') action = 'report_exported';
    await AuditLog.create({ actor: req.user._id, action, targetType: 'report', targetId: type, report: { type, from: period.from, to: period.to, scope, format } });
    if (type === 'safety-checks') {
      res.set('X-Safety-Mode', 'simulated');
      res.set('X-Safety-Notice', safetyNotice);
    }
    if (format === 'csv') {
      res.set('Content-Type', 'text/csv; charset=utf-8');
      res.set('Content-Disposition', 'attachment; filename="' + type + '-' + period.from + '-' + period.to + '.csv"');
      return res.send(reportCsv(report));
    }
    res.json({ report });
  } catch (error) {
    res.status(500).json({ message: 'Unable to prepare an audited report. Please try again' });
  }
}
