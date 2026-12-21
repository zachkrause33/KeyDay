// GET /api/areas?state=PA                    -> every county in the state (Redfin, monthly)
// GET /api/areas?state=PA&q=18964,Souderton  -> up to 4 zip codes, towns or counties, side by side
// Market numbers only (prices, time to sell, price cuts, sales). Never anything about the people who live there.
// Sources: data/redfin.json (counties and states) and data/areas/<STATE>.json (zip codes and towns), both refreshed
// monthly by GitHub Actions from Redfin's Data Center. Redfin allows reuse with a citation and link.
const fs = require('fs'), path = require('path');
const REDFIN = require('../data/redfin.json');
const { countyKey } = require('../scripts/redfin-refresh.js');
const { townKey } = require('../scripts/area-refresh.js');
const ST = /^[A-Z]{2}$/, MAX = 4;
const r1 = x => x == null ? null : Math.round(x * 10) / 10;

const local = {};
function areasFor(st) {
  if (local[st] !== undefined) return local[st];
  try { local[st] = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'areas', st + '.json'), 'utf8')); } catch (e) { local[st] = null; }
  return local[st];
}
// A county from data/redfin.json, in the same shape as a zip code or town.
function countyOut(rec, q) {
  if (!rec) return null;
  return { q, type: 'county', name: rec.name.replace(/,\s*[A-Z]{2}$/, ''), end: rec.month, monthly: true,
    sale: rec.sale, saleYoY: rec.sale && rec.saleYearAgo ? r1((rec.sale / rec.saleYearAgo - 1) * 100) : null, list: rec.list,
    days: rec.days, daysYoY: rec.days != null && rec.daysYearAgo != null ? r1(rec.days - rec.daysYearAgo) : null,
    drops: rec.drops == null ? null : r1(rec.drops), dropsYoY: rec.drops != null && rec.dropsYearAgo != null ? r1(rec.drops - rec.dropsYearAgo) : null, sold: null, forSale: rec.forSale };
}
function rowOut(arr, fields, q, type) {
  const o = { q, type }; fields.forEach((f, i) => { o[f] = arr[i]; });
  o.thin = o.sold != null && o.sold < 5; // too few sales for the numbers to mean much
  return o;
}
function lookup(st, q) {
  const A = areasFor(st), raw = q.trim();
  if (/^\d{5}$/.test(raw)) { const z = A && A.zips[raw]; return z ? rowOut(z, A.fields, raw, 'zip') : { q: raw, type: 'zip', missing: true, noFile: !A }; }
  const c = countyOut((REDFIN.counties || {})[countyKey(st, raw)], raw);
  if (c && /county|parish|borough/i.test(raw)) return c;
  const t = A && A.towns[townKey(raw)];
  if (t) return rowOut(t, A.fields, raw, 'town');
  return c || { q: raw, type: 'town', missing: true, noFile: !A };
}

module.exports = (req, res) => {
  const qs = req.query || {}, st = String(qs.state || '').toUpperCase();
  if (!ST.test(st)) return res.status(400).json({ error: 'state' });
  const items = String(qs.q || '').split(',').map(s => s.trim()).filter(Boolean);
  if (items.some(s => !/^(\d{5}|[A-Za-z][A-Za-z .'-]{1,39})$/.test(s))) return res.status(400).json({ error: 'q', message: 'Use 5-digit zip codes or town names.' });
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=172800');
  const A = areasFor(st), src = { source: 'Redfin, a national real estate brokerage', sourceUrl: 'https://www.redfin.com/news/data-center/', countiesUpdated: REDFIN.updated, areasUpdated: A ? A.updated : null };
  if (items.length) return res.status(200).json({ state: st, results: items.slice(0, MAX).map(q => lookup(st, q)), ...src });
  const counties = Object.entries(REDFIN.counties || {}).filter(([k]) => k.startsWith(st + '|')).map(([, rec]) => countyOut(rec, rec.name.replace(/,\s*[A-Z]{2}$/, '')))
    .sort((a, b) => a.name.localeCompare(b.name));
  res.status(200).json({ state: st, counties, hasLocal: !!A, ...src });
};
module.exports.lookup = lookup;
module.exports.countyOut = countyOut;
