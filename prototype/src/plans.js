// ================= Plans, passes and AI allowances =================
// Every price and limit lives here, so they can change in one place.
// The name and taglines live here so a change is one edit. Never type the name in code; use BRAND.
const BRAND = 'Keystimate';
const BRAND_DOMAIN = 'keystimate.app';
const TAGLINE = 'Every estimate between you and your keys.'; // the main line: hero, footer, page title, pricing; says where the name comes from
const TAGLINE_2 = 'Know the numbers before you make the offer.'; // the supporting line, first in the hero text
const LINE_KEYNUMS = 'Key numbers. Real estimates.'; // short line: logo, socials, the free calculators
const LINE_JOURNEY = 'From first estimate to final key.'; // the whole path: guide, portal, roadmap

// Passes are one payment each. Auto-renew is off unless the buyer turns it on at checkout.
const PASSES = [
  { id: 'm1', months: 1, price: 25, credits: 350, label: '1 month', note: 'Try it on a few houses' },
  { id: 'm3', months: 3, price: 50, credits: 800, label: '3 months', note: 'A typical search and closing', best: true },
  { id: 'm6', months: 6, price: 75, credits: 1250, label: '6 months', note: 'A longer search, through closing' }
];
const PASS_RENAMED = { m12: 'm6' }; // passes bought before Dec 21, 2026 (browser-only test accounts)
// More AI credits, one payment each, for pass holders who run out. They last as long as the pass.
// Priced so the heaviest use (all records checks, about 2.2 cents a credit) still covers AI cost and Stripe's fee.
const CREDIT_PACKS = [{ id: 'c100', credits: 100, price: 5 }, { id: 'c300', credits: 300, price: 10, best: true }];
// The free first house: enough to see how it works on a real house.
const FREE_PLAN = { houses: 1, records: 1, document: 3, question: 3 };
// AI credits per action, roughly in line with what each costs to run. Exports and calculations are free.
const AI_COST = { question: 1, proscons: 1, document: 4, records: 8 };
const AI_WHAT = { question: 'question', proscons: 'pros and cons review', document: 'document read', records: 'public records check' };
const AI_NOTICE_AT = 0.8;
// Homes that fit my budget: area searches per day for a pass holder (each uses one RentCast request; repeats within a day are cached).
const FIND_PER_DAY = 10; // show a heads-up once 80% of a pass's credits are used

const passById = id => PASSES.find(p => p.id === id) || null;
function passActive() {
  const p = A.pass; if (!p || !passById(p.id)) return null;
  const end = parseD(p.start); end.setMonth(end.getMonth() + passById(p.id).months);
  return end >= new Date(todayISO() + 'T00:00:00') ? { ...passById(p.id), credits: passById(p.id).credits + (p.extra || 0), base: passById(p.id).credits, extra: p.extra || 0, start: p.start, end, autoRenew: !!p.autoRenew } : null;
}
const hasPass = () => !!passActive();
const fmtDate = d => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
function aiUse() { A.ai = A.ai || { credits: 0, free: {} }; A.ai.free = A.ai.free || {}; return A.ai; }
// Before an AI action starts: is there room? Once started, an action always finishes, even past the limit.
function aiCheck(kind) {
  if (S.demo || !A.signedIn) return { ok: true };
  const u = aiUse(), p = passActive();
  if (p) {
    const left = p.credits - u.credits;
    return left > 0 ? { ok: true } : { ok: false, topup: true, msg: `You've used this pass's ${p.credits} AI credits. Calculations, cost sheets and exports still work. You can add more credits with one payment, from $${CREDIT_PACKS[0].price}.` };
  }
  const key = kind === 'proscons' ? 'question' : kind, have = FREE_PLAN[key] || 0, used = u.free[key] || 0;
  return used < have ? { ok: true } : { ok: false, upgrade: true, msg: `Your free house includes ${have} ${AI_WHAT[key]}${have === 1 ? '' : 's'}, and you've used ${have === 1 ? 'it' : 'them all'}. A pass unlocks more houses and more AI.` };
}
function aiSpend(kind) {
  if (S.demo || !A.signedIn) return;
  const u = aiUse();
  if (hasPass()) u.credits += AI_COST[kind] || 1;
  else { const key = kind === 'proscons' ? 'question' : kind; u.free[key] = (u.free[key] || 0) + 1; }
  saveAcct(); const m = $('ai-meter'); if (m) m.outerHTML = aiMeterHTML();
}
// A small meter shown in the portal: free allowance left, or credits left on the pass.
function aiMeterHTML() {
  if (S.demo || !A.signedIn) return '<span id="ai-meter"></span>';
  const u = aiUse(), p = passActive();
  if (p) {
    const left = Math.max(0, p.credits - u.credits), pct = Math.min(1, u.credits / p.credits);
    return `<div id="ai-meter" class="ai-meter${pct >= AI_NOTICE_AT ? ' low' : ''}" role="status"><div class="row" style="justify-content:space-between"><b>AI credits</b><span>${left} of ${p.credits} left</span></div><div class="bar" aria-hidden="true"><i style="width:${Math.round((1 - pct) * 100)}%"></i></div>${pct >= AI_NOTICE_AT ? '<small>Running low. Anything you start will still finish. <button type="button" class="term" data-buycredits="1">Add credits</button></small>' : `<small>A question uses ${AI_COST.question}, a document ${AI_COST.document}, a records check ${AI_COST.records}.</small>`}</div>`;
  }
  const row = k => `<span>${Math.max(0, FREE_PLAN[k] - (u.free[k] || 0))} of ${FREE_PLAN[k]} ${k === 'records' ? 'records check' : AI_WHAT[k]}${FREE_PLAN[k] === 1 ? '' : 's'}</span>`;
  return `<div id="ai-meter" class="ai-meter" role="status"><div class="row" style="justify-content:space-between"><b>Free house AI left</b><button type="button" class="term" data-site="pricing">Get a pass</button></div><div class="row" style="gap:12px;flex-wrap:wrap;font-size:13.5px">${row('records')}${row('document')}${row('question')}</div></div>`;
}
// When an action can't start, explain why in plain words and offer the next step.
function aiBlocked(res, where) {
  const box = where && $(where);
  const html = `<div class="fd warn"><span><b>${res.upgrade ? 'That\'s the end of the free house\'s AI' : 'Out of AI credits'}</b>${esc(res.msg)}${res.upgrade ? ' <button type="button" class="term" data-site="pricing">See passes</button>' : res.topup ? ' <button type="button" class="term" data-buycredits="1">Add AI credits</button>' : ''}</span></div>`;
  if (box) box.innerHTML = html; else sdlg(`${html}<div class="row" style="justify-content:flex-end;margin-top:14px">${xBtn}</div>`);
}
// Adding a second house needs a pass.
function houseAllowed() {
  if (S.demo || hasPass()) return true;
  return S.houses.length < FREE_PLAN.houses;
}
function needPassDlg() {
  sdlg(`<h3 style="font-size:22px;margin:0 0 6px">Your first house is free</h3><p style="margin:0 0 14px">To add more houses, compare them side by side and keep everything until closing, choose a pass. Your free house and its numbers come with you.</p>
  <div class="row" style="justify-content:flex-end">${xBtn}<button type="button" class="btn pri" data-unlock="1">See passes</button></div>`);
}

// Buying more credits: one payment, added to the current pass (simulated in the browser until Stripe is live).
// Payments switch. Until Stripe is live, the real site (keystimate.app, Vercel) never hands out a pass or credits:
// the pass dialog says passes open soon. Off those domains (file, localhost, the Claude artifact) the simulated
// checkout still works for testing, and ?dev=1 on the real site turns it on for this browser.
const PAYMENTS_LIVE = false;
function payOpen() {
  if (PAYMENTS_LIVE) return true;
  try { if (/[?&]dev=1\b/.test(location.search)) localStorage.setItem('keyday-dev', '1'); if (localStorage.getItem('keyday-dev') === '1') return true; } catch (e) {}
  return !/(^|\.)keystimate\.app$|\.vercel\.app$/.test(location.hostname);
}
function passesSoonDlg() {
  sdlg(`<h3 style="font-size:22px;margin:0 0 6px">Passes open soon</h3>
  <p style="margin:0 0 12px">Payments aren't switched on yet, so nothing is charged and no pass is added. Until then, every calculator and the guide are free, and your free first house in the portal works as usual.</p>
  <ul style="margin:0 0 12px;padding-left:20px">${PASSES.map(p => `<li>${p.label}: $${p.price}, ${p.credits.toLocaleString()} AI credits</li>`).join('')}</ul>
  <div class="row" style="justify-content:flex-end;margin-top:8px"><button type="button" class="btn pri" data-sclose="1">Got it</button></div>`);
}
function creditsDlg() {
  if (!payOpen()) { passesSoonDlg(); return; }
  const p = passActive(); if (!p) { unlockDlg(); return; }
  const u = aiUse(), left = Math.max(0, p.credits - u.credits);
  sdlg(`<form id="credits-form"><h3 style="font-size:22px;margin:0 0 6px">Add AI credits</h3>
  <p style="margin:0 0 12px">You have ${left} of ${p.credits} left. Credits you add last until your pass ends on ${fmtDate(p.end)}. A question or pros and cons review uses 1, a document 4, a records check 8.</p>
  <fieldset class="stack" style="gap:8px;border:0;padding:0;margin:0"><legend class="vh">How many credits</legend>${CREDIT_PACKS.map(k => `<label class="linkrow" style="cursor:pointer"><span><input type="radio" name="pack" value="${k.id}"${k.best ? ' checked' : ''}> <b>${k.credits} credits · $${k.price}</b><small>About ${Math.floor(k.credits / 4)} documents or ${k.credits} questions, in any mix${k.best ? ' · best value' : ''}</small></span></label>`).join('')}</fieldset>
  <div class="fd info" style="margin-top:12px"><span><b>Prototype</b>No card is charged here. On the real site this opens a secure Stripe checkout. One payment; it never renews.</span></div>
  <div class="row" style="justify-content:flex-end;margin-top:16px">${xBtn}<button type="submit" class="btn pri">Add credits</button></div></form>`);
}
function buyCredits(packId) {
  const k = CREDIT_PACKS.find(x => x.id === packId), p = A.pass; if (!k || !p) return;
  p.extra = (p.extra || 0) + k.credits; A.ai = aiUse(); A.ai.buys = (A.ai.buys || []).concat([{ id: k.id, credits: k.credits, price: k.price, date: todayISO() }]);
  saveAcct(); sdlgClose(); const m = $('ai-meter'); if (m) m.outerHTML = aiMeterHTML();
  sdlg(`<h3 style="font-size:22px;margin:0 0 6px">${k.credits} credits added</h3><p style="margin:0 0 14px">You now have ${Math.max(0, passActive().credits - aiUse().credits)} AI credits left on this pass.</p><div class="row" style="justify-content:flex-end"><button type="button" class="btn pri" data-sclose="1">Done</button></div>`);
}
