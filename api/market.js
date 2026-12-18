// GET /api/market?state=PA&fips=42091&county=Montgomery
// Home price trends and how fast homes are selling:
//  - FHFA House Price Index, county (yearly) and state (quarterly), from FRED. U.S. government data.
//  - Redfin Data Center: median days on market, share of listings with price drops, median list and sale price,
//    homes for sale, by county (falls back to the state). Redfin allows reuse with a citation and link.
//    Refreshed monthly into data/redfin.json by .github/workflows/redfin.yml.
// No key needed. Cached a day at Vercel's edge.
const REDFIN = require('../data/redfin.json');
const FHFA = (() => { try { return require('../data/fhfa.json'); } catch (e) { return { counties: {}, states: {} }; } })();
const { countyKey } = require('../scripts/redfin-refresh.js');
const ST = /^[A-Z]{2}$/;
const csvUrl = (id, start) => `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${start}`;
function parseCsv(text) {
  return String(text || '').trim().split(/\r?\n/).slice(1).map(l => l.split(','))
    .map(([d, v]) => ({ date: d, value: Number(v) })).filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && isFinite(r.value));
}
let lastErr = '';
async function series(id, start) {
  try { return await series0(id, start); } catch (e) { lastErr = `${id}: ${e.name === 'TimeoutError' ? 'timeout' : e.message}`.slice(0, 80); throw e; }
}
async function series0(id, start) {
  const r = await fetch(csvUrl(id, start), { headers: { 'user-agent': 'Mozilla/5.0 (compatible; home-buying-planner/1.0)', accept: 'text/csv,*/*' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('fred_' + r.status);
  const rows = parseCsv(await r.text());
  if (!rows.length) throw new Error('empty');
  return rows;
}
const r1 = x => Math.round(x * 10) / 10;
const pctChange = (now, then) => then ? r1((now / then - 1) * 100) : null;
// Index summary: latest value, change over 1 and 5 years, and the points for a small chart.
function hpi(rows, perYear) {
  const last = rows[rows.length - 1], at = n => rows[rows.length - 1 - n];
  return { date: last.date, change1y: at(perYear) ? pctChange(last.value, at(perYear).value) : null, change5y: at(perYear * 5) ? pctChange(last.value, at(perYear * 5).value) : null,
    points: rows.slice(-perYear * 10).map(r => [r.date, r1(r.value)]) };
}

// Redfin's summary for a county or state, in the shape the page uses.
function redfin(rec, area) {
  if (!rec) return null;
  const m = (v, y) => v == null ? null : { date: rec.month, value: v, yearAgo: y == null ? null : y };
  return { area, name: rec.name, days: m(rec.days, rec.daysYearAgo), price: m(rec.list, rec.listYearAgo), sale: m(rec.sale, rec.saleYearAgo), active: m(rec.forSale, rec.forSaleYearAgo), cutShare: rec.drops, cutShareYearAgo: rec.dropsYearAgo };
}

module.exports = async (req, res) => {
  const state = String((req.query && req.query.state) || '').toUpperCase(), fips = String((req.query && req.query.fips) || '').replace(/\D/g, '');
  if (!ST.test(state)) return res.status(400).json({ error: 'state' });
  const long = new Date(Date.now() - 12 * 365 * 864e5).toISOString().slice(0, 10);
  const county = fips.length === 5 ? fips : null;
  const name = String((req.query && req.query.county) || '').slice(0, 60);
  // FHFA from data/fhfa.json (saved monthly by .github/workflows/market-data.yml); live FRED only if that file is empty.
  const haveFile = Object.keys(FHFA.states || {}).length > 0;
  const [cHpi, sHpi] = haveFile ? [county ? (FHFA.counties || {})[county] || null : null, (FHFA.states || {})[state] || null] : await Promise.all([
    county ? series(`ATNHPIUS${county}A`, long).then(r => hpi(r, 1)).catch(() => null) : null,
    series(`${state}STHPI`, long).then(r => hpi(r, 4)).catch(() => null)
  ]);
  const cList = name ? redfin((REDFIN.counties || {})[countyKey(state, name)], 'county') : null, sList = redfin((REDFIN.states || {})[state], 'state');
  if (!cHpi && !sHpi && !cList && !sList) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({ error: 'market_unavailable' }); }
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=172800');
  res.status(200).json({
    state, fips: county, prices: { county: cHpi, state: sHpi }, listings: cList ? { area: 'county', ...cList } : sList ? { area: 'state', ...sList } : null, stateListings: sList,
    source: { prices: 'FHFA House Price Index (U.S. Federal Housing Finance Agency), via FRED', listings: 'Redfin, a national real estate brokerage', listingsUrl: REDFIN.sourceUrl, listingsUpdated: REDFIN.updated, url: 'https://fred.stlouisfed.org' },
    checked: new Date().toISOString(), ...(lastErr && !cHpi && !sHpi ? { pricesError: lastErr } : {})
  });
};
module.exports.hpi = hpi;
module.exports.redfin = redfin;
