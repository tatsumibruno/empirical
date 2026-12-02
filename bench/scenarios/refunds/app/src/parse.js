const { log } = require('./log');

// "1234.56" → 1234.56 ; "1.234,56" → 1234.56 ; "" → NaN
function parseAmount(raw) {
  const s = String(raw ?? '').trim();
  if (s === '') return NaN;
  if (s.includes(',')) {
    return Number(s.replace(/\./g, '').replace(',', '.'));
  }
  return Number(s);
}

function parse({ header, lines }) {
  const rows = lines.map((line) => {
    const cells = line.split(';');
    const rec = {};
    header.forEach((h, i) => { rec[h] = (cells[i] ?? '').trim(); });
    rec.amount = rec.amount === '' ? '' : parseAmount(rec.amount);
    return rec;
  });
  log('parse', rows.length);
  return rows;
}

module.exports = { parse, parseAmount };
