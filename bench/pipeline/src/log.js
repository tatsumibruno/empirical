function log(stage, rows) {
  if (process.env.QUIET !== '1') console.error(`stage=${stage} rows=${rows}`);
}
function note(msg) {
  if (process.env.QUIET !== '1') console.error(msg);
}
module.exports = { log, note };
