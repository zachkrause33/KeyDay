// Zip code and town data (scripts/area-refresh.js) and the /api/areas lookups.
const assert = require('assert'), path = require('path'), fs = require('fs'), os = require('os');
const { readTracker, build, townKey } = require('../scripts/area-refresh.js');
(async () => {
  const fx = f => path.join(__dirname, 'fixtures', f);
  const z = await readTracker(fx('redfin_zips.tsv'), 'zip');
  const pa = z.best.get('PA');
  assert.strictEqual(pa.get('19446')[1], '2026-10-31', 'keeps the latest period');
  assert.strictEqual(pa.get('19446')[2], 445000, 'All Residential, not the townhouse row or the seasonally adjusted row');
  assert.strictEqual(pa.get('19446')[3], 3.8, 'year-over-year fraction becomes a percent');
  assert.strictEqual(pa.get('19446')[7], 16.2, 'price-drop share becomes a percent');
  assert.strictEqual(pa.get('18964')[9], 3);
  const t = await readTracker(fx('redfin_cities.tsv'), 'town');
  assert.ok(t.best.get('PA').get('lansdale'));
  assert.strictEqual(townKey('Souderton Borough'), 'souderton');
  await assert.rejects(() => build(fx('redfin_zips.tsv'), fx('redfin_cities.tsv')), /incomplete/, 'refuses a file with too few states');

  // The API, reading a state file we write into data/areas for the test.
  const dir = path.join(__dirname, '..', 'data', 'areas'), file = path.join(dir, 'ZZ.json');
  fs.mkdirSync(dir, { recursive: true });
  const FIELDS = require('../scripts/area-refresh.js').FIELDS;
  fs.writeFileSync(file, JSON.stringify({ updated: '2026-12-20', fields: FIELDS, zips: { '19446': pa.get('19446'), '18964': pa.get('18964') }, towns: { lansdale: t.best.get('PA').get('lansdale') } }));
  try {
    const api = require('../api/areas.js');
    const call = q => new Promise(res => { const out = { headers: {} }; api({ query: q }, { setHeader: (k, v) => { out.headers[k] = v; }, status: c => ({ json: j => res({ code: c, body: j, headers: out.headers }) }) }); });
    let r = await call({ state: 'ZZ', q: '19446,18964,Lansdale,Nowhere' });
    assert.strictEqual(r.code, 200);
    assert.strictEqual(r.body.results[0].sale, 445000);
    assert.strictEqual(r.body.results[1].thin, true, 'three sales is too few to lean on');
    assert.strictEqual(r.body.results[2].type, 'town');
    assert.strictEqual(r.body.results[3].missing, true);
    r = await call({ state: 'PA', q: 'Bucks County' });
    assert.strictEqual(r.body.results[0].type, 'county', 'counties come from data/redfin.json');
    r = await call({ state: 'PA' });
    assert.ok(r.body.counties.length > 50 && r.body.counties[0].name < r.body.counties[1].name, 'every county, A to Z');
    r = await call({ state: 'PA', q: '<script>' });
    assert.strictEqual(r.code, 400);
    r = await call({ state: 'P1' });
    assert.strictEqual(r.code, 400);
  } finally { fs.unlinkSync(file); }
  console.log('areas: all checks passed');
})().catch(e => { console.error(e); process.exit(1); });
