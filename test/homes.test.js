// "Homes that fit my budget" server search, with a fake RentCast: no keys or network needed.
const assert = require('assert');
const homes = require('../api/homes.js');
const mkRes = () => { const r = { code: 0, body: null, headers: {} }; r.status = c => { r.code = c; return r; }; r.json = b => { r.body = b; return r; }; r.setHeader = (k, v) => { r.headers[k] = v; }; return r; };
const req = q => ({ query: q, headers: { 'x-forwarded-for': '5.6.7.8' } });
(async () => {
  // The browser's search becomes RentCast's query; bad input is turned away before any charge.
  let b = homes.buildQuery({ zip: '19446', state: 'pa', min: '250000', max: '420000', beds: '3', baths: '2', type: 'Single Family' });
  assert.ok(!b.error, b.error); assert.strictEqual(b.area, '19446, PA');
  const p = new URLSearchParams(b.path.split('?')[1]);
  assert.strictEqual(p.get('zipCode'), '19446'); assert.strictEqual(p.get('state'), 'PA'); assert.strictEqual(p.get('status'), 'Active');
  assert.strictEqual(p.get('price'), '250000:420000'); assert.strictEqual(p.get('bedrooms'), '3:20'); assert.strictEqual(p.get('bathrooms'), '2:20');
  assert.strictEqual(p.get('propertyType'), 'Single Family'); assert.strictEqual(p.get('limit'), '100');
  b = homes.buildQuery({ city: 'Lansdale', state: 'PA', min: 0, max: 400000 }); assert.strictEqual(b.area, 'Lansdale, PA'); assert.ok(b.path.includes('city=Lansdale'));
  for (const bad of [{ zip: '19446', min: 0, max: 400000 }, { zip: '1944', state: 'PA', min: 0, max: 400000 }, { state: 'PA', min: 0, max: 400000 },
    { city: 'Lansdale; drop', state: 'PA', min: 0, max: 400000 }, { zip: '19446', state: 'PA', min: 500000, max: 400000 }, { zip: '19446', state: 'PA', min: 0, max: 400000, type: 'Castle' }])
    assert.ok(homes.buildQuery(bad).error, JSON.stringify(bad));
  // Only listing facts come back: no agent or office names, nothing inactive or without a price.
  const t = homes.trimListing({ id: 'x1', formattedAddress: '5 Oak St, Lansdale, PA 19446', state: 'PA', price: 389000, bedrooms: 3, bathrooms: 2, hoa: { fee: 40 }, daysOnMarket: 9, status: 'Active', listingAgent: { name: 'A Person', phone: '555' }, listingOffice: { name: 'An Office' } });
  assert.strictEqual(t.price, 389000); assert.strictEqual(t.hoa, 40); assert.strictEqual(t.dom, 9);
  assert.ok(!JSON.stringify(t).includes('Person') && !JSON.stringify(t).includes('Office'));
  assert.strictEqual(homes.trimListing({ formattedAddress: '1 A St', price: 300000, status: 'Inactive' }), null);
  assert.strictEqual(homes.trimListing({ formattedAddress: '1 A St' }), null);
  // No key yet: says so, and asks nobody.
  delete process.env.RENTCAST_API_KEY;
  let res = mkRes(); await homes(req({ zip: '19446', state: 'PA', min: 200000, max: 400000 }), res);
  assert.strictEqual(res.code, 200); assert.strictEqual(res.body.demo, true);
  res = mkRes(); await homes(req({ zip: 'abc', state: 'PA', min: 0, max: 400000 }), res); assert.strictEqual(res.code, 400);
  // With a key: one request, the trimmed list, cached for a day.
  process.env.RENTCAST_API_KEY = 'test'; let calls = 0;
  global.fetch = async url => { calls++; assert.ok(url.startsWith('https://api.rentcast.io/v1/listings/sale?')); return { ok: true, status: 200, json: async () => [
    { id: 'a', formattedAddress: '5 Oak St, Lansdale, PA 19446', state: 'PA', price: 389000, status: 'Active' },
    { id: 'b', formattedAddress: '9 Elm St, Lansdale, PA 19446', state: 'PA', price: 0, status: 'Active' }] }; };
  res = mkRes(); await homes(req({ zip: '19446', state: 'PA', min: 200000, max: 400000 }), res);
  assert.strictEqual(calls, 1); assert.strictEqual(res.code, 200); assert.strictEqual(res.body.listings.length, 1); assert.ok(/s-maxage=86400/.test(res.headers['Cache-Control']));
  // RentCast refuses: a plain message and only the status code as detail, never the key.
  global.fetch = async () => ({ ok: false, status: 401, json: async () => ({}) });
  res = mkRes(); await homes(req({ zip: '19446', state: 'PA', min: 200000, max: 400000 }), res);
  assert.strictEqual(res.code, 502); assert.strictEqual(res.body.detail, 'rentcast_401'); assert.ok(!JSON.stringify(res.body).includes('test'));
  console.log('homes: all checks passed');
})().catch(e => { console.error(e); process.exit(1); });
