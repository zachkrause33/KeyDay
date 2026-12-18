// Downloads Redfin's public Data Center market tracker files (county and state, monthly) and keeps a small summary
// in data/redfin.json for api/market.js: median days on market, share of listings with price drops, median list and
// sale price, homes for sale, for the latest month and the same month a year earlier.
// Redfin allows reuse with a citation and link: https://www.redfin.com/news/data-center/
// Run by .github/workflows/redfin.yml once a month (and by hand from the Actions tab). Usage: node scripts/redfin-refresh.js [countyFile stateFile]
const fs = require('fs'), path = require('path'), zlib = require('zlib'), readline = require('readline'), https = require('https');
const BASE = 'https://redfin-public-data.s3.us-west-2.amazonaws.com/redfin_market_tracker/';
const FILES = { county: 'county_market_tracker.tsv000.gz', state: 'state_market_tracker.tsv000.gz' };
const OUT = path.join(__dirname, '..', 'data', 'redfin.json');
const CUTOFF = new Date(Date.now() - 16 * 31 * 864e5).toISOString().slice(0, 10);

// County names as RentCast and Redfin write them reduce to the same key: "PA|montgomery".
const countyKey = (st, name) => `${String(st || '').toUpperCase()}|${String(name || '').toLowerCase().replace(/,.*$/, '').replace(/\b(county|parish|borough|census area|city and borough|municipality|municipio)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim()}`;
const clean = v => String(v == null ? '' : v).replace(/^"|"$/g, '').trim();
const numv = v => { const x = Number(clean(v)); return clean(v) === '' || !isFinite(x) ? null : x; };

function openStream(src) {
  if (/^https?:/.test(src)) return new Promise((res, rej) => https.get(src, r => r.statusCode === 200 ? res(r.pipe(zlib.createGunzip())) : rej(new Error('http_' + r.statusCode))).on('error', rej));
  return Promise.resolve(fs.createReadStream(src).pipe(zlib.createGunzip()));
}
// Keep monthly, all-residential, not seasonally adjusted rows from the last ~16 months, by region and month.
async function readTracker(src, level) {
  const rl = readline.createInterface({ input: await openStream(src), crlfDelay: Infinity });
  let cols = null; const byRegion = new Map();
  for await (const line of rl) {
    const f = line.split('\t');
    if (!cols) { cols = Object.fromEntries(f.map((c, i) => [clean(c).toLowerCase(), i])); continue; }
    const g = k => cols[k] == null ? '' : f[cols[k]];
    if (clean(g('property_type')) !== 'All Residential') continue;
    const sa = clean(g('is_seasonally_adjusted')).toLowerCase(); if (sa === 't' || sa === 'true') continue;
    const dur = numv(g('period_duration')); if (dur != null && dur < 28) continue;
    const month = clean(g('period_begin')).slice(0, 10); if (month < CUTOFF) continue;
    const st = clean(g('state_code')), region = clean(g('region'));
    const key = level === 'state' ? st : countyKey(st, region.replace(/,\s*[A-Z]{2}$/, ''));
    if (!st || !key) continue;
    const rec = { days: numv(g('median_dom')), drops: numv(g('price_drops')), list: numv(g('median_list_price')), sale: numv(g('median_sale_price')), forSale: numv(g('inventory')) };
    if (!byRegion.has(key)) byRegion.set(key, { name: region, months: {} });
    byRegion.get(key).months[month] = rec;
  }
  return byRegion;
}
// Latest month and the same month a year earlier for each region.
function summarize(byRegion) {
  const out = {};
  for (const [key, r] of byRegion) {
    const months = Object.keys(r.months).sort(), last = months[months.length - 1]; if (!last) continue;
    const ago = `${Number(last.slice(0, 4)) - 1}${last.slice(4)}`, now = r.months[last], then = r.months[ago] || null;
    const pct = x => x == null ? null : Math.round(x * 1000) / 10; // Redfin's price_drops is a share from 0 to 1
    out[key] = { name: r.name, month: last, days: now.days, daysYearAgo: then && then.days, drops: pct(now.drops), dropsYearAgo: then && pct(then.drops),
      list: now.list, listYearAgo: then && then.list, sale: now.sale, saleYearAgo: then && then.sale, forSale: now.forSale, forSaleYearAgo: then && then.forSale };
  }
  return out;
}
async function main() {
  const [cSrc, sSrc] = process.argv.slice(2);
  const counties = summarize(await readTracker(cSrc || BASE + FILES.county, 'county'));
  const states = summarize(await readTracker(sSrc || BASE + FILES.state, 'state'));
  if (Object.keys(states).length < 40) throw new Error('state file looks incomplete: ' + Object.keys(states).length + ' states');
  const data = { source: 'Redfin Data Center', sourceUrl: 'https://www.redfin.com/news/data-center/', updated: new Date().toISOString().slice(0, 10), states, counties };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(data));
  console.log(`Saved ${Object.keys(states).length} states and ${Object.keys(counties).length} counties to data/redfin.json`);
}
module.exports = { countyKey, summarize, readTracker };
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
