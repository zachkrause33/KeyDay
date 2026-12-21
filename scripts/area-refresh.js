// Builds data/areas/<STATE>.json: home sales by zip code and by town, from Redfin's Data Center market tracker files
// (all home types, not seasonally adjusted, the latest period Redfin has for each place: a rolling 90 days for zip codes).
// Redfin allows reuse with a citation and link: https://www.redfin.com/news/data-center/
// Run by .github/workflows/area-data.yml once a month (and by hand from the Actions tab). The files are large, so this
// streams them and keeps only the latest row for each place.
// Usage: node scripts/area-refresh.js                 (downloads from Redfin)
//        node scripts/area-refresh.js zips.tsv cities.tsv   (local files, plain or .gz, for testing)
const fs = require('fs'), path = require('path'), zlib = require('zlib'), readline = require('readline'), https = require('https');
const BASE = 'https://redfin-public-data.s3.us-west-2.amazonaws.com/redfin_market_tracker/';
const FILES = { zip: 'zip_code_market_tracker.tsv000.gz', town: 'city_market_tracker.tsv000.gz' };
const OUT = path.join(__dirname, '..', 'data', 'areas');
// Each place is stored as an array in this order, to keep the files small.
const FIELDS = ['name', 'end', 'sale', 'saleYoY', 'list', 'days', 'daysYoY', 'drops', 'dropsYoY', 'sold', 'forSale'];

const norm = h => String(h).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const townKey = t => String(t || '').toLowerCase().replace(/\b(township|borough|city|town|village)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const numv = v => { const s = String(v == null ? '' : v).trim(); if (!s || s === 'NA' || s === 'NaN' || s === '\\N') return null; const x = Number(s); return isFinite(x) ? x : null; };
const r1 = x => x == null ? null : Math.round(x * 10) / 10;
// Redfin's tracker gives year-over-year price change and price-drop share as fractions (0.05 = 5%).
const asPct = x => x == null ? null : Math.abs(x) <= 3 ? r1(x * 100) : r1(x);

function openStream(src) {
  const unzip = s => /\.gz$/.test(src) ? s.pipe(zlib.createGunzip()) : s;
  if (!/^https?:/.test(src)) return Promise.resolve(unzip(fs.createReadStream(src)));
  return new Promise((res, rej) => https.get(src, { headers: { 'user-agent': 'home-buying-planner/1.0' } }, r => {
    if (r.statusCode !== 200) { r.resume(); return rej(new Error(`http_${r.statusCode} for ${src}`)); }
    res(unzip(r));
  }).on('error', rej));
}

// Reads one tracker file and returns Map(state -> Map(key -> row array)), the latest period for each place.
async function readTracker(src, kind) {
  const rl = readline.createInterface({ input: await openStream(src), crlfDelay: Infinity });
  let col = null, rows = 0; const best = new Map();
  for await (const line of rl) {
    if (!col) { col = Object.fromEntries(line.split('\t').map((h, i) => [norm(h.replace(/"/g, '')), i])); continue; }
    if (line.indexOf('All Residential') < 0) continue; // the one home-type row we keep; skips most of the file cheaply
    const f = line.split('\t').map(v => v.replace(/^"|"$/g, ''));
    const g = k => col[k] == null ? '' : f[col[k]];
    if (g('property_type') !== 'All Residential') continue;
    if (/^(t|true)$/i.test(g('is_seasonally_adjusted'))) continue;
    const st = String(g('state_code')).toUpperCase(); if (!/^[A-Z]{2}$/.test(st)) continue;
    const region = g('region'), end = String(g('period_end')).slice(0, 10); if (!end) continue;
    let key, name;
    if (kind === 'zip') { const m = region.match(/\b(\d{5})\b/); if (!m) continue; key = m[1]; name = m[1]; }
    else { name = (g('city') || region.replace(/,\s*[A-Z]{2}$/, '')).trim(); key = townKey(name); if (!key) continue; }
    if (!best.has(st)) best.set(st, new Map());
    const m = best.get(st), prev = m.get(key);
    if (prev && prev[1] >= end) continue;
    m.set(key, [name, end, numv(g('median_sale_price')), asPct(numv(g('median_sale_price_yoy'))), numv(g('median_list_price')),
      numv(g('median_dom')), numv(g('median_dom_yoy')), asPct(numv(g('price_drops'))), asPct(numv(g('price_drops_yoy'))), numv(g('homes_sold')), numv(g('inventory'))]);
    rows++;
  }
  if (!col) throw new Error('empty file: ' + src);
  for (const k of ['region', 'state_code', 'period_end', 'property_type', 'median_sale_price']) if (col[k] == null) throw new Error(`column "${k}" not found in ${src}; Redfin may have changed the file`);
  return { best, rows };
}

async function build(zipSrc, townSrc) {
  const [z, t] = await Promise.all([readTracker(zipSrc || BASE + FILES.zip, 'zip'), readTracker(townSrc || BASE + FILES.town, 'town')]);
  const states = new Set([...z.best.keys(), ...t.best.keys()]);
  if (states.size < 40) throw new Error(`only ${states.size} states found; the files look incomplete`);
  const updated = new Date().toISOString().slice(0, 10), out = {};
  for (const st of states) out[st] = { source: 'Redfin Data Center', sourceUrl: 'https://www.redfin.com/news/data-center/', updated, fields: FIELDS,
    zips: Object.fromEntries(z.best.get(st) || []), towns: Object.fromEntries(t.best.get(st) || []) };
  return out;
}

async function main() {
  const data = await build(process.argv[2], process.argv[3]);
  fs.mkdirSync(OUT, { recursive: true });
  let zips = 0, towns = 0;
  for (const [st, d] of Object.entries(data)) { fs.writeFileSync(path.join(OUT, st + '.json'), JSON.stringify(d)); zips += Object.keys(d.zips).length; towns += Object.keys(d.towns).length; }
  console.log(`Saved ${zips} zip codes and ${towns} towns in ${Object.keys(data).length} states to data/areas/`);
}
module.exports = { build, readTracker, townKey, FIELDS };
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
