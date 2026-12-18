// Checks scripts/fhfa-refresh.js: the xlsx reader on a file laid out like FHFA's county file, and the summaries.
const assert = require('assert'), fs = require('fs'), path = require('path');
const { xlsxRows, counties, states } = require('../scripts/fhfa-refresh.js');
const rows = xlsxRows(fs.readFileSync(path.join(__dirname, 'fixtures', 'fhfa_county.xlsx')));
const c = counties(rows);
assert.strictEqual(c['42091'].change1y, 5.3); assert.strictEqual(c['42091'].change5y, 33.3); assert.strictEqual(c['42091'].date, '2025-01-01'); assert.strictEqual(c['42091'].points.length, 10);
assert.strictEqual(c['01001'].change1y, 0); assert.ok(!c['01003']);
const csv = Array.from({ length: 24 }, (_, i) => `PA,${2021 + Math.floor(i / 4)},${(i % 4) + 1},${300 + i * 5}`).join('\r\n') + '\r\nAK,2026,3,100\r\n';
const s = states(csv);
assert.strictEqual(s.PA.date, '2026-10-01'); assert.strictEqual(s.PA.change1y, Math.round((415 / 395 - 1) * 1000) / 10); assert.strictEqual(s.PA.change5y, Math.round((415 / 315 - 1) * 1000) / 10); assert.strictEqual(s.AK.change1y, null);
console.log('fhfa refresh: all checks pass');
