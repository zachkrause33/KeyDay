// GET /api/market?state=PA&fips=42091
// Home price trends and how fast homes are selling, from public data on FRED (Federal Reserve Bank of St. Louis):
//  - FHFA House Price Index: county (yearly) and state (quarterly). U.S. government data.
//  - Realtor.com Housing Inventory: median days on market, median listing price, active listings and listings with
//    a price cut, by county (falls back to the state). Monthly.
// No key needed. Cached a day at Vercel's edge.
const ST = /^[A-Z]{2}$/;
const csvUrl = (id, start) => `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${start}`;
function parseCsv(text) {
  return String(text || '').trim().split(/\r?\n/).slice(1).map(l => l.split(','))
    .map(([d, v]) => ({ date: d, value: Number(v) })).filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && isFinite(r.value));
}
async function series(id, start) {
  const r = await fetch(csvUrl(id, start), { headers: { 'user-agent': 'home-buying-planner/1.0' } });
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
// Monthly listing metric: latest value and the same month a year earlier.
function monthly(rows) { const last = rows[rows.length - 1], ago = rows[rows.length - 13]; return { date: last.date, value: last.value, yearAgo: ago ? ago.value : null }; }

async function listings(suffix, start) {
  const ids = { days: 'MEDDAYONMAR', price: 'MEDLISPRI', active: 'ACTLISCOU', cuts: 'PRIREDCOU' };
  const got = await Promise.all(Object.values(ids).map(p => series(p + suffix, start).then(monthly).catch(() => null)));
  if (!got.some(Boolean)) return null;
  const [days, price, active, cuts] = got;
  return { days, price, active, cutShare: cuts && active && active.value ? r1(cuts.value / active.value * 100) : null, cutShareYearAgo: cuts && active && cuts.yearAgo && active.yearAgo ? r1(cuts.yearAgo / active.yearAgo * 100) : null };
}

module.exports = async (req, res) => {
  const state = String((req.query && req.query.state) || '').toUpperCase(), fips = String((req.query && req.query.fips) || '').replace(/\D/g, '');
  if (!ST.test(state)) return res.status(400).json({ error: 'state' });
  const long = new Date(Date.now() - 12 * 365 * 864e5).toISOString().slice(0, 10), short = new Date(Date.now() - 800 * 864e5).toISOString().slice(0, 10);
  const county = fips.length === 5 ? fips : null;
  const [cHpi, sHpi, cList, sList] = await Promise.all([
    county ? series(`ATNHPIUS${county}A`, long).then(r => hpi(r, 1)).catch(() => null) : null,
    series(`${state}STHPI`, long).then(r => hpi(r, 4)).catch(() => null),
    county ? listings(String(Number(county)), short) : null, // Realtor.com drops the leading zero (for example 9003)
    listings(state, short)
  ]);
  if (!cHpi && !sHpi && !cList && !sList) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({ error: 'market_unavailable' }); }
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=172800');
  res.status(200).json({
    state, fips: county, prices: { county: cHpi, state: sHpi }, listings: cList ? { area: 'county', ...cList } : sList ? { area: 'state', ...sList } : null, stateListings: sList,
    source: { prices: 'FHFA House Price Index (U.S. Federal Housing Finance Agency), via FRED', listings: 'Realtor.com Housing Inventory Core Metrics, via FRED', url: 'https://fred.stlouisfed.org' },
    checked: new Date().toISOString()
  });
};
module.exports.hpi = hpi;
module.exports.monthly = monthly;
