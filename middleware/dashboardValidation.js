import validator from 'validator';

export function validateDashboardQuery(req, res, next) {
  for (const field of Object.keys(req.query)) {
    if (field !== 'date' || typeof req.query[field] !== 'string') return res.status(400).json({ message: 'Only a YYYY-MM-DD date is accepted' });
  }
  let date = req.query.date;
  if (date === undefined) {
    date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kabul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !validator.isISO8601(date, { strict: true })) return res.status(400).json({ message: 'Use a valid YYYY-MM-DD date' });
  // د کابل ورځ له UTC څخه څلور نیم ساعته مخکې پیلېږي.
  const startAt = new Date(date + 'T00:00:00+04:30');
  const endAt = new Date(startAt.getTime() + 86400000);
  req.dashboardPeriod = { date, timeZone: 'Asia/Kabul', startAt, endAt };
  next();
}
