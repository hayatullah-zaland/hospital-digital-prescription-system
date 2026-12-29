// د تېرې برابرې مودې حدود د کابل له اوسنۍ مودې حسابوو.
export function previousReportPeriod(period) {
  const duration = period.days * 86400000;
  const from = new Date(Date.parse(period.from + 'T00:00:00Z') - duration).toISOString().slice(0, 10);
  const to = new Date(Date.parse(period.from + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
  return { from, to, days: period.days, timeZone: 'Asia/Kabul', startAt: new Date(period.startAt.getTime() - duration), endAt: period.startAt };
}

export function reportComparison(period, total, previousTotal) {
  let percent = null;
  if (previousTotal > 0) percent = Math.round((total - previousTotal) / previousTotal * 1000) / 10;
  else if (total === 0) percent = 0;
  return { period: previousReportPeriod(period), previousTotal, change: total - previousTotal, percent };
}

// د کټلاګ آزاد متن په Excel کې د فورمول په توګه نه چلېږي.
export function reportCsvCell(value) {
  let text = String(value ?? '');
  if (/^[\s]*[=+\-@]/u.test(text) || /^[\t\r\n]/u.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
