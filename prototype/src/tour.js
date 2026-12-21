// ---------------- Confirm before removing ----------------
let pendingYes = null;
function confirmDlg(title, msg, yesLabel, onYes) {
  openDlg('Please confirm', title, msg, '', '');
  pendingYes = onYes;
  $('dlg-x').textContent = 'Cancel';
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn danger'; b.id = 'dlg-yes'; b.textContent = yesLabel;
  $('dlg-x').parentNode.insertBefore(b, $('dlg-x'));
}
function closeDlg() {
  const g = $('dlg'); try { g.close(); } catch (er) { g.removeAttribute('open'); }
  $('dlg-x').textContent = 'Got it'; const y = $('dlg-yes'); if (y) y.remove(); pendingYes = null;
}

// ---------------- Stage timing ----------------
const TIMES = {
  ready: ['Varies', 'A few weeks to a few months, depending on your savings and credit.'],
  preapproval: ['A few days', 'Each lender must send a Loan Estimate within 3 business days of your application.'],
  search: ['About 10 weeks', 'The typical buyer searched for 10 weeks in NAR\'s 2025 survey of recent buyers.', 'https://www.nar.realtor/newsroom/first-time-home-buyer-share-falls-to-historic-low-of-21-median-age-rises-to-40'],
  offer: ['Days to weeks', 'Often a few days, longer if there are counteroffers.'],
  contract: ['About 5–6 weeks', 'Purchase loans closed in about 37 days on average in early 2026, the fastest ICE has recorded. Your contract sets your date.', 'https://www.housingwire.com/articles/ice-delinquencies-fha-stress/'],
  close: ['A day', 'The closing appointment itself often takes an hour or two. When you get keys depends on your contract.']
};
const timeHTML = id => { const t = TIMES[id]; return t ? `<div class="timebox"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span><b>Typical time: ${esc(t[0])}.</b> ${esc(t[1])}${t[2] ? ' ' + ext(t[2], 'Source') : ''}</span></div>` : ''; };

// ---------------- Showing checklist ----------------
const SHOWING = [['roof', 'Roof: missing or curling shingles, and its age'], ['ceilings', 'Water stains on ceilings or walls'], ['basement', 'Basement: damp, musty smell or cracks'], ['hvac', 'Furnace and air conditioning age (check the label)'], ['waterheater', 'Water heater age'], ['windows', 'Windows open, close and don\'t fog'], ['electric', 'Outlets and lights work; electrical panel looks tidy'], ['plumbing', 'Water pressure and drains'], ['pests', 'No signs of pests'], ['noise', 'Noise from roads, neighbors or trains'], ['light', 'Natural light and layout'], ['storage', 'Storage and closets'], ['signal', 'Cell signal'], ['commute', 'Commute at rush hour']];
const concerns = h => SHOWING.filter(([id]) => (h.showing || {})[id] === 'concern').length;
function showingHTML(h, open) {
  const s = h.showing || {}, seen = SHOWING.filter(([id]) => s[id]).length;
  return `<details class="card showcard"${open || !seen ? ' open' : ''}><summary class="sum" style="font-size:19px;color:var(--ink)">At the showing <span class="k" style="margin-left:8px">${seen} of ${SHOWING.length} checked${concerns(h) ? ' · ' + concerns(h) + ' concern' + (concerns(h) > 1 ? 's' : '') : ''}</span></summary>
  <p class="k" style="margin:4px 0 8px">What to look at while you're there. It doesn't replace an inspection.</p>
  ${SHOWING.map(([id, l]) => `<div class="shrow"><span>${esc(l)}</span><span class="seg" role="group" aria-label="${esc(l)}"><button type="button" data-show="${h.id}:${id}:ok" aria-pressed="${s[id] === 'ok'}" class="${s[id] === 'ok' ? 'on' : ''}">Looks fine</button><button type="button" data-show="${h.id}:${id}:concern" aria-pressed="${s[id] === 'concern'}" class="${s[id] === 'concern' ? 'on bad' : ''}">Concern</button></span></div>`).join('')}</details>`;
}

// ---------------- Backup, restore, text size ----------------
async function backup() {
  const data = JSON.stringify({ app: 'keystone', saved: new Date().toISOString(), state: S }, null, 1);
  let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dl = null; }
  if (dl) { try { await dl.save({ filename: `${BRAND.toLowerCase()}-backup-${todayISO()}.json`, data }); openDlg('Saved', 'Backup saved', 'Keep the file somewhere safe. To bring your plan back, choose Restore and pick this file.', '', ''); return; } catch (e) { if (e && e.code === 'declined') return; } }
  copyText(data, 'Your backup');
}
function restoreFile(file) {
  const r = new FileReader();
  r.onload = () => {
    let obj = null; try { obj = JSON.parse(r.result); } catch (e) { obj = null; }
    const st = obj && (obj.state || obj);
    if (!st || (st.v !== 1 && st.v !== 2)) { openDlg('Restore', 'That isn\'t a ' + BRAND + ' backup', 'Choose the .json file you saved with Back up.', '', ''); return; }
    confirmDlg('Replace your current plan?', 'Everything in ' + BRAND + ' now will be replaced with the backup.', 'Restore backup', () => { S = normalize(st); save(); applyTextSize(); go('home'); });
  };
  r.readAsText(file);
}
const applyTextSize = () => document.documentElement.classList.toggle('big', !!S.bigText);
const settingsHTML = () => `<section class="card" style="margin-top:22px"><h2 style="font-size:19px;margin-bottom:6px">Help and your data</h2><p class="k" style="margin:0 0 12px">Your portal saves as you go. In this prototype it's kept in this browser, so back it up to move it or keep it safe.</p>
  <div class="row"><button type="button" class="btn" data-tour="1">Take the tour</button><button type="button" class="btn" data-bigtext="1" aria-pressed="${!!S.bigText}">${S.bigText ? 'Normal text size' : 'Larger text'}</button><button type="button" class="btn" data-backup="1">Back up my plan</button><label class="btn" for="restore-file">Restore a backup<input type="file" id="restore-file" accept="application/json,.json" class="vh"></label><button type="button" class="btn danger" data-reset="1">Start over</button></div></section>`;

// ---------------- Guided tour ----------------
const TOUR = [
  { view: 'home', sel: '.track, .minibar', title: 'Your roadmap', text: LINE_JOURNEY + ' Six stages from getting ready to getting your keys. ' + BRAND + ' always shows where you are and what comes next.' },
  { view: 'home', sel: '.nextstep', title: 'One next step at a time', text: '' + BRAND + ' always shows the one thing to do next, with a button that takes you to the right tool.' },
  { view: 'file', sel: '.filelist', title: 'My file', text: 'Your budget, lenders, deadlines, documents and team, in one place. What matters now is at the top.' },
  { view: 'houses', house: true, sel: '#h-out', title: 'The true cost of every house', text: 'Monthly payment, cash to close and first-year cost. If a number breaks a lending rule, ' + BRAND + ' tells you why.' },
  { view: 'lenders', sel: '.cmp-t, .cmp-c', title: 'Compare lenders', text: 'Upload or type in each Loan Estimate to see which lender is really cheapest over five years.' },
  { view: 'docs', sel: '#reader', title: 'Upload a document', text: 'Upload a PDF. ' + BRAND + ' explains it in plain English, then fills in your lenders, deadlines or repair list.' },
  { view: 'roadmap', sel: '.seg.big', title: 'The Guide', text: 'Each stage explained in plain English, with short explainers and a glossary for the confusing parts.' },
  { view: 'ask', sel: '#ask-f, #ai-off', title: 'Ask anything', text: 'Questions answered with your own numbers in view. ' + BRAND + ' explains; your agent and lender confirm.' },
  { final: true }
];
let tourStep = -1;
const visible = el => el && el.getClientRects().length > 0;
function startTour(demo) {
  if (demo) { S = SAMPLE(); S.demo = true; }
  tourStep = 0; showStep();
}
function endTour() { tourStep = -1; const t = $('tour'); if (t) t.remove(); window.removeEventListener('resize', placeTour); }
function showStep() {
  const st = TOUR[tourStep]; if (!st) { endTour(); return; }
  let t = $('tour');
  if (!t) { t = document.createElement('div'); t.id = 'tour'; t.className = 'tour'; t.innerHTML = '<div class="tour-hole"></div><div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-t"></div>'; document.body.appendChild(t); window.addEventListener('resize', placeTour); }
  const card = t.querySelector('.tour-card');
  if (st.final) {
    t.querySelector('.tour-hole').style.display = 'none'; t.classList.add('dim'); card.classList.add('center');
    card.innerHTML = S.demo ? `<div class="k">That's the ${BRAND} portal</div><h3 id="tour-t" style="font-size:24px;margin:4px 0 8px">Ready to make it yours?</h3><p style="margin:0 0 16px">Your own portal saves everything and grows with your purchase. One payment of Try it free on your first house; passes start at $${FROM_PRICE}. Or keep using the free calculators.</p><div class="row"><button type="button" class="btn pri" data-tourend="own">Try it free on my first house</button><button type="button" class="btn" data-tourend="sample">Keep exploring the sample</button><button type="button" class="btn" data-tourend="site">Back to the website</button></div>`
      : `<div class="k">That's ${BRAND}</div><h3 id="tour-t" style="font-size:24px;margin:4px 0 8px">You're all set</h3><p style="margin:0 0 16px">Your next step is always on Home. Retake this tour anytime from Account and settings.</p><div class="row"><button type="button" class="btn pri" data-tourend="close">Done</button></div>`;
    card.querySelector('button').focus(); return;
  }
  t.classList.remove('dim'); card.classList.remove('center'); t.querySelector('.tour-hole').style.display = '';
  if (view !== st.view || (st.house && !houseId)) go(st.view, st.house && S.houses[0] ? { house: S.houses[0].id } : {});
  card.innerHTML = `<div class="k">${tourStep + 1} of ${TOUR.length - 1}</div><h3 id="tour-t" style="font-size:20px;margin:4px 0 6px">${esc(st.title)}</h3><p style="margin:0 0 14px">${esc(st.text)}</p><div class="row" style="justify-content:space-between"><button type="button" class="btn sm" data-tourend="close">Skip tour</button><span class="row">${tourStep ? '<button type="button" class="btn sm" data-tourgo="-1">Back</button>' : ''}<button type="button" class="btn pri sm" data-tourgo="1">Next</button></span></div>`;
  setTimeout(() => {
    const target = [...document.querySelectorAll(st.sel)].find(visible) || [...document.querySelectorAll('.nav[aria-current]')].find(visible);
    if (target) target.scrollIntoView({ block: target.getBoundingClientRect().height > window.innerHeight * 0.5 ? 'start' : 'center' });
    t.dataset.sel = target ? '1' : '';
    t._target = target; placeTour(); card.querySelector('[data-tourgo="1"]').focus({ preventScroll: true });
  }, 80);
}
function placeTour() {
  const t = $('tour'); if (!t || tourStep < 0 || TOUR[tourStep].final) return;
  const hole = t.querySelector('.tour-hole'), card = t.querySelector('.tour-card'), el = t._target;
  if (!el) { hole.style.display = 'none'; t.classList.add('dim'); card.classList.add('center'); return; }
  const r = el.getBoundingClientRect(), pad = 8, vh = window.innerHeight, vw = window.innerWidth;
  const top = Math.max(4, r.top - pad), h = Math.min(r.height + pad * 2, vh - 8 - top);
  Object.assign(hole.style, { left: Math.max(4, r.left - pad) + 'px', top: top + 'px', width: Math.min(r.width + pad * 2, vw - 8) + 'px', height: Math.max(h, 40) + 'px' });
  const cw = Math.min(360, vw - 24); card.style.width = cw + 'px';
  const ch = card.offsetHeight || 180;
  let x = Math.min(Math.max(12, r.left), vw - cw - 12), y;
  if (top + h + 12 + ch <= vh - 12) y = top + h + 12;
  else if (top - ch - 12 >= 12) y = top - ch - 12;
  else if (r.left - cw - 24 >= 12) { x = r.left - cw - 24; y = Math.min(Math.max(12, top), vh - ch - 12); }
  else if (r.right + cw + 24 <= vw - 12) { x = r.right + 24; y = Math.min(Math.max(12, top), vh - ch - 12); }
  else y = vh - ch - 12 - (window.innerWidth <= 820 ? 70 : 0);
  card.style.top = y + 'px'; card.style.left = x + 'px';
}
document.addEventListener('scroll', () => { if (tourStep >= 0) placeTour(); }, { passive: true });
document.addEventListener('keydown', e => { if (tourStep >= 0 && e.key === 'Escape') endTour(); });
