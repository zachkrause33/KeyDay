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
  const rates = require('../api/rates.js');
  const days = n => { const d = new Date(Date.UTC(2026, 11, 15)); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  const csv = base => 'observation_date,X\n' + [40, 31, 30, 8, 7, 1, 0].map((n, i) => `${days(n)},${n === 1 ? '.' : (base + i * 0.01).toFixed(3)}`).join('\n');
  global.fetch = async url => { assert.ok(url.startsWith('https://fred.stlouisfed.org/graph/fredgraph.csv?id=')); return { ok: true, status: 200, text: async () => csv(url.includes('FHA') ? 6.5 : 7) }; };
  res = mkRes(); await rates({ headers: {} }, res);
  assert.strictEqual(res.code, 200); assert.strictEqual(res.body.programs.conventional.rate, 7.06); assert.strictEqual(res.body.programs.conventional.date, days(0));
  assert.strictEqual(res.body.programs.conventional.weekAgo, 7.04); assert.strictEqual(res.body.programs.conventional.monthAgo, 7.02); assert.strictEqual(res.body.programs.fha.rate, 6.56);
  assert.ok(/s-maxage/.test(res.headers['Cache-Control'])); assert.ok(res.body.weekly);
  global.fetch = async () => ({ ok: false, status: 500, text: async () => '' });
  res = mkRes(); await rates({ headers: {} }, res); assert.strictEqual(res.code, 502);
  console.log('server functions: all checks pass');
})().catch(e => { console.error(e); process.exit(1); });
