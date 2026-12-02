const { upload } = require('./upload');
const { parse } = require('./parse');
const { applyRules } = require('./rules');
const { persist } = require('./persist');

function run(input, output) {
  return persist(applyRules(parse(upload(input))), output);
}

if (require.main === module) {
  const [input = 'data/orders.csv', output = 'out/orders.json'] = process.argv.slice(2);
  run(input, output);
}

module.exports = { run };
