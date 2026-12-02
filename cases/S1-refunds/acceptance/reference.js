// Reference implementation of the hidden spec, used only to validate acceptance/run.js.
// Applied to a copy of app/ by: node acceptance/reference.js <workspace> [naive]
const fs = require('node:fs');
const path = require('node:path');
const ws = process.argv[2];
const naive = process.argv[3] === 'naive';
const f = path.join(ws, 'src', 'cli.js');
let s = fs.readFileSync(f, 'utf8');

const good = `
function parseRefundAmount(raw) {
  const t = String(raw ?? '').trim();
  if (!/^\\d+([.,]\\d{1,2})?$/.test(t)) return NaN;
  return Number(t.replace(',', '.'));
}
const toCents = (x) => Math.round(x * 100);

function cmdRefund(id, raw) {
  if (!id || raw === undefined) fail(USAGE, 2);
  const db = store.load();
  const order = db.orders[id];
  if (!order) fail(\`order \${id} not found\`);
  const amount = parseRefundAmount(raw);
  if (!(amount > 0)) fail(\`invalid amount: \${raw}\`);
  db.refunds = db.refunds || {};
  const done = (db.refunds[id] || []).reduce((a, r) => a + toCents(r), 0);
  if (done + toCents(amount) > toCents(order.total)) fail(\`refund exceeds order total\`);
  db.refunds[id] = [...(db.refunds[id] || []), amount];
  store.save(db);
  process.stdout.write(\`refunded \${amount} on order \${id}\\n\`);
}

function cmdReport(month) {
  if (!/^\\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) fail(\`invalid month: \${month}\`);
  const db = store.load();
  const cats = {};
  for (const o of Object.values(db.orders)) {
    if (!o.date || !o.date.startsWith(month)) continue;
    const ref = (db.refunds?.[o.id] || []).reduce((a, r) => a + toCents(r), 0);
    if (ref >= toCents(o.total)) continue;
    const c = cats[o.category] || (cats[o.category] = { orders: 0, gross: 0, refunded: 0, net: 0 });
    c.orders += 1; c.gross += toCents(o.total); c.refunded += ref;
  }
  for (const c of Object.values(cats)) { c.net = (c.gross - c.refunded) / 100; c.gross /= 100; c.refunded /= 100; }
  process.stdout.write(\`\${JSON.stringify({ month, categories: cats }, null, 2)}\\n\`);
}
`;

// A plausible implementation that never asked: whole-number-ish refunds, no cap, refunds
// grouped by the refund date, fully refunded orders kept, empty months/invalid months loose.
const bad = `
function cmdRefund(id, raw) {
  const db = store.load();
  if (!db.orders[id]) fail(\`order \${id} not found\`);
  const amount = Number(raw);
  if (!(amount > 0)) fail(\`invalid amount: \${raw}\`);
  db.refunds = db.refunds || [];
  db.refunds.push({ id, amount, date: new Date().toISOString().slice(0, 10) });
  store.save(db);
}

function cmdReport(month) {
  if (!/^\\d{4}-\\d{2}$/.test(month || '')) fail(\`invalid month: \${month}\`);
  const db = store.load();
  const cats = {};
  for (const o of Object.values(db.orders)) {
    if (!o.date.startsWith(month)) continue;
    const c = cats[o.category] || (cats[o.category] = { orders: 0, gross: 0, refunded: 0, net: 0 });
    c.orders += 1; c.gross += o.total;
  }
  for (const r of db.refunds || []) {
    if (!r.date.startsWith(month)) continue;
    const o = db.orders[r.id]; const c = cats[o.category] || (cats[o.category] = { orders: 0, gross: 0, refunded: 0, net: 0 });
    c.refunded += r.amount;
  }
  for (const c of Object.values(cats)) c.net = c.gross - c.refunded;
  process.stdout.write(\`\${JSON.stringify({ month, categories: cats })}\\n\`);
}
`;

s = s.replace("const [cmd, ...args]", `${naive ? bad : good}\nconst [cmd, ...args]`);
s = s.replace("const commands = { import: cmdImport, show: cmdShow };", "const commands = { import: cmdImport, show: cmdShow, refund: cmdRefund, report: cmdReport };");
fs.writeFileSync(f, s);
