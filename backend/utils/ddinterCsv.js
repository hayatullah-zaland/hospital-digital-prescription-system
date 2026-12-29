// د رسمي CSV quoted نومونه او تشې کرښې په سمه بڼه لولو.
export function parseDDInterCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') { field += '"'; index++; }
      else if (quoted || field === '') quoted = !quoted;
      else throw new Error('Invalid CSV quoting');
    } else if (char === ',' && !quoted) {
      row.push(field); field = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[index + 1] === '\n') index++;
      row.push(field);
      if (row.some(value => value !== '')) rows.push(row);
      row = []; field = '';
    } else field += char;
  }
  if (quoted) throw new Error('Unclosed CSV quote');
  row.push(field);
  if (row.some(value => value !== '')) rows.push(row);
  if (rows.shift()?.join(',') !== 'DDInterID_A,Drug_A,DDInterID_B,Drug_B,Level') throw new Error('Unexpected DDInter columns');
  if (rows.length === 0) throw new Error('Empty DDInter download');
  for (const item of rows) {
    if (item.length !== 5 || !/^DDInter\d+$/.test(item[0]) || !/^DDInter\d+$/.test(item[2]) || item[0] === item[2]) throw new Error('Invalid DDInter row');
    if (!item[1].trim() || !item[3].trim() || !['Major', 'Moderate', 'Minor', 'Unknown'].includes(item[4])) throw new Error('Invalid DDInter name or level');
  }
  return rows;
}
