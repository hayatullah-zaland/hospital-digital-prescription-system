// ټاکلې اووه کابل ورځې له اصلي records څخه راټولوو؛ شخصي fields نه راوباسو.
export async function dashboardTrends(period, sources) {
  const startAt = new Date(new Date(period.startAt).getTime() - 6 * 86400000);
  const endAt = new Date(period.endAt);
  const rows = [];
  const series = [];
  for (let index = 0; index < 7; index++) {
    const date = new Date(startAt.getTime() + index * 86400000 + 16200000).toISOString().slice(0, 10);
    const row = { date };
    for (const source of sources) row[source.key] = 0;
    rows.push(row);
  }
  for (const source of sources) {
    series.push({ key: source.key, label: source.label });
    const filter = { ...source.filter };
    filter[source.field] = { $gte: startAt, $lt: endAt };
    const groups = await source.model.aggregate([
      { $match: filter },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$' + source.field, timezone: 'Asia/Kabul' } }, count: { $sum: 1 } } },
    ]);
    for (const group of groups) {
      for (const row of rows) {
        if (row.date === group._id) row[source.key] = group.count;
      }
    }
  }
  return { from: rows[0].date, to: rows[6].date, timeZone: 'Asia/Kabul', series, rows };
}
