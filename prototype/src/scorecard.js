// ================= House scorecard =================
// The buyer's own ratings, category by category, plus must-haves that apply to every house.
// Categories come from what buyers weigh most: space, layout, condition, storage, yard, location, the street, and gut feel.
const SCORE_CATS = [
  ['space', 'Space and bedrooms', 'Enough bedrooms, an office, room to grow'],
  ['layout', 'Layout and flow', 'How the rooms connect; main-floor laundry; stairs'],
  ['condition', 'Condition and work needed', 'Roof, systems, updates you\'d have to make'],
  ['kitchen', 'Kitchen and bathrooms', 'Size, updates, how many full baths'],
  ['storage', 'Basement, storage and garage', 'Dry basement, closets, garage space'],
  ['outdoor', 'Yard and outdoor space', 'Size, privacy, room for a fence, deck or patio'],
  ['location', 'Location and commute', 'Work, family, errands, the drive'],
  ['street', 'Street, lot and privacy', 'Traffic, driveway, distance from the road, noise'],
  ['gut', 'Gut feel', 'Could you see yourself living here?']
];
const MAX_TOP = 3;
function scorePrefs() { S.scorePrefs = S.scorePrefs || { top: [], musts: [] }; return S.scorePrefs; }
// Weighted average of the categories rated so far; "matters most" categories count double.
function scoreOf(h) {
  const sc = h.score || {}, top = scorePrefs().top;
  let sum = 0, w = 0, n = 0;
  SCORE_CATS.forEach(([id]) => { const v = sc[id]; if (v) { const k = top.includes(id) ? 2 : 1; sum += v * k; w += k; n++; } });
  const musts = scorePrefs().musts, have = musts.filter(m => (h.musts || {})[m.id] === true).length, no = musts.filter(m => (h.musts || {})[m.id] === false).length;
  return { avg: w ? sum / w : 0, rated: n, musts: musts.length, have, missing: no };
}
const scoreText = h => { const s = scoreOf(h); return s.rated ? `${s.avg.toFixed(1)} / 5` : 'Not rated'; };
function scoreBadge(h) {
  const s = scoreOf(h); if (!s.rated && !s.musts) return '';
  return `<span class="score-pill" title="Your scorecard">${s.rated ? '★ ' + s.avg.toFixed(1) : ''}${s.musts ? `${s.rated ? ' · ' : ''}${s.have}/${s.musts} must-haves` : ''}</span>`;
}
const starsHTML = (hid, id, v, label) => `<span class="stars" role="group" aria-label="${esc(label)}">${[1, 2, 3, 4, 5].map(k => `<button type="button" class="${v >= k ? 'on' : ''}" data-score="${hid}:${id}:${k}" aria-label="${k} of 5"${v === k ? ' aria-pressed="true"' : ''}>★</button>`).join('')}</span>`;
function scorecardHTML(h) {
  const p = scorePrefs(), s = scoreOf(h);
  const rows = SCORE_CATS.map(([id, name, hint]) => `<div><b>${name}</b>${p.top.includes(id) ? ' <span class="pill brass" style="font-size:11px">Matters most</span>' : ''}<small class="k" style="display:block">${hint}</small></div>
    <div class="row" style="gap:6px;justify-content:flex-end">${starsHTML(h.id, id, (h.score || {})[id] || 0, name)}<button type="button" class="term" data-scoretop="${id}" aria-pressed="${p.top.includes(id)}">${p.top.includes(id) ? 'Unmark' : 'Matters most'}</button></div>`).join('');
  const musts = p.musts.map(m => { const v = (h.musts || {})[m.id]; return `<div class="row" style="justify-content:space-between;gap:8px"><span>${esc(m.label)}</span><span class="row" style="gap:4px">
    <button type="button" class="btn sm${v === true ? ' pri' : ''}" data-must="${h.id}:${m.id}:yes" aria-pressed="${v === true}">Yes</button><button type="button" class="btn sm${v === false ? ' pri' : ''}" data-must="${h.id}:${m.id}:no" aria-pressed="${v === false}">No</button>
    <button type="button" class="linkbtn danger" data-mustdel="${m.id}" aria-label="Remove ${esc(m.label)} from must-haves">Remove</button></span></div>`; }).join('');
  return `<section class="card"><div class="row" style="justify-content:space-between"><h2 style="font-size:19px;margin:0">Scorecard</h2><span class="score-pill">${s.rated ? `${s.avg.toFixed(1)} / 5 from ${s.rated} of ${SCORE_CATS.length}` : 'Rate after your visit'}</span></div>
   <p class="k" style="margin:4px 0 12px">Your own ratings, so every house is judged the same way. Mark up to ${MAX_TOP} categories that matter most; they count double.</p>
   <div class="score-grid">${rows}</div>
   <h3 style="font-size:16px;margin:18px 0 6px">Must-haves</h3><p class="k" style="margin:0 0 8px">These apply to every house, so you can see which ones check every box.</p>
   <div class="stack" style="gap:6px">${musts || '<p class="k" style="margin:0">None yet. Add things like "4 bedrooms", "main-floor laundry" or "fenced yard".</p>'}</div>
   <form id="must-form" class="row" style="margin-top:10px;gap:8px"><label class="vh" for="must-new">New must-have</label><input id="must-new" type="text" maxlength="60" placeholder="Add a must-have" style="flex:1"><button type="submit" class="btn sm">Add</button></form></section>`;
}
// Scorecard facts that feed the pros and cons list.
function scorePC(h) {
  const pros = [], cons = [], sc = h.score || {};
  SCORE_CATS.forEach(([id, name]) => { if (sc[id] >= 4) pros.push(`You rated ${name.toLowerCase()} ${sc[id]} of 5`); else if (sc[id] && sc[id] <= 2) cons.push(`You rated ${name.toLowerCase()} ${sc[id]} of 5`); });
  scorePrefs().musts.forEach(m => { if ((h.musts || {})[m.id] === false) cons.push(`Missing a must-have: ${m.label}`); });
  return { pros, cons };
}
function scoreClick(d) {
  if (d.score) { const [hid, id, k] = d.score.split(':'); const h = S.houses.find(x => x.id === hid); if (!h) return true; h.score = h.score || {}; h.score[id] = h.score[id] === +k ? 0 : +k; save(); rerender(); return true; }
  if (d.scoretop) { const p = scorePrefs(), id = d.scoretop; if (p.top.includes(id)) p.top = p.top.filter(x => x !== id); else if (p.top.length < MAX_TOP) p.top.push(id); else { p.top.shift(); p.top.push(id); } save(); rerender(); return true; }
  if (d.must) { const [hid, mid, v] = d.must.split(':'); const h = S.houses.find(x => x.id === hid); if (!h) return true; h.musts = h.musts || {}; const val = v === 'yes'; h.musts[mid] = h.musts[mid] === val ? undefined : val; save(); rerender(); return true; }
  if (d.mustdel) { const p = scorePrefs(); p.musts = p.musts.filter(m => m.id !== d.mustdel); save(); rerender(); return true; }
  return false;
}
