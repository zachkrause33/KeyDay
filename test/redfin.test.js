// Checks scripts/redfin-refresh.js against small files in Redfin's real Data Center format (columns as of Dec 2026).
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { build, csvLine, countyKey } = require('../scripts/redfin-refresh.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-'));
const MH = ['LAST UPDATED', 'FREQUENCY', 'PERIOD BEGIN', 'PERIOD END', 'REGION ID', 'REGION TYPE', 'REGION NAME', 'IS SEASONALLY ADJUSTED', 'HOMES SOLD', 'MEDIAN SALE PRICE NSA ($)', 'MEDIAN SALE PRICE NSA YOY (%)', 'MEDIAN DAYS ON MARKET (DAYS)', 'MEDIAN DAYS ON MARKET YOY (DAYS)', 'INVENTORY', 'INVENTORY YOY (%)', 'MEDIAN NEW LISTING PRICE ($)', 'MEDIAN NEW LISTING PRICE YOY (%)'];
const DH = ['LAST UPDATED', 'FREQUENCY', 'PERIOD BEGIN', 'PERIOD END', 'REGION ID', 'REGION TYPE', 'REGION NAME', 'IS SEASONALLY ADJUSTED', 'METRO', 'PRICE DROPS', 'PERCENT ACTIVE WITH PRICE DROPS (%)', 'PERCENT ACTIVE WITH PRICE DROPS YOY (PPTS)'];
const q = v => typeof v === 'string' ? `"${v}"` : String(v);
const file = (name, head, rows) => fs.writeFileSync(path.join(dir, name), [head.map(q).join(',')].concat(rows.map(r => r.map(q).join(','))).join('\n') + '\n');
const STATES = ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island'];
const m = (month, name, sa, type) => ['2026-12-03', 'Monthly', month, month.slice(0, 8) + '28', 1, type, name, sa, 100, sa ? 'NA' : 420000, sa ? 'NA' : 5, 38, 5, 1180, 13.46, 449900, 3.43];
file('housing_market_all_counties.csv', MH, [m('2026-11-01', 'Montgomery County, PA', true, 'County'), m('2026-11-01', 'Montgomery County, PA', false, 'County'), m('2026-10-01', 'Montgomery County, PA', false, 'County').map((v, i) => i === 11 ? 99 : v), m('2026-11-01', 'St. Louis County, MO', false, 'County')]);
file('housing_market_all_states.csv', MH, STATES.map(s => m('2026-11-01', s, false, 'State')).concat([m('2026-11-01', 'Pennsylvania', true, 'State')]));
const d = (month, name, type) => ['2026-12-03', 'Monthly', month, month, 1, type, name, false, 'Philadelphia, PA metro area', 200, 18.4, 3.5];
file('price_drops_all_counties.csv', DH, [d('2026-11-01', 'Montgomery County, PA', 'County')]);
file('price_drops_all_states.csv', DH, [d('2026-11-01', 'Pennsylvania', 'State')]);
(async () => {
  assert.deepStrictEqual(csvLine('"a","Bergen County, NJ",false,NA,"x""y"'), ['a', 'Bergen County, NJ', 'false', 'NA', 'x"y']);
  assert.strictEqual(countyKey('pa', 'Montgomery County'), 'PA|montgomery'); assert.strictEqual(countyKey('MO', 'St. Louis County, MO'), 'MO|st louis');
  const data = await build(dir);
  const c = data.counties['PA|montgomery'];
  assert.strictEqual(c.month, '2026-11-01'); assert.strictEqual(c.days, 38); assert.strictEqual(c.daysYearAgo, 33); assert.strictEqual(c.sale, 420000); assert.strictEqual(c.saleYearAgo, 400000);
  assert.strictEqual(c.list, 449900); assert.strictEqual(c.listYearAgo, 434980); assert.strictEqual(c.forSale, 1180); assert.strictEqual(c.forSaleYearAgo, 1040);
  assert.strictEqual(c.drops, 18.4); assert.strictEqual(c.dropsYearAgo, 14.9);
  assert.ok(data.counties['MO|st louis']); assert.strictEqual(data.counties['MO|st louis'].drops, null);
  assert.strictEqual(Object.keys(data.states).length, 40); assert.strictEqual(data.states.PA.sale, 420000); assert.strictEqual(data.states.PA.drops, 18.4);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('redfin refresh: all checks pass');
})().catch(e => { console.error(e); process.exit(1); });
