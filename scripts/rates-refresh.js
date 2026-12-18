// Saves average mortgage rates to data/rates.json for api/rates.js. Run every weekday by .github/workflows/rates.yml.
// - Daily, by loan type: Optimal Blue Mortgage Market Indices through FRED's official API. Needs a free FRED API key
//   saved as the GitHub secret FRED_API_KEY (FRED's website itself refuses cloud servers).
// - Weekly, always: Freddie Mac's Primary Mortgage Market Survey (30-year and 15-year), straight from freddiemac.com.
// Without the key, the weekly 30-year rate is used for every loan type and the site says so.
const fs = require('fs'), path = require('path'), https = require('https');
const { summarize, SERIES } = require('../api/rates.js');
const OUT = path.join(__dirname, '..', 'data', 'rates.json');
const get = url => new Promise((res, rej) => { const q = https.get(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; home-buying-planner/1.0)' }, timeout: 30000 }, r => {
  if (r.statusCode !== 200) { r.resume(); return rej(new Error(`http_${r.statusCode}`)); }
  let s = ''; r.on('data', d => s += d); r.on('end', () => res(s)); }); q.on('timeout', () => q.destroy(new Error('timeout'))); q.on('error', rej); });
// Freddie Mac's history file: date (m/d/yyyy or yyyy-mm-dd), pmms30, pmms15, ... one row per week.
function pmms(csv) {
  const lines = String(csv).trim().split(/\r?\n/), head = lines[0].split(',').map(s => s.trim().toLowerCase()), iD = head.indexOf('date'), i30 = head.indexOf('pmms30'), i15 = head.indexOf('pmms15');
  const iso = d => { const m = d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : d.slice(0, 10); };
  const rows = k => lines.slice(1).map(l => l.split(',').map(x => x.replace(/"/g, '').trim())).map(f => ({ date: iso(String(f[iD] || '').trim()), value: Number(f[k]) })).filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.value > 0).sort((a, b) => a.date.localeCompare(b.date)).slice(-12);
  return { y30: summarize(rows(i30)), y15: i15 >= 0 ? summarize(rows(i15)) : null };
}
async function daily(key) {
  const start = new Date(Date.now() - 50 * 864e5).toISOString().slice(0, 10), programs = {};
  for (const [k, id] of Object.entries(SERIES)) {
    try { const j = JSON.parse(await get(`https://api.stlouisfed.org/fred/series/observations?series_id=${id}&api_key=${key}&file_type=json&observation_start=${start}`));
      const s = summarize((j.observations || []).map(o => ({ date: o.date, value: Number(o.value) })).filter(o => o.value > 0)); if (s) programs[k] = s; }
    catch (e) { console.error(id, e.message); }
  }
  return programs;
}
async function main() {
  let weekly = null, y15 = null;
  try { const p = pmms(await get('https://www.freddiemac.com/pmms/docs/PMMS_history.csv')); weekly = p.y30; y15 = p.y15; } catch (e) { console.error('Freddie Mac', e.message); }
  const key = process.env.FRED_API_KEY, programs = key ? await daily(key) : {};
  const kind = programs.conventional ? 'daily' : 'weekly';
  if (kind === 'weekly') { if (!weekly) throw new Error('no rates downloaded'); programs.conventional = weekly; if (y15) programs.conventional15 = y15; }
  fs.writeFileSync(OUT, JSON.stringify({ kind, programs, weekly, updated: new Date().toISOString() }));
  console.log(`Saved ${kind} rates: conventional ${programs.conventional.rate}% on ${programs.conventional.date}${kind === 'weekly' ? ' (add a FRED_API_KEY secret for daily rates by loan type)' : ''}`);
}
module.exports = { pmms };
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
