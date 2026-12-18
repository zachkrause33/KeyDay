// Today's average mortgage rates, from public data on FRED (Federal Reserve Bank of St. Louis).
// Daily: Optimal Blue Mortgage Market Indices (average of rates locked each business day, published the next day).
// Weekly backup: Freddie Mac's Primary Mortgage Market Survey (every Thursday).
// No key needed. The answer is cached for 6 hours at Vercel's edge, so FRED is asked a few times a day at most.
const SERIES = {
  conventional: 'OBMMIC30YF', fha: 'OBMMIFHA30YF', va: 'OBMMIVA30YF', usda: 'OBMMIUSDA30YF', jumbo: 'OBMMIJUMBO30YF', conventional15: 'OBMMIC15YF'
};
const WEEKLY = 'MORTGAGE30US';
const csvUrl = (id, start) => `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${start}`;

// FRED's CSV: a header line, then "date,value" rows. Missing days show "." and are skipped.
function parseCsv(text) {
  return String(text || '').trim().split(/\r?\n/).slice(1).map(l => l.split(','))
    .map(([d, v]) => ({ date: d, value: Number(v) }))
    .filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && isFinite(r.value) && r.value > 0);
}
// Latest value, plus the value about a week and a month earlier, to show how it moved.
function summarize(rows) {
  if (!rows.length) return null;
  const last = rows[rows.length - 1], t = Date.parse(last.date);
  const before = days => { const cut = t - days * 864e5; for (let i = rows.length - 1; i >= 0; i--) if (Date.parse(rows[i].date) <= cut) return rows[i]; return null; };
  const wk = before(7), mo = before(30), r3 = x => Math.round(x * 1000) / 1000;
  const vals = rows.filter(r => Date.parse(r.date) >= t - 30 * 864e5).map(r => r.value);
  return { rate: r3(last.value), date: last.date, weekAgo: wk ? r3(wk.value) : null, monthAgo: mo ? r3(mo.value) : null,
    low30: r3(Math.min(...vals)), high30: r3(Math.max(...vals)) };
}
let lastErr = '';
async function series(id, start) {
  try { return await series0(id, start); } catch (e) { lastErr = `${id}: ${e.name === 'TimeoutError' ? 'timeout' : e.message}`.slice(0, 80); throw e; }
}
async function series0(id, start) {
  const r = await fetch(csvUrl(id, start), { headers: { 'user-agent': 'Mozilla/5.0 (compatible; home-buying-planner/1.0)', accept: 'text/csv,*/*' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('fred_' + r.status);
  return summarize(parseCsv(await r.text()));
}

const SAVED = (() => { try { return require('../data/rates.json'); } catch (e) { return null; } })();
const SOURCE = { daily: 'Optimal Blue Mortgage Market Indices, via FRED (Federal Reserve Bank of St. Louis)', weekly: 'Freddie Mac Primary Mortgage Market Survey, via FRED',
  dailyUrl: 'https://fred.stlouisfed.org/series/OBMMIC30YF', weeklyUrl: 'https://fred.stlouisfed.org/series/MORTGAGE30US' };
module.exports = async (req, res) => {
  // Normally the rates come from data/rates.json, saved each weekday by .github/workflows/rates.yml.
  if (SAVED && (SAVED.programs && Object.keys(SAVED.programs).length || SAVED.weekly)) {
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    const weeklyOnly = SAVED.kind === 'weekly';
    return res.status(200).json({ kind: SAVED.kind || 'daily', programs: SAVED.programs || {}, weekly: SAVED.weekly || null, checked: SAVED.updated,
      source: weeklyOnly ? { ...SOURCE, daily: null, weekly: 'Freddie Mac Primary Mortgage Market Survey', weeklyUrl: 'https://www.freddiemac.com/pmms' } : SOURCE });
  }
  const start = new Date(Date.now() - 50 * 864e5).toISOString().slice(0, 10);
  const ids = Object.entries(SERIES);
  const got = await Promise.all(ids.map(([, id]) => series(id, start).catch(() => null)));
  const weekly = await series(WEEKLY, start).catch(() => null);
  const programs = {}; ids.forEach(([k], i) => { if (got[i]) programs[k] = got[i]; });
  if (!Object.keys(programs).length && !weekly) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: 'rates_unavailable', detail: lastErr });
  }
  res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
  res.status(200).json({
    programs, weekly,
    source: SOURCE,
    checked: new Date().toISOString()
  });
};
module.exports.parseCsv = parseCsv;
module.exports.SERIES = SERIES;
module.exports.WEEKLY = WEEKLY;
module.exports.summarize = summarize;
