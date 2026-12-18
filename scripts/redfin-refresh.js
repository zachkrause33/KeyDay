// Downloads Redfin's public Data Center files (monthly, by county and by state) and keeps a small summary in
// data/redfin.json for api/market.js: median days on market, share of active listings with a price drop, median sale
// price, median asking price of new listings and homes for sale, for the latest month plus the change from a year earlier.
// Redfin allows reuse with a citation and link: https://www.redfin.com/news/data-center/
// Run by .github/workflows/redfin.yml once a month (and by hand from the Actions tab).
// Usage: node scripts/redfin-refresh.js            (downloads from Redfin)
//        node scripts/redfin-refresh.js <folder>   (reads the same four files from a local folder, for testing)
const fs = require('fs'), path = require('path'), zlib = require('zlib'), readline = require('readline'), https = require('https');
const BASE = 'https://redfin-public-data.s3.us-west-2.amazonaws.com/redfin_data_center/';
const FILES = { market: { county: 'housing_market/monthly/all_counties.csv', state: 'housing_market/monthly/all_states.csv' },
  drops: { county: 'price_drops/monthly/all_counties.csv', state: 'price_drops/monthly/all_states.csv' } };
const OUT = path.join(__dirname, '..', 'data', 'redfin.json');
const STATE_CODES = { Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO', Connecticut: 'CT', Delaware: 'DE', 'District of Columbia': 'DC', Florida: 'FL', Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN', Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT', Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY' };

// County names as RentCast and Redfin write them reduce to the same key: "PA|montgomery".
const countyKey = (st, name) => `${String(st || '').toUpperCase()}|${String(name || '').toLowerCase().replace(/,.*$/, '').replace(/\b(county|parish|borough|census area|city and borough|municipality|municipio)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim()}`;
// One CSV line into fields; quoted fields may contain commas ("Bergen County, NJ").
function csvLine(line) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) { const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c; }
  out.push(cur.replace(/\r$/, '')); return out;
}
const numv = v => { const s = String(v == null ? '' : v).trim(); if (!s || s === 'NA') return null; const x = Number(s); return isFinite(x) ? x : null; };
function openStream(src) {
  if (!/^https?:/.test(src)) return Promise.resolve(fs.createReadStream(src));
  return new Promise((res, rej) => https.get(src, { headers: { 'accept-encoding': 'gzip', 'user-agent': 'home-buying-planner/1.0' } }, r => {
    if (r.statusCode !== 200) { r.resume(); return rej(new Error(`http_${r.statusCode} for ${src}`)); }
    res(/gzip/.test(r.headers['content-encoding'] || '') ? r.pipe(zlib.createGunzip()) : r);
  }).on('error', rej));
}
// Latest not-seasonally-adjusted row for each region. pick(get) turns a row into the fields we keep.
async function readLatest(src, level, pick) {
  const rl = readline.createInterface({ input: await openStream(src), crlfDelay: Infinity });
  let cols = null; const best = new Map();
  for await (const line of rl) {
    if (!line.trim()) continue;
    const f = csvLine(line);
    if (!cols) { cols = Object.fromEntries(f.map((c, i) => [c.trim().toUpperCase(), i])); continue; }
    const get = k => cols[k] == null ? '' : f[cols[k]];
    if (String(get('IS SEASONALLY ADJUSTED')).toLowerCase() === 'true') continue;
    const month = String(get('PERIOD BEGIN')).slice(0, 10), name = String(get('REGION NAME')).trim();
    const st = level === 'state' ? STATE_CODES[name] : (name.match(/,\s*([A-Z]{2})$/) || [])[1];
    if (!st || !month) continue;
    const key = level === 'state' ? st : countyKey(st, name);
    const prev = best.get(key); if (prev && prev.month >= month) continue;
    best.set(key, { name, month, ...pick(get) });
  }
  if (!cols) throw new Error('empty file: ' + src);
  return best;
}
const fromPct = (v, yoyPct) => v == null || yoyPct == null ? null : Math.round(v / (1 + yoyPct / 100));
const minus = (v, d) => v == null || d == null ? null : Math.round((v - d) * 10) / 10;
const pickMarket = get => { const days = numv(get('MEDIAN DAYS ON MARKET (DAYS)')), sale = numv(get('MEDIAN SALE PRICE NSA ($)')), list = numv(get('MEDIAN NEW LISTING PRICE ($)')), inv = numv(get('INVENTORY'));
  return { days, daysYearAgo: minus(days, numv(get('MEDIAN DAYS ON MARKET YOY (DAYS)'))), sale, saleYearAgo: fromPct(sale, numv(get('MEDIAN SALE PRICE NSA YOY (%)'))),
    list, listYearAgo: fromPct(list, numv(get('MEDIAN NEW LISTING PRICE YOY (%)'))), forSale: inv, forSaleYearAgo: fromPct(inv, numv(get('INVENTORY YOY (%)'))) }; };
const pickDrops = get => { const d = numv(get('PERCENT ACTIVE WITH PRICE DROPS (%)')); return { drops: d, dropsYearAgo: minus(d, numv(get('PERCENT ACTIVE WITH PRICE DROPS YOY (PPTS)'))) }; };
// Join the two files: market numbers plus the price-drop share when it's for the same month.
function join(market, drops) {
  const out = {};
  for (const [k, m] of market) { const d = drops.get(k); out[k] = { ...m, ...(d && d.month === m.month ? { drops: d.drops, dropsYearAgo: d.dropsYearAgo } : { drops: null, dropsYearAgo: null }) }; }
  return out;
}
async function build(from) {
  const src = f => from ? path.join(from, path.basename(path.dirname(path.dirname(f))) + '_' + path.basename(f)) : BASE + f;
  const [mc, ms, dc, ds] = await Promise.all([readLatest(src(FILES.market.county), 'county', pickMarket), readLatest(src(FILES.market.state), 'state', pickMarket),
    readLatest(src(FILES.drops.county), 'county', pickDrops), readLatest(src(FILES.drops.state), 'state', pickDrops)]);
  const states = join(ms, ds), counties = join(mc, dc);
  if (Object.keys(states).length < 40) throw new Error('state file looks incomplete: ' + Object.keys(states).length + ' states');
  return { source: 'Redfin Data Center', sourceUrl: 'https://www.redfin.com/news/data-center/', updated: new Date().toISOString().slice(0, 10), states, counties };
}
async function main() {
  const data = await build(process.argv[2]);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(data));
  console.log(`Saved ${Object.keys(data.states).length} states and ${Object.keys(data.counties).length} counties (latest month ${Object.values(data.states)[0].month}) to data/redfin.json`);
}
module.exports = { countyKey, csvLine, build };
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
