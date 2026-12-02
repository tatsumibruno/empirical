const { log, note } = require('./log');

const REQUIRED = ['id', 'customer', 'amount'];
const DISCOUNTS = { TEN: 0.10, FIVE: 0.05 };
const TAX = 0.10;

function round2(x) {
  return Math.round((x + Number.EPSILON) * 100) / 100;
}

function total(amount, coupon) {
  const discount = DISCOUNTS[coupon] ?? 0;
  return round2(amount * (1 - discount) * (1 + TAX));
}

function applyRules(rows) {
  const out = [];
  for (const r of rows) {
    const missing = REQUIRED.find((f) => r[f] === '' || r[f] === undefined || Number.isNaN(r[f]));
    if (missing) { note(`rejected id=${r.id} reason=${missing}`); continue; }
    if (!(r.amount > 0)) { note(`rejected id=${r.id} reason=amount`); continue; }
    out.push({
      id: r.id,
      customer: r.customer,
      amount: r.amount,
      coupon: r.coupon || null,
      category: r.category || 'general',
      date: r.date || null,
      total: total(r.amount, r.coupon),
    });
  }
  log('rules', out.length);
  return out;
}

module.exports = { applyRules, total };
