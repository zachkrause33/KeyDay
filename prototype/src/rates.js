// ---------------- Today's mortgage rates ----------------
// The calculators start from today's average rate for the chosen loan type (api/rates.js, public data via FRED),
// until the buyer types their own rate or picks a lender's quote. Without live data, a planning guess is used and labeled.
const RATE_GUESS = 7.25;
let MKT = null, mktTried = false;
const RATE_KEY = { conventional: 'conventional', fha: 'fha', va: 'va', usda: 'usda' };
const PROG_NAME = { conventional: 'conventional', fha: 'FHA', va: 'VA', usda: 'USDA' };
function todayRate(program) { const p = MKT && MKT.programs; return p ? p[RATE_KEY[program] || 'conventional'] || p.conventional || null : null; }
const rateWeekly = () => !!(MKT && MKT.kind === 'weekly');
const rateWord = () => rateWeekly() ? 'This week\'s' : 'Today\'s';
const shortDate = s => { const d = parseD(s); return d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''; };
async function loadRates() {
  if (mktTried) return; mktTried = true;
  if (!ON_SITE) return;
  try { const r = await fetch('/api/rates'); if (!r.ok) return; MKT = await r.json(); } catch (e) { return; }
  applyTodayRates(true);
}
// Put today's average in every rate the buyer hasn't set themselves.
function applyTodayRates(redraw) {
  let changed = false;
  const tw = todayRate(W.program);
  if (tw && W.rateSrc !== 'user') { W.rate = r2(tw.rate); W.rateSrc = 'today'; saveW(); changed = true; }
  const tn = todayRate(S.nums.program);
  if (tn && !S.demo && S.onboarded && S.nums.rateSrc !== 'user') { S.nums.rate = r2(tn.rate); S.nums.rateSrc = 'today'; save(); changed = true; }
  if (S.demo && tn && S.nums.rateSrc !== 'user') { S.nums.rate = r2(tn.rate); S.nums.rateSrc = 'today'; changed = true; }
  const busy = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (redraw && changed && !busy && !(document.querySelector('dialog[open]'))) render();
}
// When the loan type changes, follow it with that type's average (unless the buyer typed a rate).
function rateForProgram(where) {
  const t = todayRate(where === 'w' ? W.program : S.nums.program); if (!t) return;
  if (where === 'w' && W.rateSrc !== 'user') { W.rate = r2(t.rate); W.rateSrc = 'today'; saveW(); const el = document.querySelector('[data-w="rate"]'); if (el) el.value = W.rate; }
  if (where === 'n' && S.nums.rateSrc !== 'user') { S.nums.rate = r2(t.rate); S.nums.rateSrc = 'today'; const el = document.querySelector('[data-n="rate"]'); if (el) el.value = S.nums.rate; }
}
// The small line under every rate field: where the number came from, with a button that explains.
function rateHint(where) {
  const prog = where === 'w' ? W.program : S.nums.program, src = where === 'w' ? W.rateSrc : S.nums.rateSrc, t = todayRate(prog);
  const nm = rateWeekly() ? '30-year' : PROG_NAME[prog];
  const what = t ? (src === 'user' ? `Your rate. ${rateWord()} ${nm} average: ${t.rate.toFixed(2)}%` : `${rateWord()} ${nm} average (${shortDate(t.date)})`) : (src === 'user' ? 'Your rate' : 'A planning guess, not today\'s rate');
  return `${what} · <button type="button" class="term" data-rateinfo="${where}">Where this comes from</button>`;
}
// A one-line rate badge for result panels.
function rateBadge(where) {
  const prog = where === 'w' ? W.program : S.nums.program, rate = where === 'w' ? W.rate : rateUsed(), t = todayRate(prog);
  return `<button type="button" class="ratechip" data-rateinfo="${where}"><b>${Number(rate || 0).toFixed(2)}%</b> ${t && Math.abs(rate - t.rate) < 0.006 ? (rateWeekly() ? 'this week\'s average' : 'today\'s average') : 'rate used'} ⓘ</button>`;
}
function rateInfoDlg(where) {
  const prog = where === 'w' ? W.program : S.nums.program, mine = where === 'w' ? W.rate : S.nums.rate, src = where === 'w' ? W.rateSrc : S.nums.rateSrc;
  const t = todayRate(prog), wk = MKT && MKT.weekly, base = t ? t.rate : Number(mine) || RATE_GUESS;
  const pay = r => C.pmt(r / 1200, 360, 300000), step = pay(base + 0.25) - pay(base);
  const mv = (now, then) => then == null ? '' : `${now > then ? 'up' : now < then ? 'down' : 'no change'}${now !== then ? ' ' + Math.abs(now - then).toFixed(2) + ' points' : ''} (from ${then.toFixed(2)}%)`;
  const live = t && rateWeekly() ? `<div class="ratebig"><span class="k">30-year fixed · Freddie Mac survey, week of ${shortDate(t.date)}</span><b>${t.rate.toFixed(2)}%</b></div>
    <div class="kv"><span>A week earlier</span><b>${mv(t.rate, t.weekAgo) || '—'}</b></div>
    <div class="kv"><span>A month earlier</span><b>${mv(t.rate, t.monthAgo) || '—'}</b></div>
    <div class="kv"><span>Range over the last 30 days</span><b>${t.low30.toFixed(2)}% to ${t.high30.toFixed(2)}%</b></div>
    <h3 style="font-size:16px;margin:16px 0 4px">Where it comes from</h3>
    <p style="margin:0">Freddie Mac's <a href="https://www.freddiemac.com/pmms" target="_blank" rel="noopener">Primary Mortgage Market Survey</a>, the weekly average you hear on the news, for borrowers with good credit and about 20% down. It's published every Thursday, and we check it every weekday. It's a conventional loan average; FHA, VA and USDA rates often differ a little.</p>`
    : t ? `<div class="ratebig"><span class="k">30-year fixed, ${PROG_NAME[prog]} · rates locked ${shortDate(t.date)}</span><b>${t.rate.toFixed(2)}%</b></div>
    <div class="kv"><span>A week earlier</span><b>${mv(t.rate, t.weekAgo) || '—'}</b></div>
    <div class="kv"><span>A month earlier</span><b>${mv(t.rate, t.monthAgo) || '—'}</b></div>
    <div class="kv"><span>Range over the last 30 days</span><b>${t.low30.toFixed(2)}% to ${t.high30.toFixed(2)}%</b></div>
    ${wk ? `<div class="kv"><span>Freddie Mac weekly survey (${shortDate(wk.date)})</span><b>${wk.rate.toFixed(2)}%</b></div>` : ''}
    <h3 style="font-size:16px;margin:16px 0 4px">Where it comes from</h3>
    <p style="margin:0">The average rate on loans that buyers actually locked with lenders that business day, from the Optimal Blue Mortgage Market Indices, published the next business day on <a href="${esc(MKT.source.dailyUrl)}" target="_blank" rel="noopener">FRED</a> (Federal Reserve Bank of St. Louis). We check it several times a day. The weekly number is Freddie Mac's survey, the one you hear on the news.</p>`
    : `<div class="ratebig"><span class="k">Planning guess</span><b>${RATE_GUESS.toFixed(2)}%</b></div><p style="margin:8px 0 0">Today's average rate isn't available right now${ON_SITE ? '' : ' in this preview'}. On the live site this fills in every day from public data, so the estimates start from what lenders are actually charging.</p>`;
  sdlg(`<h2 style="font-size:22px;margin-bottom:10px">${rateWord()} mortgage rate</h2>${live}
    <h3 style="font-size:16px;margin:16px 0 4px">Your rate could be different</h3>
    <ul class="plain"><li><b>Credit score:</b> lower scores usually pay more.</li><li><b>Down payment:</b> less than 20% down can mean a higher rate or mortgage insurance.</li><li><b>Points:</b> paying points at closing buys a lower rate; lender credits do the opposite.</li><li><b>Loan type and house:</b> FHA, VA, condos, second homes and jumbo loans all price differently.</li><li><b>Timing:</b> rates move every day. Yours is set only when you lock it with a lender.</li></ul>
    <p style="margin:12px 0 0">On a $300,000 loan, every 0.25% changes the monthly payment by about <b>${money(step)}</b>. Your lender's Loan Estimate shows your real rate; put it in Lenders and every house updates.</p>
    ${src === 'user' && t ? `<p class="k" style="margin:10px 0 0">You're using your own rate (${Number(mine).toFixed(2)}%).</p>` : ''}
    <div class="row" style="justify-content:flex-end;margin-top:14px">${src === 'user' && t ? `<button type="button" class="btn" data-ratetoday="${where}">Use ${rateWord().toLowerCase()} average</button>` : ''}<button type="button" class="btn sm" data-sclose="1">Close</button></div>`);
}
function rateClick(d) {
  if (d.rateinfo) { rateInfoDlg(d.rateinfo); return true; }
  if (d.ratetoday) { if (d.ratetoday === 'w') W.rateSrc = ''; else S.nums.rateSrc = ''; applyTodayRates(false); sdlgClose(); render(); return true; }
  return false;
}
