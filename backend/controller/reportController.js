import Appointment, { appointmentStatuses } from '../models/Appointment.js';
import Prescription from '../models/Prescription.js';
import SafetyCheck, { safetyNotice } from '../models/SafetyCheck.js';
import AuditLog from '../models/AuditLog.js';
import Patient from '../models/Patient.js';
import { previousReportPeriod, reportComparison } from '../utils/reportSummary.js';
import { getDispensingReport } from './dispensingReportController.js';

function reportCsv(report) {
  const lines = ['row_type,report_type,scope,mode,notice,date,status,count,period_from,period_to,previous_total,count_change,percent_change'];
  // CSV ته یوازې ثابت labels، تایید شوې نېټې او شمېرې ځي؛ شخصي متن نه ځي.
  const notice = '"' + report.notice.replaceAll('"', '""') + '"';
  lines.push(['summary', report.type, report.scope, report.mode, notice, '', 'all', report.total, report.period.from, report.period.to, report.comparison.previousTotal, report.comparison.change, report.comparison.percent ?? ''].join(','));
  for (const row of report.rows) lines.push(['daily', report.type, report.scope, report.mode, notice, row.date, row.status, row.count, report.period.from, report.period.to, '', '', ''].join(','));
  return lines.join('\r\n') + '\r\n';
}

export async function getReport(req, res) {
  if (req.reportQuery.type === 'dispensing') return getDispensingReport(req, res);
  try {
    const { type, format, period, status: selectedStatus } = req.reportQuery;
    let model = Appointment;
    let dateField = 'startAt';
    let statuses = appointmentStatuses;
    let statusField = 'status';
    if (type === 'patients') {
      model = Patient;
      dateField = 'createdAt';
      statusField = 'gender';
      statuses = ['male', 'female', 'other', 'unspecified'];
    }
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
    if (selectedStatus) {
      filter[statusField] = selectedStatus;
      if (type === 'prescriptions' && selectedStatus === 'legacy') filter.status = { $in: ['legacy', null] };
      if (type === 'patients' && selectedStatus === 'unspecified') filter.gender = { $in: ['unspecified', null] };
    }
    // DB کې یې په ورځ او حالت راټولوو؛ طبي ریکارډونه HTTP ته نه راوړو.
    const groups = await model.aggregate([
      { $match: filter },
      { $group: { _id: { date: { $dateToString: { format: '%Y-%m-%d', date: '$' + dateField, timezone: 'Asia/Kabul' } }, status: { $ifNull: ['$' + statusField, type === 'patients' ? 'unspecified' : 'legacy'] } }, count: { $sum: 1 } } },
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
    const previous = previousReportPeriod(period);
    const previousFilter = { ...filter, [dateField]: { $gte: previous.startAt, $lt: previous.endAt } };
    report.comparison = reportComparison(period, report.total, await model.countDocuments(previousFilter));
    report.filters = { status: selectedStatus || 'all' };
    // Audit ثبت نه شي، راپور یا export بریالی نه ورکوو.
    let action = 'report_viewed';
    if (format !== 'json') action = 'report_exported';
    const auditReport = { type, from: period.from, to: period.to, scope, format };
    if (selectedStatus) auditReport.status = selectedStatus;
    await AuditLog.create({ actor: req.user._id, action, targetType: 'report', targetId: type, report: auditReport });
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
