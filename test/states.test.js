// Sanity checks on the state table: every state and DC, values in believable ranges, special rules.
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'src', 'statedata.js'), 'utf8').split('// ---- State UI ----')[0];
const S = { profile: {} };
const api = new Function('S', src + '; return { STATE_DATA, stateCosts, buyerTransferPct, houseState };')(S);
const codes = Object.keys(api.STATE_DATA);
assert.strictEqual(codes.length, 51, 'all 50 states and DC');
for (const c of codes) {
  const s = api.STATE_DATA[c];
  assert.ok(s.tax > 0.2 && s.tax < 2.5, c + ' tax rate'); assert.ok(s.ins > 500 && s.ins < 10000, c + ' insurance');
  assert.ok(['buyer', 'seller', 'split', 'none'].includes(s.pay), c + ' payer'); assert.ok(s.tt >= 0 && s.tt <= 4, c + ' transfer');
}
assert.strictEqual(api.stateCosts('PA', 400000).transferPct, 1);
assert.strictEqual(api.stateCosts('FL', 400000).transferPct, 0); assert.strictEqual(api.stateCosts('FL', 400000).loanTaxPct, 0.55);
assert.strictEqual(api.stateCosts('NY', 1200000).transferPct, 1); assert.strictEqual(api.stateCosts('DC', 500000).transferPct, 1.45);
assert.ok(Math.abs(api.stateCosts('VT', 300000).transferPct - (500 + 2500 + 600) / 3000) < 0.001);
assert.strictEqual(api.houseState({ address: '9 Palm Ave, Naples, FL 34102' }), 'FL');
S.profile = { state: 'PA' }; assert.strictEqual(api.houseState({ address: '12 Sample Lane' }), 'PA');
S.profile = { state: 'PA', states: ['NJ'] }; assert.strictEqual(api.houseState({ address: '12 Sample Lane' }), '');
console.log('state table: all checks pass');
