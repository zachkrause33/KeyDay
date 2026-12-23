// Monthly RentCast cap shared by every server function. RentCast has no spending cap of its own: the free plan is
// 50 requests a month and each request past that is charged to the card on file. The running count lives in the
// private Vercel Blob store "keystimate-usage" (connected to this project; BLOB_READ_WRITE_TOKEN). Without the store
// (local runs, tests) the cap is skipped. If the store can't be reached, requests go through (the per-visitor daily
// limits in _util.js still apply).
const CAP = Number(process.env.RENTCAST_MONTHLY_CAP || 45);
const RESET_DAY = 17; // RentCast's billing month starts on the 17th
function period(d = new Date()) {
  let y = d.getUTCFullYear(), m = d.getUTCMonth();
  if (d.getUTCDate() < RESET_DAY) { m -= 1; if (m < 0) { m = 11; y -= 1; } }
  return `${y}-${String(m + 1).padStart(2, '0')}`;
}
function nextReset(d = new Date()) {
  const [y, m] = period(d).split('-').map(Number);
  const n = new Date(Date.UTC(m === 12 ? y + 1 : y, m === 12 ? 0 : m, RESET_DAY));
  return n.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}
const pathFor = p => `usage/rentcast-${p}.json`;
// Requests already used in a billing month before the counter existed (RentCast dashboard, Dec 23, 2026: 6 of 50).
const STARTED_AT = { '2026-12': 6 };
async function readCount(p) {
  const { get } = require('@vercel/blob');
  try {
    const r = await get(pathFor(p), { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200) return { n: STARTED_AT[p] || 0, etag: null };
    const j = JSON.parse(await new Response(r.stream).text());
    return { n: Number(j.n) || 0, etag: r.blob.etag };
  } catch (e) { if (/NotFound/.test(e && (e.name || e.constructor && e.constructor.name) || '')) return { n: STARTED_AT[p] || 0, etag: null }; throw e; }
}
// Ask to use n RentCast requests. Returns { ok: true } or { ok: false, message } when the month's cap is reached.
async function useRentcast(n) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return { ok: true, skipped: true };
  try {
    const { put } = require('@vercel/blob'), p = period();
    for (let tries = 0; tries < 3; tries++) {
      const cur = await readCount(p);
      if (cur.n + n > CAP) return { ok: false, used: cur.n, cap: CAP, message: `Property lookups are paused until ${nextReset()} (this month's limit is used up). Type the price and taxes in by hand for now.` };
      try {
        await put(pathFor(p), JSON.stringify({ n: cur.n + n, cap: CAP, updated: new Date().toISOString() }),
          { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', ...(cur.etag ? { ifMatch: cur.etag } : {}) });
        return { ok: true, used: cur.n + n, cap: CAP };
      } catch (e) { if (/Precondition/.test(e && (e.name || e.constructor && e.constructor.name) || '')) continue; throw e; }
    }
    return { ok: true, contended: true };
  } catch (e) { console.error('usage cap:', e && e.message); return { ok: true, error: true }; }
}
module.exports = { useRentcast, readCount, period, nextReset, CAP };
