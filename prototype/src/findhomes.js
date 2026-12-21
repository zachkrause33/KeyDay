// ================= Homes that fit my budget (pass holders) =================
// A reverse search: the buyer's all-in monthly budget becomes a top price for each area they type, RentCast lists the
// homes for sale in that range, and each one gets its own true monthly cost (principal and interest, tax, insurance,
// mortgage insurance, HOA) and cash to close. Sorted by monthly cost only; never a "best house".
const FH_TYPES = [['', 'Any home type'], ['Single Family', 'Single family'], ['Townhouse', 'Townhouse'], ['Condo', 'Condo'], ['Multi-Family', 'Two to four units'], ['Manufactured', 'Manufactured']];
const FH = { busy: false, msg: '', results: null };
function fhPrefs() {
  S.find = S.find || {};
  const f = S.find;
  if (!Array.isArray(f.areas) || !f.areas.length) f.areas = [{ q: '', st: buyStates()[0] || '' }];
  return f;
}
// The budget: what the buyer typed here, else the comfortable all-in payment from their Money numbers.
function fhBudget() { const f = fhPrefs(), b = num(f.budget); if (b) return b; const c = comfortPay(); return c ? Math.round(c / 25) * 25 : null; }
const fhStub = (st, price, hoa) => ({ id: 'fh', address: ', ' + st, state: st, price, tax: 0, ins: null, hoa: hoa || 0, credit: 0, transfer: null, offer: {} });
// Highest price whose all-in monthly fits the budget in a state, with no HOA (the search goes 10% higher for that).
function fhCeiling(st, budget) {
  const at = p => houseCostAt(fhStub(st, p), {}).monthly.total;
  let lo = 0, hi = 3000000;
  if (at(hi) <= budget) return hi;
  for (let i = 0; i < 40 && hi - lo > 250; i++) { const mid = (lo + hi) / 2; if (at(mid) <= budget) lo = mid; else hi = mid; }
  return Math.floor(lo / 1000) * 1000;
}
function fhCost(l) { return houseCostAt({ ...fhStub(l.state, l.price, l.hoa), address: l.address }, {}); }
// Zillow links, in the formats Zillow's own site uses (checked Dec 21, 2026). An address opens that house's page;
// an area opens Zillow's search for it with the same price range, bedrooms and bathrooms, so the buyer sees Zillow's full list.
const fhSlug = t => String(t || '').replace(/[^A-Za-z0-9,.\s-]/g, '').trim().replace(/\s+/g, '-');
const fhLink = l => 'https://www.zillow.com/homes/' + fhSlug(l.address) + '_rb/';
function fhAreaLink(n) {
  const f = fhPrefs(), beds = Number(f.beds) || 0, baths = Number(f.baths) || 0;
  return 'https://www.zillow.com/homes/for_sale/' + fhSlug(n.zip ? n.q : `${n.q}, ${n.st}`) + '_rb/' + `${n.min}-${n.max}_price/` + (beds ? `${beds}-_beds/` : '') + (baths ? `${baths.toFixed(1)}-_baths/` : '');
}
// Sample listings for the sample portal (and inside a Claude artifact, where the live search can't run).
function fhSample(area, st, min, max) {
  const streets = ['Sample Way', 'Example Street', 'Demo Lane', 'Placeholder Road', 'Model Court', 'Test Avenue', 'Mock Drive', 'Specimen Place', 'Draft Circle'];
  const kinds = [['Single Family', 3, 2, 1650, 1987, 0, 12], ['Townhouse', 3, 2.5, 1520, 2004, 165, 31], ['Single Family', 4, 2.5, 2100, 1978, 0, 6], ['Condo', 2, 2, 1180, 2011, 310, 44],
    ['Single Family', 3, 1.5, 1400, 1962, 0, 58], ['Townhouse', 2, 1.5, 1300, 1996, 120, 19], ['Single Family', 4, 2, 1890, 1971, 0, 2], ['Single Family', 3, 2, 1560, 1993, 35, 27], ['Townhouse', 3, 2.5, 1740, 2015, 210, 9]];
  return kinds.map((k, i) => {
    const price = Math.round((min + (max - min) * (0.15 + i * 0.1)) / 1000) * 1000;
    const zip = (area.match(/^\d{5}/) || [''])[0], town = zip ? `Sample Town, ${st} ${zip}` : area;
    return { id: 's' + i, address: `${(i * 37 + 11) % 400 + 2} ${streets[i]}, ${town}`, state: st, price, type: k[0], beds: k[1], baths: k[2], sqft: k[3], year: k[4], hoa: k[5], dom: k[6], sample: true };
  });
}
function fhUsedToday() { const u = A.findUse || {}; return u.day === todayISO() ? u.n || 0 : 0; }
async function fhSearch() {
  const f = fhPrefs(), budget = fhBudget();
  if (!budget) { FH.msg = 'Add your monthly budget first.'; rerender(); return; }
  const areas = f.areas.map(a => ({ q: String(a.q || '').trim(), st: a.st })).filter(a => a.q);
  if (!areas.length) { FH.msg = 'Type at least one zip code or city.'; rerender(); return; }
  if (areas.some(a => !a.st)) { FH.msg = 'Choose a state for each area.'; rerender(); return; }
  const live = ON_SITE && !S.demo;
  if (live && fhUsedToday() + areas.length > FIND_PER_DAY) { FH.msg = `You can search ${FIND_PER_DAY} areas a day, and you've used ${fhUsedToday()}. Results you've already seen stay below.`; rerender(); return; }
  FH.busy = true; FH.msg = ''; rerender();
  const out = [], notes = [];
  for (const a of areas) {
    const zip = /^\d{5}$/.test(a.q), ceiling = fhCeiling(a.st, budget), max = Math.round(ceiling * 1.1 / 1000) * 1000;
    const min = num(f.min) != null && num(f.min) < max ? num(f.min) : Math.round(ceiling * 0.6 / 1000) * 1000;
    const label = zip ? `${a.q}, ${a.st}` : `${a.q.replace(/\b\w/g, c => c.toUpperCase())}, ${a.st}`;
    const note = { label, ceiling, min, max, count: 0, q: a.q, st: a.st, zip };
    if (!live) { const s = fhSample(label, a.st, min, max); s.forEach(l => out.push(l)); note.count = s.length; note.sample = true; notes.push(note); continue; }
    const p = new URLSearchParams({ state: a.st, min, max }); p.set(zip ? 'zip' : 'city', a.q);
    if (f.beds) p.set('beds', f.beds); if (f.baths) p.set('baths', f.baths); if (f.type) p.set('type', f.type);
    try {
      const r = await fetch('/api/homes?' + p.toString()), j = await r.json();
      if (!r.ok) note.error = j.message || 'The search did not answer.';
      else if (j.demo) note.error = 'The home search isn\'t switched on yet.';
      else { j.listings.forEach(l => out.push(l)); note.count = j.listings.length; note.checked = j.checked; }
    } catch (e) { note.error = 'You seem to be offline.'; }
    notes.push(note);
  }
  if (live) { A.findUse = { day: todayISO(), n: fhUsedToday() + areas.length }; saveAcct(); }
  const seen = new Set(), list = [];
  for (const l of out) {
    const k = l.address.toLowerCase(); if (seen.has(k)) continue; seen.add(k);
    const c = fhCost(l), total = c.monthly.total;
    const fit = total <= budget ? 'fits' : total <= budget * 1.1 ? 'stretch' : null;
    if (fit) list.push({ ...l, c, total, fit });
  }
  list.sort((x, y) => x.total - y.total);
  FH.results = { budget, notes, list, at: todayISO() }; FH.busy = false; rerender();
}
function fhAdd(i) {
  const l = FH.results && FH.results.list[i]; if (!l) return;
  if (S.houses.some(h => (h.address || '').toLowerCase() === l.address.toLowerCase())) { go('houses', { house: S.houses.find(h => (h.address || '').toLowerCase() === l.address.toLowerCase()).id }); return; }
  if (!houseAllowed()) { needPassDlg(); return; }
  const h = { id: uid('h'), address: l.address, price: l.price, tax: 0, ins: null, hoa: l.hoa || 0, beds: l.beds || undefined, baths: l.baths || undefined, sqft: l.sqft || undefined, year: l.year || undefined,
    dom: l.dom != null ? l.dom : undefined, county: l.county || undefined, state: l.state || undefined, credit: 0, transfer: null, notes: '', status: 'considering', ratings: [0, 0], offer: {}, repairs: [], docs: [],
    zillow: l.sample ? '' : safeUrl(fhLink(l)), mls: '', from: 'find' };
  if (h.hoa) h.hoaSrc = 'listing';
  S.houses.push(h); save(); FH.msg = `Added ${l.address} to your houses. Open it to run its public records check.`; rerender();
}
function fhResultHTML(l, i) {
  const m = l.c.monthly, cash = l.c.cashToClose, have = usableCash(), short = cash > have;
  const inList = S.houses.some(h => (h.address || '').toLowerCase() === l.address.toLowerCase());
  const facts = [l.beds && l.beds + ' bed', l.baths && l.baths + ' bath', l.sqft && l.sqft.toLocaleString('en-US') + ' sq ft', l.year && 'built ' + l.year, l.type && ((FH_TYPES.find(x => x[0] === l.type) || [0, l.type])[1]), l.dom != null && `${l.dom} day${l.dom === 1 ? '' : 's'} on market`].filter(Boolean).join(' · ');
  const parts = [['Principal and interest', m.principalInterest], ['Property tax', m.propertyTax], ['Insurance', m.insurance + (m.flood || 0)], ['Mortgage insurance', m.pmi], ['HOA', m.hoa]].filter(p => p[1] > 0.5);
  return `<div class="card fh-card"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px"><div><b>${esc(l.address)}</b><div class="k" style="margin-top:2px">${esc(facts)}</div></div>
   <span class="fit ${l.fit === 'fits' ? 'ok' : 'warn'}">${l.fit === 'fits' ? 'Fits' : 'Stretch'}</span></div>
   <div class="row" style="gap:18px;margin:10px 0 6px;align-items:baseline;flex-wrap:wrap"><span style="font:700 26px Fraunces,Inter,sans-serif">${money(l.total)}<small style="font:500 14px Inter;color:var(--mute)">/month all in</small></span><span>${money(l.price)} price</span><span class="${short ? 'warn-t' : ''}">${money(cash)} to close${short ? ` (${money(cash - have)} more than you have)` : ''}</span></div>
   <div class="fh-parts">${parts.map(p => `<span>${p[0]} <b>${money(p[1])}</b></span>`).join('')}</div>
   <div class="row" style="margin-top:10px">${inList ? `<button type="button" class="btn sm" data-fhadd="${i}">In your houses</button>` : `<button type="button" class="btn sm pri" data-fhadd="${i}">Add to my houses</button>`}${l.sample ? '' : `<a class="btn sm" href="${esc(fhLink(l))}" target="_blank" rel="noopener">Look it up on Zillow</a>`}</div></div>`;
}
function findLocked() {
  return `${H1('Homes that fit my budget', 'Homes for sale that fit what you can pay each month, all in.')}
  <div class="card" style="max-width:720px"><p style="margin-top:0">Most people shop by price and only count the mortgage. This search starts from your whole monthly budget, with taxes, insurance, mortgage insurance and HOA included, and shows homes for sale in the areas you choose that actually fit, before you talk to an agent or lender.</p>
  <p class="k">Included with a pass, for every area you search.</p><div class="row"><button type="button" class="btn pri" data-unlock="1">See passes</button><button type="button" class="btn" data-go="houses">Back to houses</button></div></div>`;
}
function findView() {
  if (!S.demo && !hasPass()) return findLocked();
  const f = fhPrefs(), b = fhBudget(), auto = !num(f.budget) && b, sts = Object.keys(STATE_DATA);
  const stSel = (a, i) => `<select data-fharea="st:${i}" aria-label="State for area ${i + 1}" style="max-width:110px">${a.st ? '' : '<option value="">State</option>'}${sts.map(c => `<option value="${c}"${c === a.st ? ' selected' : ''}>${c}</option>`).join('')}</select>`;
  const dp = S.nums.downPct, prog = { conventional: 'Conventional', fha: 'FHA', va: 'VA', usda: 'USDA' }[S.nums.program] || S.nums.program;
  const R = FH.results;
  return `${H1('Homes that fit my budget', 'Homes for sale that fit your whole monthly payment: principal and interest, property tax, insurance, mortgage insurance and HOA. Sorted by monthly cost only.')}
  <section class="card" style="margin-bottom:16px"><div class="grid2">
   <label class="f">Your all-in monthly budget<span class="in"><i>$</i><input type="text" inputmode="decimal" data-find="budget" value="${num(f.budget) ? num(f.budget).toLocaleString('en-US') : ''}" placeholder="${b ? b.toLocaleString('en-US') : '2,500'}"></span>
    <small>${auto ? `From your Money numbers: the comfortable payment, about ${money(b)}. Type a number to change it.` : b ? 'Your own number. Clear it to use the comfortable payment from your Money numbers.' : 'Add your income and savings in Money to fill this in, or type a number.'}</small></label>
   <div class="f"><span style="font-weight:600;font-size:14px">Your loan</span><p style="margin:6px 0 0">${esc(prog)} · ${dp ? dp + '% down' : 'your savings toward the down payment'} · ${rateUsed()}% rate · ${money(usableCash())} for buying</p><small><button type="button" class="term" data-go="money">Change these in Money</button></small></div>
  </div>
  <div class="f" style="margin-top:14px"><span style="font-weight:600;font-size:14px">Where to look <small class="k">(up to 3 zip codes or cities)</small></span>
   ${f.areas.map((a, i) => `<div class="row" style="flex-wrap:nowrap;margin-top:8px"><span class="in" style="flex:1"><input type="text" data-fharea="q:${i}" value="${esc(a.q || '')}" placeholder="Zip code or city" aria-label="Area ${i + 1}"></span>${stSel(a, i)}${f.areas.length > 1 ? `<button type="button" class="btn sm" data-fhdel="${i}" aria-label="Remove area ${i + 1}">Remove</button>` : ''}</div>`).join('')}
   ${f.areas.length < 3 ? '<button type="button" class="term" data-fhmore="1" style="margin-top:8px">+ Add another area</button>' : ''}</div>
  <div class="grid2" style="margin-top:14px"><label class="f">Bedrooms, at least<select data-find="beds"><option value="">Any</option>${[1, 2, 3, 4, 5].map(n => `<option value="${n}"${String(f.beds) === String(n) ? ' selected' : ''}>${n}+</option>`).join('')}</select></label>
   <label class="f">Bathrooms, at least<select data-find="baths"><option value="">Any</option>${[1, 1.5, 2, 3].map(n => `<option value="${n}"${String(f.baths) === String(n) ? ' selected' : ''}>${n}+</option>`).join('')}</select></label>
   <label class="f">Home type<select data-find="type">${FH_TYPES.map(([v, l]) => `<option value="${v}"${(f.type || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
   <label class="f">Lowest price <small class="k">(optional)</small><span class="in"><i>$</i><input type="text" inputmode="decimal" data-find="min" value="${num(f.min) ? num(f.min).toLocaleString('en-US') : ''}" placeholder="60% of your top price"></span></label></div>
  <div class="row" style="margin-top:14px;align-items:center"><button type="button" class="btn pri" data-fhgo="1"${FH.busy ? ' disabled' : ''}>${FH.busy ? 'Searching…' : 'Find homes that fit'}</button>${ON_SITE && !S.demo ? `<small class="k">${Math.max(0, FIND_PER_DAY - fhUsedToday())} of ${FIND_PER_DAY} area searches left today</small>` : ''}</div>
  ${FH.msg ? `<p class="${/^Added/.test(FH.msg) ? 'ok-t' : 'warn-t'}" role="status" style="margin:10px 0 0">${esc(FH.msg)}</p>` : ''}</section>
  ${R ? `<section aria-live="polite">${R.notes.map(n => `<p style="margin:0 0 6px">${n.error ? `<span class="warn-t">${esc(n.label)}: ${esc(n.error)}</span>` : `<b>${esc(n.label)}</b>: about <b>${money(n.ceiling)}</b> fits ${money(R.budget)}/month with no HOA. Searched ${money(n.min)} to ${money(n.max)}, ${n.count} for sale. <a class="term" href="${esc(fhAreaLink(n))}" target="_blank" rel="noopener">See every home in this range on Zillow</a>`}</p>`).join('')}
   ${R.notes.some(n => n.sample) ? '<p class="fd info" style="margin:8px 0"><span><b>Sample listings.</b> On the live site these are real homes for sale in the areas you choose.</span></p>' : ''}
   <p class="k" style="margin:8px 0 14px">${R.list.length ? (() => { const a = R.list.filter(x => x.fit === 'fits').length, z = R.list.length - a; return `${a} ${a === 1 ? 'fits' : 'fit'} your budget${z ? ` and ${z} ${z === 1 ? 'is a stretch' : 'are a stretch'} (up to 10% over)` : ''}. `; })() : 'Nothing fits in these areas and filters yet. Try another area, fewer bedrooms, or check your budget in Money. '}Taxes use your state's rate for a new buyer until the house's own records come in; insurance uses the state average.</p>
   <div class="stack" style="gap:12px">${R.list.map(fhResultHTML).join('')}</div>
   <p class="k" style="margin-top:14px">These are most of the homes for sale in your areas, not always every one: Zillow's search (the link beside each area) and your agent's MLS search have the full list. Every number is an estimate; your lender's word is final. Listings come from RentCast and can be a day old. ${BRAND} doesn't pick or rank homes; the order is monthly cost only.</p></section>` : ''}`;
}
function findInput(t) {
  const d = t.dataset || {};
  if (d.find) { const f = fhPrefs(); f[d.find] = t.value; save(); return true; }
  if (d.fharea) { const [k, i] = d.fharea.split(':'), f = fhPrefs(); if (f.areas[+i]) f.areas[+i][k] = t.value.slice(0, 40); save(); return true; }
  return false;
}
function findClick(d) {
  if (d.fhgo) { fhSearch(); return true; }
  if (d.fhadd != null) { fhAdd(+d.fhadd); return true; }
  if (d.fhmore) { const f = fhPrefs(); if (f.areas.length < 3) f.areas.push({ q: '', st: f.areas[f.areas.length - 1].st || '' }); save(); rerender(); return true; }
  if (d.fhdel != null) { const f = fhPrefs(); f.areas.splice(+d.fhdel, 1); save(); rerender(); return true; }
  if (d.findfrom) { // from the free affordability tool
    if (canPortal() && hasPass()) { fhPrefs().budget = Number(d.findfrom) || ''; if (W.state) fhPrefs().areas[0].st = fhPrefs().areas[0].st || W.state; save(); go('find'); }
    else siteGo('pricing');
    return true;
  }
  return false;
}
