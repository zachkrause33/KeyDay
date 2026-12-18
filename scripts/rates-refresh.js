// Saves today's average mortgage rates to data/rates.json for api/rates.js.
// Daily: Optimal Blue Mortgage Market Indices on FRED. Weekly backup: Freddie Mac's survey on FRED.
// Run by .github/workflows/rates.yml every weekday (Vercel's servers can't reach FRED, so the site reads this file).
const fs = require('fs'), path = require('path'), https = require('https');
const { parseCsv, summarize, SERIES, WEEKLY } = require('../api/rates.js');
const OUT = path.join(__dirname, '..', 'data', 'rates.json');
const get = url => new Promise((res, rej) => https.get(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; home-buying-planner/1.0)' } }, r => {
  if (r.statusCode !== 200) { r.resume(); return rej(new Error(`http_${r.statusCode} for ${url}`)); }
  let s = ''; r.on('data', d => s += d); r.on('end', () => res(s)); }).on('error', rej));
async function main() {
  const start = new Date(Date.now() - 50 * 864e5).toISOString().slice(0, 10), url = id => `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${start}`;
  const programs = {};
  for (const [k, id] of Object.entries(SERIES)) { try { const s = summarize(parseCsv(await get(url(id)))); if (s) programs[k] = s; } catch (e) { console.error(id, e.message); } }
  let weekly = null; try { weekly = summarize(parseCsv(await get(url(WEEKLY)))); } catch (e) { console.error(WEEKLY, e.message); }
  if (!programs.conventional && !weekly) throw new Error('no rates downloaded');
  fs.writeFileSync(OUT, JSON.stringify({ programs, weekly, updated: new Date().toISOString() }));
  console.log('Saved rates:', Object.keys(programs).join(', '), programs.conventional ? `conventional ${programs.conventional.rate}% on ${programs.conventional.date}` : '');
}
main().catch(e => { console.error(e.message); process.exit(1); });
