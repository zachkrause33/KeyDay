// Checks the Freddie Mac weekly-rate reader on rows in both of the file's formats (plain, and quoted since 2022).
const assert = require('assert');
const { pmms } = require('../scripts/rates-refresh.js');
const csv = 'date,pmms30,pmms30p,pmms15,pmms15p,pmms51,pmms51p,pmms51m,pmms51spread\n4/2/1971,7.33, ,,,,,,\n11/10/2022,7.08,0.8,6.38,0.9,,,,\n'
  + ['"11/13/2026","7.18","","6.52"', '"11/20/2026","7.20","","6.53"', '"11/25/2026","7.21","","6.54","","","",""', '"12/3/2026","7.21","","6.5"', '"12/10/2026","7.23","","6.51"', '"12/17/2026","7.15","","6.55"'].join('\n') + '\n';
const p = pmms(csv);
assert.strictEqual(p.y30.date, '2026-12-17'); assert.strictEqual(p.y30.rate, 7.15); assert.strictEqual(p.y30.weekAgo, 7.23); assert.strictEqual(p.y30.monthAgo, 7.18); assert.strictEqual(p.y15.rate, 6.55);
console.log('rates refresh: all checks pass');
