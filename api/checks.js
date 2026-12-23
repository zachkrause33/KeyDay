// GET /api/checks?kind=flood&lat=40.3&lng=-75.3
//   FEMA's National Flood Hazard Layer: the flood zone at the house's spot on the map. Free U.S. government data, no key.
// GET /api/checks?kind=comps&address=...&beds=3&baths=2&sqft=1650&type=Single%20Family
//   RentCast's value estimate: an automated range plus similar homes LISTED nearby (listed prices, not confirmed sales).
//   One RentCast request; cached a week at Vercel's edge so the same house doesn't cost again.
// Both are market and map facts only, never anything about who lives nearby.
const { allow } = require('./_util.js');
const { useRentcast } = require('./_usage.js');
const NFHL = 'https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query';
const num = x => (x == null || x === '' || isNaN(Number(x)) ? null : Number(x));
const SFHA = /^(A|AE|AH|AO|AR|A99|V|VE)/;

async function flood(lat, lng) {
  const qs = new URLSearchParams({ geometry: JSON.stringify({ x: lng, y: lat }), geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects',
    outFields: 'FLD_ZONE,ZONE_SUBTY,SFHA_TF', returnGeometry: 'false', f: 'json' });
  const r = await fetch(`${NFHL}?${qs}`, { headers: { 'user-agent': 'home-buying-planner/1.0' }, signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw new Error('fema_' + r.status);
  const j = await r.json(); if (j.error) throw new Error('fema_error');
  const f = (j.features || []).map(x => x.attributes || {});
  if (!f.length) return { zone: null, mapped: false }; // no digital flood map here, or outside every mapped zone
  // A point can touch more than one area; the riskiest one is what a lender goes by.
  const pick = f.find(a => a.SFHA_TF === 'T' || SFHA.test(a.FLD_ZONE || '')) || f[0];
  const zone = String(pick.FLD_ZONE || '').trim(), sub = String(pick.ZONE_SUBTY || '').trim();
  return { zone, subtype: sub || null, sfha: pick.SFHA_TF === 'T' || SFHA.test(zone), moderate: zone === 'X' && /0\.2/.test(sub), mapped: true };
}

function compsOut(j) {
  const list = (j.comparables || []).map(c => ({ address: c.formattedAddress || '', beds: num(c.bedrooms), baths: num(c.bathrooms), sqft: num(c.squareFootage), year: num(c.yearBuilt),
    price: num(c.price), status: c.status || null, listed: (c.listedDate || '').slice(0, 10) || null, removed: (c.removedDate || '').slice(0, 10) || null, dom: num(c.daysOnMarket),
    miles: c.distance != null ? Math.round(num(c.distance) * 100) / 100 : null })).filter(c => c.price).slice(0, 8);
  return { estimate: num(j.price), low: num(j.priceRangeLow), high: num(j.priceRangeHigh), list, count: (j.comparables || []).length };
}

module.exports = async (req, res) => {
  const q = req.query || {}, kind = String(q.kind || '');
  if (kind === 'flood') {
    const lat = num(q.lat), lng = num(q.lng);
    if (lat == null || lng == null || lat < 17 || lat > 72 || lng < -180 || lng > -64) return res.status(400).json({ error: 'coords' });
    if (!allow(req, 'flood', 100)) return res.status(429).json({ error: 'limit' });
    try {
      const out = await flood(lat, lng);
      res.setHeader('Cache-Control', 'public, s-maxage=604800, stale-while-revalidate=604800');
      return res.status(200).json({ ...out, source: 'FEMA National Flood Hazard Layer', sourceUrl: 'https://msc.fema.gov/portal/search', checked: new Date().toISOString().slice(0, 10) });
    } catch (e) { return res.status(502).json({ error: 'flood_unavailable', detail: String(e && e.message || '').slice(0, 40) }); }
  }
  if (kind === 'comps') {
    const address = String(q.address || '').slice(0, 200);
    if (!/\d/.test(address)) return res.status(400).json({ error: 'address' });
    const key = process.env.RENTCAST_API_KEY;
    if (!key) return res.status(200).json({ demo: true, message: 'The nearby-listings check is not switched on yet.' });
    if (!allow(req, 'comps', 10)) return res.status(429).json({ error: 'limit' });
    const cap = await useRentcast(1);
    if (!cap.ok) return res.status(429).json({ error: 'monthly_cap', message: cap.message });
    const qs = new URLSearchParams({ address, compCount: '10' });
    const TYPES = ['Single Family', 'Condo', 'Townhouse', 'Manufactured', 'Multi-Family'];
    if (TYPES.includes(q.type)) qs.set('propertyType', q.type);
    for (const [k, n] of [['bedrooms', q.beds], ['bathrooms', q.baths], ['squareFootage', q.sqft]]) if (num(n) > 0 && num(n) < 50000) qs.set(k, String(num(n)));
    try {
      const r = await fetch(`https://api.rentcast.io/v1/avm/value?${qs}`, { headers: { 'X-Api-Key': key, accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
      if (r.status === 404) return res.status(200).json({ none: true });
      if (!r.ok) return res.status(502).json({ error: 'comps_failed', detail: 'rentcast_' + r.status });
      res.setHeader('Cache-Control', 'public, s-maxage=604800, stale-while-revalidate=604800');
      return res.status(200).json({ ...compsOut(await r.json()), source: 'RentCast', checked: new Date().toISOString().slice(0, 10) });
    } catch (e) { return res.status(502).json({ error: 'comps_failed', detail: String(e && e.message || '').slice(0, 40) }); }
  }
  return res.status(400).json({ error: 'kind' });
};
module.exports.flood = flood;
module.exports.compsOut = compsOut;
