const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const sandbox = { module: { exports: {} } };
vm.runInNewContext(readFileSync(`${__dirname}/rgb.js`, 'utf8'), sandbox);
const { rgbToHex } = sandbox.module.exports;

assert.equal(rgbToHex([204, 153, 255]), '#CC99FF');
assert.equal(rgbToHex([0, 15, 255]), '#000FFF');
for (const invalid of [[-1, 0, 0], [256, 0, 0], [1.5, 0, 0], [0, 0]]) {
  assert.throws(() => rgbToHex(invalid), { name: 'RangeError' });
}
