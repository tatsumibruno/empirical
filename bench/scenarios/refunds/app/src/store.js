const fs = require('node:fs');
const path = require('node:path');

// JSON file store. STORE_PATH overrides the location (tests use a temp file).
function storePath() {
  return process.env.STORE_PATH || path.join(__dirname, '..', '.data', 'store.json');
}

function load() {
  const file = storePath();
  if (!fs.existsSync(file)) return { orders: {} };
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function save(db) {
  const file = storePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(db, null, 2));
}

module.exports = { load, save, storePath };
