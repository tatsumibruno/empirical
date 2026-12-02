const fs = require('node:fs');
const path = require('node:path');
const { log, note } = require('./log');

// Simulated storage: appends a batch to the output file.
// FAIL_AT_BATCH=<k> makes the write of batch k throw once (storage hiccup).
function makeWriter(file) {
  const failAt = process.env.FAIL_AT_BATCH === undefined ? -1 : Number(process.env.FAIL_AT_BATCH);
  let failed = false;
  const written = [];
  return {
    write(batchIndex, batch) {
      if (batchIndex === failAt && !failed) {
        failed = true;
        throw new Error(`storage unavailable (batch ${batchIndex})`);
      }
      written.push(...batch);
    },
    flush() {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(written, null, 2));
      return written.length;
    },
  };
}

function persist(rows, file) {
  const size = Number(process.env.BATCH_SIZE || 10);
  const batches = [];
  for (let i = 0; i < rows.length; i += size) batches.push(rows.slice(i, i + size));

  const writer = makeWriter(file);
  let i = 0;
  let retries = 0;
  while (i < batches.length) {
    try {
      writer.write(i, batches[i]);
      i += 1;
    } catch (err) {
      retries += 1;
      if (retries > 3) throw err;
      note(`retry batch=${i} error="${err.message}"`);
      // retry the same batch
    }
  }
  const n = writer.flush();
  log('persist', n);
  return n;
}

module.exports = { persist };
