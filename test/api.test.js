// Runs the server functions with a fake RentCast and Claude, so no keys or network are needed.
const assert = require('assert');
const mkRes = () => { const r = { code: 0, body: null, headers: {} }; r.status = c => { r.code = c; return r; }; r.json = b => { r.body = b; return r; }; r.setHeader = (k, v) => { r.headers[k] = v; }; return r; };
const req = (q, extra) => ({ query: { q }, headers: { 'x-forwarded-for': '1.2.3.4' }, method: 'GET', ...(extra || {}) });
(async () => {
  const lookup = require('../api/lookup.js'), ai = require('../api/ai.js');
  delete process.env.RENTCAST_API_KEY;
  let res = mkRes(); await lookup(req('https://www.zillow.com/homedetails/123-Main-St-Souderton-PA-18964/1_zpid/'), res);
  assert.strictEqual(res.code, 200); assert.strictEqual(res.body.demo, true); assert.strictEqual(res.body.address, '123 Main St, Souderton, PA 18964');
  res = mkRes(); await lookup(req('not a house'), res); assert.strictEqual(res.code, 400);
  process.env.RENTCAST_API_KEY = 'test';
  global.fetch = async url => ({ ok: true, status: 200, json: async () => url.includes('/properties') ? [{ formattedAddress: '123 Main St, Souderton, PA 18964', bedrooms: 3, bathrooms: 2, squareFootage: 1720, yearBuilt: 1994, propertyTaxes: { 2025: { year: 2025, total: 5700 }, 2026: { year: 2026, total: 5880 } }, hoa: { fee: 0 } }] : [{ price: 389900, status: 'Active', daysOnMarket: 12 }] });
  res = mkRes(); await lookup(req('123 Main St, Souderton, PA 18964'), res);
  assert.strictEqual(res.body.price, 389900); assert.strictEqual(res.body.tax, 5880); assert.strictEqual(res.body.beds, 3); assert.ok(res.headers['Cache-Control']);
  process.env.ANTHROPIC_API_KEY = 'test';
  global.fetch = async (url, o) => { const b = JSON.parse(o.body); assert.ok(b.model); return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: '{"pros":["a"]}' }] }) }; };
  res = mkRes(); await ai({ method: 'POST', headers: {}, body: { prompt: 'hi', tier: 'quick' } }, res);
  assert.strictEqual(res.body.text, '{"pros":["a"]}');
  const research = require('../api/research.js');
  global.fetch = async (url, o) => { const b = JSON.parse(o.body); assert.strictEqual(b.tools[0].name, 'web_search'); assert.ok(/flood/.test(b.messages[0].content));
    return { ok: true, status: 200, json: async () => ({ stop_reason: 'end_turn', content: [
      { type: 'web_search_tool_result', content: [{ type: 'web_search_result', url: 'https://county.example.gov/tax', title: 'County tax' }] },
      { type: 'text', text: 'Here it is: {"tax":{"annual":5880,"year":2026,"url":"https://county.example.gov/tax"},"hoa":{"none":true},"insurance":{"annualLow":1400,"annualHigh":2000},"flood":{"zone":"X"},"location":[]}' }] }) }; };
  res = mkRes(); await research({ method: 'POST', headers: { 'x-forwarded-for': '9.9.9.9' }, body: { address: '123 Main St, Souderton, PA 18964', price: 389900 } }, res);
  assert.strictEqual(res.code, 200); assert.strictEqual(res.body.research.tax.annual, 5880); assert.strictEqual(res.body.research.sources[0].url, 'https://county.example.gov/tax');
  res = mkRes(); await research({ method: 'POST', headers: {}, body: { address: 'no number' } }, res); assert.strictEqual(res.code, 400);
  const fs0 = require('fs'), ratesPath = require('path').join(__dirname, '..', 'data', 'rates.json'), ratesKeep = fs0.readFileSync(ratesPath, 'utf8');
  fs0.writeFileSync(ratesPath, '{}'); delete require.cache[ratesPath]; delete require.cache[require.resolve('../api/rates.js')];
  const rates = require('../api/rates.js');
  process.on('exit', () => fs0.writeFileSync(ratesPath, ratesKeep));
  const days = n => { const d = new Date(Date.UTC(2026, 11, 15)); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  const csv = base => 'observation_date,X\n' + [40, 31, 30, 8, 7, 1, 0].map((n, i) => `${days(n)},${n === 1 ? '.' : (base + i * 0.01).toFixed(3)}`).join('\n');
  global.fetch = async url => { assert.ok(url.startsWith('https://fred.stlouisfed.org/graph/fredgraph.csv?id=')); return { ok: true, status: 200, text: async () => csv(url.includes('FHA') ? 6.5 : 7) }; };
  res = mkRes(); await rates({ headers: {} }, res);
  assert.strictEqual(res.code, 200); assert.strictEqual(res.body.programs.conventional.rate, 7.06); assert.strictEqual(res.body.programs.conventional.date, days(0));
  assert.strictEqual(res.body.programs.conventional.weekAgo, 7.04); assert.strictEqual(res.body.programs.conventional.monthAgo, 7.02); assert.strictEqual(res.body.programs.fha.rate, 6.56);
  assert.ok(/s-maxage/.test(res.headers['Cache-Control'])); assert.ok(res.body.weekly);
  global.fetch = async () => ({ ok: false, status: 500, text: async () => '' });
  res = mkRes(); await rates({ headers: {} }, res); assert.strictEqual(res.code, 502);
  fs0.writeFileSync(ratesPath, JSON.stringify({ kind: 'weekly', programs: { conventional: { rate: 7.15, date: '2026-12-17' } }, weekly: { rate: 7.15 }, updated: 'x' }));
  delete require.cache[ratesPath]; delete require.cache[require.resolve('../api/rates.js')];
  res = mkRes(); await require('../api/rates.js')({ headers: {} }, res); assert.strictEqual(res.code, 200); assert.strictEqual(res.body.kind, 'weekly'); assert.strictEqual(res.body.programs.conventional.rate, 7.15); assert.ok(/Freddie/.test(res.body.source.weekly));
  fs0.writeFileSync(ratesPath, ratesKeep);
  const fsx = require('fs'), redfinPath = require('path').join(__dirname, '..', 'data', 'redfin.json'), keep = fsx.readFileSync(redfinPath, 'utf8');
  fsx.writeFileSync(redfinPath, JSON.stringify({ updated: '2026-12-20', sourceUrl: 'https://www.redfin.com/news/data-center/', states: { PA: { name: 'Pennsylvania', month: '2026-11-01', days: 40, daysYearAgo: 35, drops: 20, dropsYearAgo: 15, list: 300000, listYearAgo: 290000 } }, counties: { 'PA|montgomery': { name: 'Montgomery County, PA', month: '2026-11-01', days: 38, daysYearAgo: 33, drops: 18.4, dropsYearAgo: 14.9, list: 449900, listYearAgo: 435000, sale: 420000, saleYearAgo: 410000 } } }));
  const fhfaPath = require('path').join(__dirname, '..', 'data', 'fhfa.json'), fhfaKeep = fsx.readFileSync(fhfaPath, 'utf8'); fsx.writeFileSync(fhfaPath, '{"counties":{},"states":{}}'); delete require.cache[fhfaPath];
  delete require.cache[require.resolve('../api/market.js')]; delete require.cache[redfinPath];
  const market = require('../api/market.js');
  const seen = [];
  global.fetch = async url => { seen.push(url); const id = url.match(/id=([A-Z0-9]+)/)[1];
    const rows = id.startsWith('ATNHPIUS') ? [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025].map((y, i) => `${y}-01-01,${100 + i * 10}`)
      : Array.from({ length: 30 }, (_, i) => `20${String(19 + Math.floor(i / 4)).padStart(2, '0')}-${String((i % 4) * 3 + 1).padStart(2, '0')}-01,${300 + i * 5}`);
    return { ok: true, status: 200, text: async () => 'observation_date,X\n' + rows.join('\n') }; };
  try {
    res = mkRes(); await market({ query: { state: 'pa', fips: '42091', county: 'Montgomery' } }, res);
    assert.strictEqual(res.code, 200); assert.strictEqual(res.body.prices.county.change1y, 5.3); assert.strictEqual(res.body.prices.county.change5y, 33.3);
    assert.ok(seen.some(u => u.includes('ATNHPIUS42091A')) && seen.some(u => u.includes('PASTHPI')) && !seen.some(u => /MEDDAYONMAR|PRIREDCOU/.test(u)));
    assert.strictEqual(res.body.listings.area, 'county'); assert.strictEqual(res.body.listings.days.value, 38); assert.strictEqual(res.body.listings.days.yearAgo, 33); assert.strictEqual(res.body.listings.cutShare, 18.4);
    res = mkRes(); await market({ query: { state: 'PA', county: 'Montgomery County' } }, res); assert.strictEqual(res.body.listings.area, 'county');
    res = mkRes(); await market({ query: { state: 'PA', county: 'Nowhere' } }, res); assert.strictEqual(res.body.listings.area, 'state');
    res = mkRes(); await market({ query: { state: 'P1' } }, res); assert.strictEqual(res.code, 400);
    fsx.writeFileSync(fhfaPath, JSON.stringify({ counties: { '42091': { date: '2025-01-01', change1y: 4.6, change5y: 51.7 } }, states: { PA: { date: '2026-07-01', change1y: 5.1 } } })); delete require.cache[fhfaPath]; delete require.cache[require.resolve('../api/market.js')];
    seen.length = 0; res = mkRes(); await require('../api/market.js')({ query: { state: 'PA', fips: '42091', county: 'Montgomery' } }, res);
    assert.strictEqual(res.body.prices.county.change1y, 4.6); assert.strictEqual(res.body.prices.state.change1y, 5.1); assert.strictEqual(seen.length, 0);
  } finally { fsx.writeFileSync(redfinPath, keep); fsx.writeFileSync(fhfaPath, fhfaKeep); }
  console.log('server functions: all checks pass');
})().catch(e => { console.error(e); process.exit(1); });
