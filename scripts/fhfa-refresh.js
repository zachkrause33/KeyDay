// Downloads FHFA's House Price Index files (U.S. government data) and keeps a small summary in data/fhfa.json:
// counties (yearly, all-transactions index) and states (quarterly, all-transactions index), with the change over one
// and five years and the last ten years of points for a small chart.
// Run by .github/workflows/market-data.yml once a month. Usage: node scripts/fhfa-refresh.js [countyXlsx stateCsv]
const fs = require('fs'), path = require('path'), zlib = require('zlib'), https = require('https');
const COUNTY = 'https://www.fhfa.gov/hpi/download/annual/hpi_at_county.xlsx', STATE = 'https://www.fhfa.gov/hpi/download/quarterly_datasets/hpi_at_state.csv';
const OUT = path.join(__dirname, '..', 'data', 'fhfa.json');
const r1 = x => Math.round(x * 10) / 10, pct = (a, b) => a && b ? r1((a / b - 1) * 100) : null;
function get(url) {
  return new Promise((res, rej) => https.get(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; home-buying-planner/1.0)' } }, r => {
    if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) { r.resume(); return res(get(new URL(r.headers.location, url).href)); }
    if (r.statusCode !== 200) { r.resume(); return rej(new Error(`http_${r.statusCode} for ${url}`)); }
    const parts = []; r.on('data', d => parts.push(d)); r.on('end', () => res(Buffer.concat(parts)));
  }).on('error', rej));
}
const load = src => /^https?:/.test(src) ? get(src) : Promise.resolve(fs.readFileSync(src));
// Minimal .xlsx reader: the first sheet's rows as arrays of strings (enough for FHFA's plain tables).
function xlsxRows(buf) {
  let eocd = -1; for (let i = buf.length - 22; i >= 0; i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('not an xlsx file');
  const n = buf.readUInt16LE(eocd + 10); let p = buf.readUInt32LE(eocd + 16); const ents = {};
  for (let k = 0; k < n; k++) { const method = buf.readUInt16LE(p + 10), csz = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), el = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    ents[buf.slice(p + 46, p + 46 + nl).toString()] = { method, csz, lo }; p += 46 + nl + el + cl; }
  const read = name => { const e = ents[name]; if (!e) return ''; const s = e.lo + 30 + buf.readUInt16LE(e.lo + 26) + buf.readUInt16LE(e.lo + 28), raw = buf.slice(s, s + e.csz); return (e.method === 8 ? zlib.inflateRawSync(raw) : raw).toString('utf8'); };
  const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const ss = [...read('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => unesc(m[1].replace(/<[^>]+>/g, '')));
  const col = ref => ref.replace(/\d+/g, '').split('').reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
  return [...read('xl/worksheets/sheet1.xml').matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map(r => {
    const row = []; for (const c of r[1].matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const v = ((c[3] || '').match(/<v>([^<]*)<\/v>/) || [])[1]; const t = ((c[3] || '').match(/<t[^>]*>([^<]*)<\/t>/) || [])[1];
      row[col(c[1])] = /t="s"/.test(c[2]) ? ss[+v] : v != null ? unesc(v) : t != null ? unesc(t) : ''; }
    return row;
  });
}
function counties(rows) {
  const h = rows.findIndex(r => r.some(x => /^\s*fips/i.test(x || '')) && r.some(x => /^\s*year\s*$/i.test(x || ''))); if (h < 0) throw new Error('county header not found');
  const head = rows[h].map(x => String(x || '').trim().toLowerCase()), iF = head.findIndex(x => /fips/.test(x)), iY = head.indexOf('year'), iH = head.indexOf('hpi');
  const by = {};
  for (const r of rows.slice(h + 1)) { const f = String(r[iF] || '').padStart(5, '0'), y = Number(r[iY]), v = Number(r[iH]); if (!/^\d{5}$/.test(f) || !y || !isFinite(v) || !v) continue; (by[f] = by[f] || []).push([y, v]); }
  const out = {};
  for (const [f, pts] of Object.entries(by)) { pts.sort((a, b) => a[0] - b[0]); const last = pts[pts.length - 1], at = y => (pts.find(p => p[0] === y) || [])[1];
    out[f] = { date: `${last[0]}-01-01`, change1y: pct(last[1], at(last[0] - 1)), change5y: pct(last[1], at(last[0] - 5)), points: pts.slice(-10).map(p => [String(p[0]), r1(p[1])]) }; }
  return out;
}
function states(csv) {
  const by = {};
  for (const line of String(csv).split(/\r?\n/)) { const [st, y, q, v] = line.split(',').map(s => s.replace(/"/g, '').trim()); if (!/^[A-Z]{2}$/.test(st) || !Number(y) || !Number(v)) continue; (by[st] = by[st] || []).push([Number(y), Number(q), Number(v)]); }
  const out = {};
  for (const [st, pts] of Object.entries(by)) { pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const n = pts.length, last = pts[n - 1], date = p => `${p[0]}-${String((p[1] - 1) * 3 + 1).padStart(2, '0')}-01`;
    out[st] = { date: date(last), change1y: n > 4 ? pct(last[2], pts[n - 5][2]) : null, change5y: n > 20 ? pct(last[2], pts[n - 21][2]) : null, points: pts.slice(-40).map(p => [date(p), r1(p[2])]) }; }
  return out;
}
async function build(cSrc, sSrc) {
  const [c, s] = await Promise.all([load(cSrc || COUNTY), load(sSrc || STATE)]);
  const data = { source: 'FHFA House Price Index (U.S. Federal Housing Finance Agency)', sourceUrl: 'https://www.fhfa.gov/data/hpi/datasets', updated: new Date().toISOString().slice(0, 10), counties: counties(xlsxRows(c)), states: states(s) };
  if (Object.keys(data.states).length < 50 || Object.keys(data.counties).length < 1000) throw new Error(`FHFA files look incomplete: ${Object.keys(data.states).length} states, ${Object.keys(data.counties).length} counties`);
  return data;
}
module.exports = { xlsxRows, counties, states, build };
if (require.main === module) build(process.argv[2], process.argv[3]).then(d => { fs.writeFileSync(OUT, JSON.stringify(d)); console.log(`Saved ${Object.keys(d.states).length} states and ${Object.keys(d.counties).length} counties to data/fhfa.json`); }).catch(e => { console.error(e.message); process.exit(1); });
