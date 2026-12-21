// ---------------- Houses ----------------
const STATUS = [['considering', 'Possibility'], ['toured', 'Toured'], ['favorite', 'Top contender'], ['offer', 'Offer made'], ['contract', 'Under contract'], ['passed', 'Passed']];
const statusName = id => (STATUS.find(s => s[0] === id) || STATUS[0])[1];
const DECIDE = [['', 'Undecided'], ['fix', 'Ask seller to fix'], ['credit', 'Ask for a credit'], ['price', 'Ask for a lower price'], ['self', 'Fix it myself later'], ['leave', 'Leave it']];
const LEVELS = [['safety', 'Safety'], ['big', 'Big-ticket'], ['minor', 'Minor']];
let houseId = null, houseFilter = 'active';
const stars = n => n ? '★'.repeat(n) + '☆'.repeat(5 - n) : 'Not rated';

function housesView() {
  if (houseId) return houseDetail(S.houses.find(h => h.id === houseId));
  const list = S.houses.filter(h => houseFilter === 'all' || (houseFilter === 'active' ? h.status !== 'passed' : h.status === houseFilter));
  const cards = list.map(h => {
    const c = houseCost(h), flags = c.findings.filter(f => f.level !== 'info').length;
    return `<button type="button" class="card hcard" data-house="${h.id}"><span class="row" style="justify-content:space-between;width:100%"><span class="k">${esc(h.address || 'Untitled house')}</span><span class="row" style="gap:6px">${scoreBadge(h)}<span class="pill s-${h.status}">${statusName(h.status)}</span></span></span><span style="font:700 28px Fraunces,Inter,sans-serif">${money(c.monthly.total)}<small style="font:500 14px Inter;color:var(--mute)">/month</small></span><span style="font-size:14px">${money(priceUsed(h))} ${h.offer && h.offer.price ? 'offer' : 'price'} · ${money(c.cashToClose)} to close</span>${names().map((n, i) => `<span style="font-size:13px;color:var(--mute)">${esc(n)}: <span style="color:var(--warn)">${stars((h.ratings || [])[i])}</span></span>`).join('')}${concerns(h) ? `<span style="font-size:13px;color:var(--warn)">${concerns(h)} showing ${concerns(h) > 1 ? 'concerns' : 'concern'}</span>` : ''}${(() => { const ap = approvalCheck(h), pc0 = prosCons(h), skip = x => !ap || x.t !== ap.text, pc = { pros: pc0.pros.filter(skip), cons: pc0.cons.filter(skip) }; return (ap ? `<span class="aprv ${ap.ok ? 'ok' : 'bad'}">${ap.text}</span>` : '') + (pc.pros.length || pc.cons.length ? `<span class="pcmini">${pc.pros.slice(0, 2).map(x => `<span class="p">+ ${esc(x.t)}</span>`).join('')}${pc.cons.slice(0, 2).map(x => `<span class="c">− ${esc(x.t)}</span>`).join('')}</span>` : ''); })()}${flags ? `<span class="fd warn" style="margin:4px 0 0;padding:6px 10px">${flags} rule ${flags > 1 ? 'flags' : 'flag'} to check</span>` : ''}</button>`;
  }).join('');
  return `${H1('Houses', 'Every house you\'re considering, with its full monthly cost, pros and cons, documents, an offer plan and its repair list.')}
  ${S.houses.length ? housesStrip() : ''}
  <div class="row" style="justify-content:space-between;margin-bottom:14px">${S.houses.some(x => x.status === 'passed') || S.houses.length > 4 ? `<div class="row" role="group" aria-label="Filter">${[['active', 'Active'], ['favorite', 'Top contenders'], ['passed', 'Passed'], ['all', 'All']].map(([k, l]) => `<button type="button" class="chipbtn" data-hfilter="${k}"${houseFilter === k ? ' aria-current="true"' : ''}>${l}</button>`).join('')}</div>` : '<span></span>'}<div class="row">${S.houses.length > 1 ? `<div class="seg" role="group" aria-label="View">${[['cards', 'Cards'], ['table', 'Table']].map(([k, l]) => `<button type="button" data-hview="${k}" aria-pressed="${hView === k}" class="${hView === k ? 'on' : ''}">${l}</button>`).join('')}</div>` : ''}${S.houses.length ? '<button type="button" class="btn" data-packet="">Tour packet</button>' : ''}${S.houses.length > 1 ? '<button type="button" class="btn" data-go="compare">Compare</button>' : ''}<button type="button" class="btn" data-go="find">Find homes that fit</button><button type="button" class="btn pri" id="h-add">Add a house</button></div></div>
  <form class="card hidden" id="h-form" style="margin-bottom:18px"><h2 style="font-size:20px;margin-bottom:12px">Add a house</h2>
   <div class="shotbox"><label class="btn shotbtn" for="a-shot"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z M12 17a4 4 0 100-8 4 4 0 000 8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>Add it from a screenshot</label>
    <input type="file" id="a-shot" accept="image/*,application/pdf" multiple class="vh">
    <small id="a-shotmsg" aria-live="polite">On your phone? Screenshot the listing in the Zillow, Redfin or Realtor.com app and choose it here. ${BRAND} reads the price, taxes, size and price history.</small></div>
   <div class="ordiv" aria-hidden="true"><span>or</span></div>
   <div class="f lookbox"><label for="a-q">Paste a listing link or type the address</label><div class="row" style="flex-wrap:nowrap"><span class="in" style="flex:1"><input type="text" id="a-q" placeholder="zillow.com/homedetails/… or 123 Main St, Town, PA" autocomplete="off"></span><button type="button" class="btn pri" id="a-look">Look it up</button></div>
   <small id="a-qmsg" aria-live="polite">Zillow, Redfin, Realtor.com and Trulia links work. ${BRAND} reads the address from the link and fills in the rest.</small></div>
   <div class="grid2">
   <label class="f">Address or nickname<span class="in"><input type="text" id="a-address" required placeholder="22 Maple St"></span></label>
   <label class="f">Price <small class="k">(filled in for you when ${BRAND} finds it)</small><span class="in"><i>$</i><input type="text" inputmode="decimal" id="a-price" placeholder="380,000"></span></label>
  </div><details style="margin-top:12px"><summary class="sum">Add details yourself (optional: ${BRAND} fills these in from the listing, your documents and public records)</summary><div class="grid2" style="margin-top:10px">
   <label class="f"><span>${T('tax', 'Property tax')} per year</span><span class="in"><i>$</i><input type="text" inputmode="decimal" id="a-tax" placeholder="6,000"></span><small>From the listing</small></label>
   <label class="f">HOA dues per month<span class="in"><i>$</i><input type="text" inputmode="decimal" id="a-hoa" placeholder="0"></span></label>
   <label class="f">Zillow or Redfin link<span class="in"><input type="url" id="a-zillow" placeholder="https://www.zillow.com/homedetails/…"></span><small>Optional. Saved so it's one tap away.</small></label>
   <label class="f">MLS link from your agent<span class="in"><input type="url" id="a-mls" placeholder="https://"></span><small>Optional</small></label>
  </div></details><div class="row" style="margin-top:14px"><button type="submit" class="btn pri">Add house</button><button type="button" class="btn" id="h-cancel">Cancel</button></div></form>
  ${S.houses.length ? (cards ? (hView === 'table' && S.houses.length > 1 ? housesTable(list) : `<div class="grid2">${cards}</div>`) : '<p class="k">No houses in this view.</p>') : `<div class="card empty"><h2 style="font-size:22px;margin-bottom:8px">No houses yet</h2><p>Add a house you're considering, even just a price and taxes from the listing.</p><div class="row" style="justify-content:center"><button type="button" class="btn pri" id="h-add2">Add your first house</button><button type="button" class="btn" data-upload="listing">Upload a listing</button></div></div>`}
  ${nextCard(S.houses.length > 1 ? 'Rate each house after you tour it, then compare your favorites side by side.' : 'Add the houses you tour so you can compare their true cost, not just the price.', S.houses.length > 1 ? 'compare' : null, 'Compare houses')}`;
}
const hf = (h, k, label, unit, hint, ph) => fieldN('data-h', k, h[k], label, unit, hint, ph);
const of = (h, k, label, unit, hint, ph) => fieldN('data-o', k, (h.offer || {})[k], label, unit, hint, ph);
let houseTab = 'summary';
const HTABS_ALL = [['summary', 'Summary'], ['costs', 'Full costs'], ['docs', 'Documents'], ['notes', 'Visit notes'], ['offer', 'Offer'], ['repairs', 'Repairs'], ['projects', 'Projects']];
const htabs = h => HTABS_ALL.filter(([k]) => k !== 'repairs' || stageIdx(S.stage) >= 3 || (h.repairs || []).length || h.status === 'contract');
function houseDetail(h) {
  if (!h) { houseId = null; return housesView(); }
  const o = h.offer || {}, cont = o.cont || {};
  const facts = [h.beds && h.beds + ' bed', h.baths && h.baths + ' bath', h.sqft && Number(h.sqft).toLocaleString('en-US') + ' sq ft', h.year && 'built ' + h.year, h.sqft && h.price && money(h.price / h.sqft) + ' per sq ft'].filter(Boolean).join(' · ');
  let body = '';
  if (houseTab === 'summary') { if (S.demo || S.sample) sampleChecks(h); else if (ON_SITE && !h.fema && !h.comps && !CHK_BUSY.has(h.id) && (h.lat != null || /\d/.test(h.address || ''))) setTimeout(() => houseChecks(h), 0); }
  const fold = (id, title, sum, inner) => `<details class="fold card" id="${id}"${window.innerWidth > 900 ? ' open' : ''}><summary><span class="fold-t">${title}</span><span class="fold-s">${esc(sum)}</span></summary><div class="fold-b">${inner}</div></details>`;
  const nestFold = (id, title, sum, card) => `<details class="fold nest card" id="${id}"${window.innerWidth > 900 ? ' open' : ''}><summary><span class="fold-t">${title}</span><span class="fold-s">${esc(sum)}</span></summary><div class="fold-b">${card}</div></details>`;
  if (houseTab === 'summary') body = `${flagsCardHTML(h)}<div class="g2" style="margin-top:18px">
   <section class="card"><h2 style="font-size:19px;margin-bottom:12px">The numbers</h2><div class="grid2 tight">
    ${hf(h, 'price', 'List price', '$')}${hf(h, 'tax', 'Property tax per year', '$')}${hf(h, 'hoa', 'HOA per month', '$')}${hf(h, 'ins', 'Insurance per year', '$', 'Blank uses the assumption in Money', Number((S.nums.insMo || 0) * 12).toLocaleString('en-US'))}</div>
    <details style="margin-top:12px"><summary class="sum">More details</summary><div class="grid2 tight" style="margin-top:8px">${hf(h, 'transfer', T('transfer', 'Transfer tax') + ' you pay', '%', 'Varies by state and town')}${hf(h, 'beds', 'Bedrooms', 'n')}${hf(h, 'baths', 'Bathrooms', 'n')}${hf(h, 'sqft', 'Square feet', 'n')}${hf(h, 'year', 'Year built', 'n')}</div></details>
    <p style="margin:16px 0 0"><button type="button" class="term" data-htab="costs">See every line of the cost →</button></p></section>
   <section class="card sticky" id="h-out" aria-live="polite">${houseOut(h)}</section></div>
   <div style="margin-top:18px">${houseGuideHTML(h)}</div>
   <div style="margin-top:18px">${fold('h-comps', 'Similar homes listed nearby', compsSummary(h), compsCardHTML(h))}</div>
   <div style="margin-top:18px">${fold('h-flood', 'Flood map', floodSummary(h), floodCardHTML(h))}</div>
   ${trendsCardHTML(h) ? `<div style="margin-top:18px">${nestFold('h-trendsf', 'Home prices near this house', trendsSum(h), trendsCardHTML(h))}</div>` : ''}
   <div style="margin-top:18px">${nestFold('h-pcf', 'Pros and cons', (() => { const pc = prosCons(h); return `${pc.pros.length} pros · ${pc.cons.length} cons and things to check`; })(), prosConsCard(h))}</div>
   <div style="margin-top:18px">${researchCardHTML(h)}</div>
   <p style="margin:18px 0 0"><button type="button" class="linkbtn danger" data-remove="${h.id}">Remove this house</button></p>`;
  if (houseTab === 'projects') body = projectsHTML(h);
  if (houseTab === 'costs') body = `<div id="h-sheet">${costSheetHTML(h)}</div><div id="h-scen">${scenariosHTML(h)}</div>`;
  if (houseTab === 'notes') body = `${scorecardHTML(h)}<div class="g2 even" style="margin-top:16px"><section class="card"><h2 style="font-size:19px;margin-bottom:10px">Overall rating and notes</h2>${names().map((n, i) => `<div class="row" style="margin-bottom:8px"><span style="min-width:90px;font-weight:600">${esc(n)}</span><span class="row" style="gap:2px" role="group" aria-label="${esc(n)}'s rating">${[1, 2, 3, 4, 5].map(k => `<button type="button" class="star${(h.ratings || [])[i] >= k ? ' on' : ''}" data-rate="${h.id}:${i}:${k}" aria-label="${k} of 5">★</button>`).join('')}</span></div>`).join('')}
    <label class="f" style="margin-top:8px">Notes, pros and cons<textarea data-h="notes" style="min-height:120px">${esc(h.notes || '')}</textarea></label>
    <label class="f" style="margin-top:12px;max-width:240px">Date you toured<span class="in"><input type="date" data-h="tour" value="${esc(h.tour || '')}"></span></label></section>
    <div>${showingHTML(h, true)}</div></div>`;
  if (houseTab === 'offer') {
    const st = offerStage(h), live = ['sent', 'answer'].includes(st), n = live ? offerOptions(h).opts.length : 0;
    body = offerStepperHTML(h) + (live ? `<section class="card decide" id="rounds" style="margin-bottom:18px">${roundsHTML(h)}</section>` : '')
      + (st === 'plan' ? offerOptionsHTML(h) : live && n ? `<details class="optfold"><summary>Help me think it through (${n} option${n > 1 ? 's' : ''})</summary>${offerOptionsHTML(h)}</details>` : '') + offerTabHTML(h, live);
  }
  if (houseTab === 'docs') { readerHouse = h.id; body = docsTabHTML(h); }
  if (houseTab === 'repairs') body = `<div style="max-width:860px"><section class="card"><h2 style="font-size:19px">Repair list</h2><p class="k" style="margin:2px 0 8px">After the inspection, decide for each item: ask the seller to fix it, ask for a credit, ask for a lower price, or handle it yourself.</p>
    <div id="rep-list">${repairsHTML(h)}</div>
    <form id="rep-form" class="grid2 tight" style="margin-top:10px;align-items:end"><label class="f">Item<span class="in"><input type="text" id="r-title" placeholder="Roof flashing" required></span></label><label class="f">Type<select id="r-level">${LEVELS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label><label class="f">Rough cost<span class="in"><i>$</i><input type="text" inputmode="decimal" id="r-cost" placeholder="1,500"></span></label><button type="submit" class="btn">Add item</button></form>
    <p style="margin:12px 0 0"><button type="button" class="term" data-explain="inspection">Have the inspection report? Upload it and ${BRAND} fills this in</button></p></section>
    <p style="margin:14px 0 0"><button type="button" class="term" data-htab="offer">Turn these into a request: see credit or lower price in the Offer tab →</button></p></div>`;
  return `<button type="button" class="btn sm back" data-go="houses">← All houses</button>
  <div class="row" style="justify-content:space-between;align-items:flex-start"><div><h1 style="font-size:clamp(26px,4vw,36px)">${esc(h.address || 'Untitled house')}</h1>${facts ? `<p class="k" style="margin:4px 0 0;font-size:15px">${facts}</p>` : ''}${(() => { const ap = approvalCheck(h), ln = houseLinks(h); return `<div class="row" style="margin-top:8px;flex-wrap:wrap">${houseStateSelect(h)}${ap ? `<span class="aprv ${ap.ok ? 'ok' : 'bad'}">${ap.text}</span>` : ''}${ln}</div>`; })()}</div>
   <div class="row"><select data-h="status" aria-label="Status">${STATUS.map(([k, l]) => `<option value="${k}"${h.status === k ? ' selected' : ''}>${l}</option>`).join('')}</select><button type="button" class="btn" data-share="${h.id}">Share</button></div></div>
  <div class="seg big htabs" role="tablist" aria-label="House sections">${htabs(h).map(([k, l]) => `<button type="button" role="tab" data-htab="${k}" aria-selected="${houseTab === k}" class="${houseTab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  ${body}`;
}
function repairsHTML(h) {
  const rs = h.repairs || [];
  if (!rs.length) return '<p class="k" style="margin:8px 0 0">No items yet. Add them as you go, or sort your inspection report with AI.</p>';
  const ask = rs.filter(r => r.decision === 'credit' || r.decision === 'price').reduce((s, r) => s + (r.cost || 0), 0);
  return rs.map(r => `<div class="rep"><span class="pill lv-${r.level}">${(LEVELS.find(l => l[0] === r.level) || LEVELS[2])[1]}</span><div class="dl-m"><b>${esc(r.title)}</b><small>${r.cost ? 'About ' + money(r.cost) : 'No cost yet'}${r.ask ? ' · Ask: ' + esc(r.ask) : ''}</small></div><select data-rdec="${r.id}" aria-label="Decision for ${esc(r.title)}">${DECIDE.map(([k, l]) => `<option value="${k}"${(r.decision || '') === k ? ' selected' : ''}>${l}</option>`).join('')}</select><button type="button" class="btn sm danger" data-rdel="${r.id}" aria-label="Remove ${esc(r.title)}">✕</button></div>`).join('')
    + (ask ? `<p style="margin:10px 0 0;font-size:15px">Credit or price cut you'd ask for: <b>${money(ask)}</b>. Get bids before you settle on a number.</p>` : '');
}
function houseOut(h) {
  const c = houseCost(h), m = c.monthly;
  const parts = [['Principal and interest', m.principalInterest, 'var(--acc)', 'pi'], ['Property tax', m.propertyTax, 'color-mix(in srgb,var(--acc) 60%,var(--line))', 'tax'], ['Insurance', m.insurance, 'color-mix(in srgb,var(--acc) 30%,var(--line))', 'insurance'], ['Mortgage insurance', m.pmi, '#D9A35B', 'pmi'], ['HOA', m.hoa, '#8E8A80', 'hoa']].filter(p => p[1] > 0.5);
  const upkeep = priceUsed(h) * 0.01, year1 = m.total * 12 + upkeep;
  const o = h.offer || {};
  setTimeout(() => drawFindings($('h-flags'), c.findings, 'h'), 0);
  return `<div class="k">Monthly payment, all in${o.price ? ' · at your offer price' : ''}</div><div class="big">${money(m.total)}</div>
  <div class="segbar" role="img" aria-label="Payment broken into parts">${parts.map(p => `<div style="width:${p[1] / m.total * 100}%;background:${p[2]}"></div>`).join('')}</div>
  <div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;font-size:15px;margin-bottom:14px">${parts.map(p => `<span style="display:flex;gap:8px;align-items:center"><i style="width:12px;height:12px;border-radius:3px;background:${p[2]};flex:none"></i>${T(p[3], p[0])}</span><b>${money(p[1])}</b>`).join('')}</div>
  <h3 style="font-size:17px;margin:6px 0 2px">${T('cashtoclose', 'Cash to close')}: ${money(c.cashToClose)}</h3>
  <div class="kv"><span>${T('downpayment', 'Down payment')}</span><b>${money(c.down)} · ${pct(c.downRate)}</b></div>
  <div class="kv"><span>${T('closingcosts', 'Closing costs')}</span><b>${money(c.closingCosts)}</b></div>
  <div class="kv"><span>${T('prepaids', 'Prepaids and escrow')}</span><b>${money(c.prepaids)}</b></div>
  ${c.sellerCredit ? `<div class="kv"><span>${T('credit', 'Seller credit')}</span><b>−${money(c.sellerCredit)}</b></div>` : ''}
  <h3 style="font-size:17px;margin:16px 0 2px">Your first year: about ${money(year1)}</h3>
  <div class="kv"><span>12 monthly payments</span><b>${money(m.total * 12)}</b></div>
  <div class="kv"><span>Upkeep (planning guess: 1% of price)</span><b>${money(upkeep)}</b></div>
  ${S.nums.downPct && c.downRate < S.nums.downPct / 100 - 0.002 ? `<div class="fd warn"><span><b>Your cash covers ${pct(c.downRate)} down, not ${S.nums.downPct}%</b>After closing costs and your cushion, this is as far as your cash goes at this price.</span></div>` : ''}
  <div id="h-flags"></div>
  <p class="k" style="margin:12px 0 0">${S.nums.downPct ? 'Uses your planned ' + S.nums.downPct + '% down' : 'Puts all your available cash after the cushion toward the down payment (set a planned down payment in Money)'}, plus the planning fees and rate shown in Full costs. Swap in your ${T('le', 'Loan Estimate')} figures when you have them.</p>`;
}
function houseSummary(h) {
  const c = houseCost(h), o = h.offer || {}, cont = o.cont || {};
  const lines = [h.address, `Status: ${statusName(h.status)}${h.tour ? ', toured ' + nice(h.tour) : ''}`, `List price: ${money(h.price)}${o.price ? ' · Our offer: ' + money(o.price) : ''}`,
    `Estimated monthly, all in: ${money(c.monthly.total)} · Cash to close: ${money(c.cashToClose)} (estimates)`];
  if (o.earnest) lines.push(`Earnest money: ${money(o.earnest)}`);
  if (o.credit) lines.push(`Seller credit to ask for: ${money(o.credit)}`);
  const keep = Object.keys(cont).filter(k => cont[k] && k !== 'warranty'); if (o.price) lines.push(`Contingencies to keep: ${keep.length ? keep.join(', ') : 'none'}`);
  const con = concessions(h); if (con.parts.length > 1) lines.push('Seller pays: ' + con.parts.map(p => p[0].toLowerCase() + ' ' + money(p[1])).join(', '));
  if (o.closeDate) lines.push('Closing date: ' + nice(o.closeDate)); if (o.rentback) lines.push(`Rent-back: ${o.rentback} days`); if (o.gap) lines.push('Appraisal gap coverage up to ' + money(o.gap)); if (o.escMax) lines.push(`Escalation: beat other offers by ${money(o.escStep || 1000)}, up to ${money(o.escMax)}`); if (cont.warranty) lines.push('Seller pays for a home warranty'); if (o.included) lines.push('Included: ' + o.included);
  (h.rounds || []).forEach(r => lines.push(`${nice(r.date)}: ${r.who === 'you' ? 'we offered' : 'seller ' + r.status} ${money(r.price)}${r.credit ? ' with ' + money(r.credit) + ' credit' : ''}${r.notes ? ' (' + r.notes + ')' : ''}`));
  names().forEach((n, i) => { if ((h.ratings || [])[i]) lines.push(`${n}'s rating: ${h.ratings[i]}/5`); });
  if (h.notes) lines.push('Notes: ' + h.notes);
  (h.repairs || []).forEach(r => lines.push(`Repair: ${r.title}${r.cost ? ' (~' + money(r.cost) + ')' : ''}${r.decision ? ' → ' + DECIDE.find(d => d[0] === r.decision)[1] : ''}`));
  return lines.join('\n');
}
function compareView() {
  const hs = S.houses.filter(h => h.status !== 'passed'); if (hs.length < 2) { return housesView(); }
  const cs = new Map(hs.map(h => [h, houseCost(h)]));
  return `<button type="button" class="btn sm" data-go="houses" style="margin-bottom:12px">← All houses</button>${H1('Compare', 'Your active houses side by side. Lowest monthly, cash to close and first-year cost are marked.')}
  <div class="row" style="justify-content:flex-end;margin-bottom:10px"><button type="button" class="btn sm" data-packet="">Tour packet (Word or PowerPoint)</button><button type="button" class="btn sm" data-csv="all">Download all houses as a spreadsheet</button></div>
  ${compareBlock(hs, h => h.address, [['Status', h => statusName(h.status)], ['Your scorecard', h => scoreText(h)], ['Price', h => money(priceUsed(h)), null], ['Down payment', h => money(cs.get(h).down) + ' · ' + pct(cs.get(h).downRate), null], ['Principal and interest', h => money(cs.get(h).monthly.principalInterest), null], ['Taxes and insurance', h => money(cs.get(h).monthly.propertyTax + cs.get(h).monthly.insurance), null], ['Mortgage insurance', h => money(cs.get(h).monthly.pmi), null], ['Monthly, all in', h => money(cs.get(h).monthly.total), h => cs.get(h).monthly.total], ['Cash to close', h => money(cs.get(h).cashToClose), h => cs.get(h).cashToClose], ['Left after closing', h => money(usableCash() - cs.get(h).cashToClose), null], ...(S.nums.takeHome ? [['Left over each month', h => money(S.nums.takeHome - cs.get(h).monthly.total - (S.nums.debts || 0) - (S.nums.spending || 0) - priceUsed(h) * 0.01 / 12), null]] : []), ['First year', h => money(cs.get(h).monthly.total * 12 + priceUsed(h) * 0.01), h => cs.get(h).monthly.total * 12 + priceUsed(h) * 0.01], ['Property tax', h => money(h.tax) + '/yr', null], ['HOA', h => money(h.hoa || 0) + '/mo', null], ...names().map((n, i) => [esc(n) + '\'s rating', h => stars((h.ratings || [])[i]), null]), ['Showing concerns', h => String(concerns(h)), null], ['Repair items', h => String((h.repairs || []).length), null], ['Rule flags', h => String(cs.get(h).findings.filter(f => f.level !== 'info').length), null], ['Notes', h => esc(h.notes || '—'), null]])}
  ${nextCard('Pick a favorite and fill in its offer plan before you talk to your agent.', 'houses', 'Open Houses')}`;
}
