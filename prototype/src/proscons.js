// ---------------- Each house: pros and cons, documents, links, pre-approval check, table view ----------------
const HDOCS = [['listing', 'Listing', 'Price, taxes and details, from a screenshot or PDF of Zillow, Redfin or the MLS sheet'], ['disclosure', 'Seller\'s disclosure', 'What the seller knows about problems with the house'], ['floorplan', 'Floor plan', 'Room sizes and layout'], ['inspection', 'Inspection report', 'Turns into your repair list'], ['hoa', 'HOA documents', 'Dues, rules, reserves, special assessments'], ['appraisal', 'Appraisal', 'Whether the house is worth the price'], ['contract', 'Purchase agreement', 'Deadlines and terms']];
let hView = 'cards', readerHouse = '';
const safeUrl = u => /^https:\/\/[^\s"'<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '';
const linkName = u => { try { const host = new URL(u).hostname.replace(/^www\./, ''); return /zillow/.test(host) ? 'Zillow' : /redfin/.test(host) ? 'Redfin' : /realtor\.com/.test(host) ? 'Realtor.com' : /homes\.com/.test(host) ? 'Homes.com' : host; } catch (e) { return 'Link'; } };
function houseLinks(h) {
  const ls = [['zillow', h.zillow], ['mls', h.mls], ['link2', h.link2]].map(([k, u]) => [k, safeUrl(u)]).filter(x => x[1]);
  return ls.map(([k, u]) => `<a class="linkchip" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(k === 'mls' ? 'MLS listing' : linkName(u))} ↗</a>`).join('');
}
function comfortable() { return S.nums.income && S.nums.cash != null ? afford([0.25, 0.36]) : null; }
function approvalCheck(h) {
  const a = Number(S.nums.approved) || 0; if (!a) return null;
  const p = priceUsed(h);
  return p <= a ? { ok: true, text: `Within your pre-approval (${money(a)})` } : { ok: false, text: `${money(p - a)} over your pre-approval (${money(a)})` };
}
// Pros and cons from the numbers, the listing, your documents, your visit and (if asked) AI. Every point says where it came from.
function prosCons(h) {
  const pros = [], cons = [], add = (list, t, src) => { if (t && !list.some(x => x.t === t)) list.push({ t, src }); };
  const c = houseCost(h), price = priceUsed(h), lo = comfortable(), ap = approvalCheck(h), N = S.nums;
  if (ap) add(ap.ok ? pros : cons, ap.text, 'Your numbers');
  if (lo && lo.price) add(price <= lo.price ? pros : cons, price <= lo.price ? 'Inside your comfortable price' : `${money(price - lo.price)} above your comfortable price`, 'Your numbers');
  const act = S.houses.filter(x => x.status !== 'passed' && priceUsed(x));
  if (act.length > 1) {
    const ms = act.map(x => houseCost(x).monthly.total), me = c.monthly.total;
    if (me <= Math.min(...ms) + 0.5) add(pros, 'Lowest monthly payment of your houses', 'Your numbers');
    else if (me >= Math.max(...ms) - 0.5) add(cons, 'Highest monthly payment of your houses', 'Your numbers');
    const pp = act.filter(x => x.sqft).map(x => priceUsed(x) / x.sqft);
    if (h.sqft && pp.length > 1) { const mine = price / h.sqft; if (mine <= Math.min(...pp) + 0.01) add(pros, `Best price per square foot (${money(mine)})`, 'Listing'); }
  }
  if (h.tax && price) { const r = h.tax / price * 100, hs = houseIn(h).st, base = hs ? hs.avgTaxRate : Number(N.taxRate) || 1.25; if (r < base * 0.85) add(pros, `Property tax lower than typical (${money(h.tax)} a year)`, 'Listing'); else if (r > base * 1.2) add(cons, `High property tax: ${money(h.tax)} a year`, 'Listing'); }
  if (Number(h.hoa) > 0) add(cons, `HOA dues: ${money(h.hoa)} a month`, 'Listing');
  if (h.year) { if (h.year >= 2005) add(pros, `Newer home (built ${h.year})`, 'Listing'); else if (h.year <= 1970) add(cons, `Built ${h.year}: ask the age of the roof, furnace, wiring and plumbing`, 'Listing'); }
  if (Number(h.credit) > 0) add(pros, `Seller offering ${money(h.credit)} toward your costs`, 'Listing');
  (h.highlights || []).slice(0, 4).forEach(x => add(pros, String(x), 'Listing'));
  const sh = h.showing || {}, okN = Object.values(sh).filter(v => v === 'ok').length;
  SHOWING.filter(([id]) => sh[id] === 'concern').forEach(x => add(cons, x[1], 'Your visit'));
  if (okN >= 4 && !Object.values(sh).includes('concern')) add(pros, 'Nothing worrying marked at the showing', 'Your visit');
  { const sp = scorePC(h); sp.pros.forEach(x => add(pros, x, 'Your scorecard')); sp.cons.forEach(x => add(cons, x, 'Your scorecard')); }
  const rs = (h.ratings || []).filter(Boolean); if (rs.length) { const avg = rs.reduce((a, b) => a + b, 0) / rs.length; if (avg >= 4) add(pros, rs.length > 1 ? 'You both rated it highly' : 'You rated it highly', 'Your visit'); else if (avg <= 2) add(cons, 'Low ratings after the visit', 'Your visit'); }
  (h.docs || []).forEach(d => (d.items || []).filter(it => it.level === 'safety' || it.level === 'big').slice(0, 3).forEach(it => add(cons, it.title, kindName(d.kind))));
  researchChecks(h).filter(x => x.level !== 'info' && x.title !== 'No property tax yet').forEach(x => add(cons, x.title, 'Public records'));
  c.findings.filter(f => f.level === 'stop' || f.level === 'warn').forEach(f => add(cons, f.title, 'Lending rules'));
  if (h.ai) { (h.ai.pros || []).forEach(x => add(pros, x, 'AI review')); (h.ai.cons || []).forEach(x => add(cons, x, 'AI review')); }
  return { pros, cons };
}
const pcList = (list, cls, n) => list.length ? `<ul class="pc ${cls}">${list.slice(0, n).map(x => `<li><span>${esc(x.t)}</span><small>${esc(x.src)}</small></li>`).join('')}</ul>` : `<p class="k" style="margin:4px 0 0">${cls === 'pro' ? 'None yet.' : 'None found yet.'}</p>`;
function prosConsCard(h) {
  const pc = prosCons(h), a = h.ai;
  return `<section class="card" id="h-pc"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="font-size:19px;margin-bottom:2px">Pros and cons</h2><p class="k" style="margin:0">From the numbers, the listing, your documents and your visit. Each point says where it came from.</p></div>
   <button type="button" class="btn sm" data-aipc="${h.id}">${a ? 'Refresh the AI review' : 'Add an AI review'}</button></div>
   <div class="g2 even" style="margin-top:12px"><div><h3 class="pch pro">Pros</h3>${pcList(pc.pros, 'pro', 8)}</div><div><h3 class="pch con">Cons and things to check</h3>${pcList(pc.cons, 'con', 8)}</div></div>
   ${a && (a.ask || []).length ? `<details class="qs" style="margin-top:8px"><summary>Questions to ask about this house</summary><ul>${a.ask.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>` : ''}
   <div id="pc-status" class="k" aria-live="polite" style="margin-top:8px">${a ? `AI review from ${nice(a.date)}. AI can be wrong; check anything important yourself.` : (h.docs || []).length ? '' : 'Add the listing and seller\'s disclosure in Documents for a fuller picture.'}</div></section>`;
}
async function aiProsCons(h) {
  const st = $('pc-status'), say = s => { if (st) st.textContent = s; };
  await ensureSample();
  if (!sample) { say('The AI review isn\'t available in this view. Open the portal on claude.ai to use it.'); return; }
  const ok = aiCheck('proscons'); if (!ok.ok) { aiBlocked(ok, 'pc-status'); return; }
  const btn = document.querySelector(`[data-aipc="${h.id}"]`); if (btn) btn.disabled = true;
  say('Reviewing this house…');
  try {
    const c = houseCost(h), lo = comfortable();
    const facts = { address: h.address, price: priceUsed(h), listPrice: h.price, beds: h.beds, baths: h.baths, sqft: h.sqft, yearBuilt: h.year, taxPerYear: h.tax, taxSource: h.taxSrc || 'entered', hoaPerMonth: h.hoa, floodZone: h.floodZone || null, sellerCredit: h.credit,
      monthlyAllIn: Math.round(c.monthly.total), cashToClose: Math.round(c.cashToClose), comfortablePrice: lo ? Math.round(lo.price) : null, preApproved: Number(S.nums.approved) || null,
      highlights: h.highlights || [], notes: (h.notes || '').slice(0, 1200), showingConcerns: SHOWING.filter(([id]) => (h.showing || {})[id] === 'concern').map(x => x[1]),
      documents: (h.docs || []).map(d => ({ kind: kindName(d.kind), summary: d.summary, items: (d.items || []).map(i => i.title + ': ' + (i.what || '')) })) };
    const v = await sample.json(RULES + `\n\nGive a home buyer a balanced pros and cons list for this one house, using only the facts below. Reply with JSON only: {"pros":["up to 5 short points"],"cons":["up to 5 short points"],"ask":["up to 3 questions to ask the agent, seller or inspector"]}. Each point under 15 words, concrete, and based on a fact given. Don't repeat the price or monthly payment as a point. Never mention the neighborhood's people, schools' demographics, or anything about who lives nearby. Facts: ${JSON.stringify(facts)}`, { cache: false });
    const clip = a => (Array.isArray(a) ? a : []).map(x => String(x).slice(0, 140)).filter(Boolean).slice(0, 5);
    h.ai = { pros: clip(v.pros), cons: clip(v.cons), ask: clip(v.ask).slice(0, 3), date: todayISO() }; save(); aiSpend('proscons'); rerender();
  } catch (e) { say(e && e.code === 'rate_limited' ? '' + BRAND + ' is busy. Try again in a minute.' : 'The review didn\'t work this time. Try again.'); if (btn) btn.disabled = false; }
}
function recordHouseDoc(hid, kind, name, v) {
  const h = S.houses.find(x => x.id === hid); if (!h) return;
  h.docs = (h.docs || []).filter(d => kind === 'other' || d.kind !== kind);
  h.docs.push({ id: uid('f'), kind, name: String(name).slice(0, 120), date: todayISO(), summary: String(v.summary || '').slice(0, 600), items: (v.items || []).slice(0, 8).map(it => ({ level: ['safety', 'big', 'minor', 'info'].includes(it.level) ? it.level : 'info', title: String(it.title || '').slice(0, 120), what: String(it.what || '').slice(0, 240) })) });
  if (kind === 'listing' && v.fields && Array.isArray(v.fields.highlights)) h.highlights = v.fields.highlights.map(x => String(x).slice(0, 120)).slice(0, 4);
  save();
}
function docsTabHTML(h) {
  const have = k => (h.docs || []).find(d => d.kind === k), lv = { safety: 'stop', big: 'warn', minor: 'info', info: 'info' };
  const row = ([k, l, d]) => { const x = have(k); return `<div class="hdoc${x ? ' have' : ''}"><div><b>${l}</b><small>${x ? `${esc(x.name)} · read ${nice(x.date)}` : 'Not yet. ' + d}</small>${x && x.summary ? `<p>${esc(x.summary)}</p>` : ''}${x ? (x.items || []).filter(i => i.level !== 'info').slice(0, 3).map(i => `<div class="fd ${lv[i.level]}"><span><b>${esc(i.title)}</b>${esc(i.what)}</span></div>`).join('') : ''}</div>
    <div class="row" style="flex:none">${x ? `<button type="button" class="linkbtn danger" data-hdocdel="${x.id}">Remove</button>` : ''}</div></div>`; };
  const others = (h.docs || []).filter(d => !HDOCS.some(([k]) => k === d.kind));
  return `<div class="g2"><div class="stack">${readerHTML()}<section class="card"><h2 style="font-size:19px;margin-bottom:2px">What ${BRAND} has for this house</h2><p class="k" style="margin:0 0 10px">Each document you drop lands here on its own. ${BRAND} keeps what it found, not the file.</p>
   <div class="stack" style="gap:0">${HDOCS.map(row).join('')}${others.map(x => row([x.kind, kindName(x.kind), ''])).join('')}</div></section></div>
  <div class="stack"><section class="card"><h2 style="font-size:19px;margin-bottom:2px">Links</h2><p class="k" style="margin:0 0 10px">${ON_SITE ? 'Paste a listing link when you add a house and ' + BRAND + ' fills in the details.' : 'Keep the listing links one tap away.'}</p>
   <div class="stack">${['zillow', 'mls', 'link2'].map(k => `<label class="f">${{ zillow: 'Zillow or Redfin link', mls: 'MLS link from your agent', link2: 'Another link' }[k]}<span class="in"><input type="url" data-h="${k}" data-u="t" value="${esc(h[k] || '')}" placeholder="https://"></span></label>`).join('')}</div>
   <div class="row" style="margin-top:10px" id="h-links">${houseLinks(h)}</div></section></div></div>`;
}
function housesTable(list) {
  const rows = list.map(h => { const c = houseCost(h), m = c.monthly, ap = approvalCheck(h), pc = prosCons(h);
    return `<tr><th scope="row"><button type="button" class="term" data-house="${h.id}">${esc(h.address || 'Untitled house')}</button></th><td><span class="pill s-${h.status}">${statusName(h.status)}</span></td><td>${money(priceUsed(h))}</td><td><b>${money(m.total)}</b></td><td>${money(m.principalInterest)}</td><td>${money(m.propertyTax + m.insurance)}</td><td>${money(m.pmi + m.hoa)}</td><td>${money(c.cashToClose)}</td><td>${ap ? (ap.ok ? '<span class="ok-t">Within</span>' : '<span class="bad-t">Over</span>') : '—'}</td><td>${pc.pros.length} / ${pc.cons.length}</td></tr>`; }).join('');
  return `<div class="card" style="padding:0"><div class="scroll"><table class="tbl htable"><thead><tr><th>House</th><th>Status</th><th>Price</th><th>Monthly, all in</th><th>Principal and interest</th><th>Taxes and insurance</th><th>PMI and HOA</th><th>Cash to close</th><th>Pre-approval</th><th>Pros / cons</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
}
function housesStrip() {
  const a = Number(S.nums.approved) || 0, lo = comfortable();
  return `<div class="hstrip"><span>Pre-approved up to <b>${a ? money(a) : '—'}</b>${a ? '' : ' <button type="button" class="term" data-setapproved="1">Add it</button>'}</span>${lo ? `<span>Comfortable up to <b>${money(lo.price)}</b></span>` : ''}<span>Rate used <b>${rateUsed()}%</b></span></div>`;
}
