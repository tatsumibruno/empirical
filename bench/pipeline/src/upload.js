const fs = require('node:fs');
const { log } = require('./log');

// Reads the CSV file and returns { header, lines } (data lines only, no blanks).
function upload(file) {
  const text = fs.readFileSync(file, 'utf8');
  const [headerLine, ...rest] = text.split(/\r?\n/);
  const lines = rest.filter((l) => l.trim() !== '');
  log('upload', lines.length);
  return { header: headerLine.split(';'), lines };
}

module.exports = { upload };
