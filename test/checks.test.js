// /api/checks: FEMA flood zone by map point, and RentCast's value estimate with similar listings.
const assert = require('assert');
const api = require('../api/checks.js');
const call = q => new Promise(res => { const h = {}; api({ query: q, headers: {} }, { setHeader: (k, v) => { h[k] = v; }, status: c => ({ json: j => res({ code: c, body: j, headers: h }) }) }); });
(async () => {
  const realFetch = global.fetch; let seen = '';
  // Flood: a point in zone AE plus a touching zone X area; the riskier zone wins.
  global.fetch = async url => { seen = String(url); return { ok: true, json: async () => ({ features: [{ attributes: { FLD_ZONE: 'X', ZONE_SUBTY: 'AREA OF MINIMAL FLOOD HAZARD', SFHA_TF: 'F' } }, { attributes: { FLD_ZONE: 'AE', ZONE_SUBTY: '', SFHA_TF: 'T' } }] }) }; };
  let r = await call({ kind: 'flood', lat: '40.33', lng: '-75.33' });
  assert.strictEqual(r.code, 200); assert.strictEqual(r.body.zone, 'AE'); assert.strictEqual(r.body.sfha, true);
  assert.ok(/MapServer\/28\/query/.test(seen) && /esriGeometryPoint/.test(seen), 'asks FEMA\'s flood hazard layer at the point');
  global.fetch = async () => ({ ok: true, json: async () => ({ features: [{ attributes: { FLD_ZONE: 'X', ZONE_SUBTY: '0.2 PCT ANNUAL CHANCE FLOOD HAZARD', SFHA_TF: 'F' } }] }) });
  r = await call({ kind: 'flood', lat: '40.33', lng: '-75.33' }); assert.strictEqual(r.body.moderate, true); assert.strictEqual(r.body.sfha, false);
  global.fetch = async () => ({ ok: true, json: async () => ({ features: [] }) });
  r = await call({ kind: 'flood', lat: '40.33', lng: '-75.33' }); assert.strictEqual(r.body.mapped, false);
  r = await call({ kind: 'flood', lat: '0', lng: '0' }); assert.strictEqual(r.code, 400, 'outside the U.S.');
  // Comps: no key means demo; with a key, listed prices come back without agent names.
  delete process.env.RENTCAST_API_KEY;
  r = await call({ kind: 'comps', address: '12 Main St, Lansdale, PA 19446' }); assert.strictEqual(r.body.demo, true);
  process.env.RENTCAST_API_KEY = 'test';
  global.fetch = async url => { seen = String(url); return { ok: true, status: 200, json: async () => ({ price: 400000, priceRangeLow: 370000, priceRangeHigh: 430000,
    comparables: [{ formattedAddress: '1 A St, Town, PA', price: 399000, bedrooms: 3, bathrooms: 2, squareFootage: 1600, status: 'Inactive', removedDate: '2026-10-01T00:00:00Z', distance: 0.4321, listingAgent: { name: 'X' } }] }) }; };
  r = await call({ kind: 'comps', address: '12 Main St, Lansdale, PA 19446', beds: '3', sqft: '1650', type: 'Single Family' });
  assert.strictEqual(r.body.low, 370000); assert.strictEqual(r.body.list[0].miles, 0.43); assert.ok(!JSON.stringify(r.body).includes('listingAgent'));
  assert.ok(/avm\/value/.test(seen) && /bedrooms=3/.test(seen) && /propertyType=Single\+Family/.test(seen));
  assert.ok(/s-maxage=604800/.test(r.headers['Cache-Control']), 'cached a week so the same house costs one request');
  r = await call({ kind: 'nope' }); assert.strictEqual(r.code, 400);
  global.fetch = realFetch; delete process.env.RENTCAST_API_KEY;
  console.log('checks: all checks passed');
})().catch(e => { console.error(e); process.exit(1); });
