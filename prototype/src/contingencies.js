// ---------------- Contingencies: what each protection is, how states differ, and the deal after "accepted" ----------------
// Plain-language explanations only. The buyer's agent or attorney writes the contract; the state's standard form sets the real days.
const CONT_LIB = {
  earnest: { name: 'Earnest money deposit', what: 'Your deposit is due to the escrow holder a few days after signing. Paying late can put you in default. Confirm the wiring or check instructions by phone with the escrow holder first.', fixed: true },
  attorney: { name: 'Attorney review', what: 'A short window right after signing when either side\'s attorney can approve the contract, ask for changes, or cancel it.', fixed: true },
  option: { name: 'Option period', what: 'You pay the seller a small option fee for the right to cancel for any reason during this window. Buyers use it for inspections and repair requests. Cancel inside it and your earnest money comes back; the option fee doesn\'t.', fixed: true, negotiated: true },
  duediligence: { name: 'Due diligence period', what: 'You can cancel for any reason before this period ends and get your earnest money back. Get the inspection, appraisal and loan approval done inside it; after it ends, most of those ways out are gone.', fixed: true, negotiated: true },
  inspection: { name: 'Inspection', what: 'You hire an inspector. Before the deadline you can ask for repairs, a credit or a lower price, or cancel and get your earnest money back.', waive: 'Without it you buy the house as it is, and anything the inspector would have found becomes your cost.', issue: 'Ask for repairs, a credit or a lower price, or cancel before the deadline.' },
  lead: { name: 'Lead paint test', what: 'For homes built before 1978, federal rules give you a 10-day window to test for lead-based paint, unless you agree to a different time or waive it.', waive: 'You can skip the test, but lead paint is a real hazard for young children and pregnant women.', src: 'https://www.epa.gov/lead/lead-based-paint-disclosure-rule-section-1018-title-x' },
  hoa: { name: 'HOA document review', what: 'Time to read the association\'s rules, budget and any planned special assessments, and cancel if they don\'t work for you.', waive: 'Without it you\'re bound by rules and fees you haven\'t read.' },
  appraisal: { name: 'Appraisal', what: 'If the lender\'s appraisal comes in below your price, you can renegotiate or cancel and keep your earnest money.', waive: 'Without it, a low appraisal means you cover the difference in cash or risk your earnest money.', issue: 'Ask for a lower price, split the difference, cover it in cash, challenge it, or cancel.' },
  financing: { name: 'Financing', what: 'If your loan isn\'t approved by the deadline, you can cancel and get your earnest money back.', waive: 'Without it, if your loan falls through you can lose your earnest money.', issue: 'Ask your lender exactly what\'s missing, and ask the seller in writing for more time before the deadline.' },
  sale: { name: 'Sale of your current home', what: 'Your purchase depends on selling your current home. Sellers often accept this with a kick-out clause: if another offer comes in, you get a few days to drop the condition or step aside.' },
  insurance: { name: 'Insurance', what: 'Time to get a homeowners insurance quote you can accept. Worth adding where coverage is hard to get or expensive, such as coastal, flood or wildfire areas.', optional: true },
  title: { name: 'Clear title', what: 'The title search must show the seller can hand over the house free of unexpected liens or claims. Almost every contract includes it.', fixed: true }
};
const CONT_DAYS = { inspection: 10, lead: 10, hoa: 7, appraisal: 21, financing: 30, sale: 60, insurance: 10 };
// How the standard contract works in states that differ most. Days are the form's defaults where it has them, otherwise a planning number.
const STATE_RULES = {
  PA: { form: 'the Pennsylvania Association of Realtors Agreement of Sale', days: { inspection: 10 }, src: 'https://parealtors.org/inspection-contingency-review',
    notes: ['If the inspection blank is left empty, the standard agreement gives 10 days, and your decision (accept, ask for fixes, or cancel) is due by the last day.', 'Deadlines are firm: the agreement says time is of the essence, so a missed date can put you in default.', 'Separate tests for wood-destroying insects, radon and water or sewer are common choices on the form.'] },
  NJ: { form: 'an agent-prepared New Jersey contract', extra: [{ id: 'attorney', days: 3, business: true }], src: 'https://law.justia.com/cases/new-jersey/appellate-division-published/1983/191-n-j-super-617-0.html',
    notes: ['After everyone signs, there\'s a 3-business-day attorney review. Either side\'s attorney can cancel or ask for changes for any reason.'] },
  IL: { form: 'the Multi-Board Residential Real Estate Contract', extra: [{ id: 'attorney', days: 5, business: true }], days: { inspection: 5 }, src: 'https://www.oflaherty-law.com/learn-about-law/attorney-modification-of-residential-real-estate-contracts',
    notes: ['Attorney review and the inspection window usually run 5 business days after signing. If no attorney objects in time, the contract stands as written.'] },
  TX: { form: 'the Texas Real Estate Commission contract', extra: [{ id: 'option', days: 7 }], replaces: ['inspection'], src: 'https://www.trec.texas.gov/i%E2%80%99m-buying-house-do-i-have-have-pay-option-period-be-able-buy-house',
    notes: ['Texas uses an option period instead of an inspection contingency. You pay the seller an option fee for the right to cancel for any reason during a set number of days, and use that time for inspections and repair requests.', 'After the option period, an inspection problem alone doesn\'t let you cancel and get your earnest money back.'] },
  CA: { form: 'the California Association of Realtors purchase agreement', days: { inspection: 17, appraisal: 17, financing: 17 }, src: 'https://www.car.org/-/media/CAR/Documents/Transaction-Center/PDF/QUICK-GUIDES/Quick-Guide---Navigating-Contingencies-in-the-Contract.pdf',
    notes: ['The standard form gives 17 days by default to investigate the property, review the appraisal and get the loan; you remove each contingency in writing.'] },
  FL: { form: 'the Florida Realtors/Florida Bar "AS IS" contract', days: { inspection: 15, financing: 30 }, src: 'https://www.lowndes-law.com/newsroom/insights/florida-residential-as-is-contract-series-part-4-offer-expiration-and-closing-timeline',
    notes: ['With the AS IS contract the seller doesn\'t agree to fix anything, but you can cancel for any reason during the inspection period (15 days if left blank).', 'The loan approval period is 30 days if left blank. Insurance can be costly here, so get a quote early.'] },
  NC: { form: 'the North Carolina Offer to Purchase and Contract', extra: [{ id: 'duediligence', days: 21 }], replaces: ['inspection', 'appraisal', 'financing'], src: 'https://bulletins.ncrec.gov/due-diligence-questions-and-answers/',
    notes: ['North Carolina uses a due diligence period: you can cancel for any reason before it ends and get your earnest money back, but not the due diligence fee you paid the seller.', 'Get inspections, the appraisal and loan approval done inside that period. Its length and fee are negotiated.'] },
  GA: { form: 'the Georgia Association of Realtors Purchase and Sale Agreement', extra: [{ id: 'duediligence', days: 10 }], replaces: ['inspection'], src: 'https://open-exam-prep.com/study-guides/ga-real-estate/georgia-contracts-disclosures/georgia-purchase-contracts',
    notes: ['Georgia uses a due diligence period for inspections: you can cancel for any reason before it ends. Financing and appraisal protections are separate. Its length is negotiated.'] },
  MA: { form: 'a Massachusetts Offer to Purchase, then a Purchase and Sale Agreement', src: 'https://www.mass.gov/info-details/residential-home-inspections',
    notes: ['A signed Offer to Purchase is usually a binding contract. The inspection normally happens before the longer Purchase and Sale Agreement is signed.', 'Since October 15, 2025, sellers can\'t require you to skip the inspection, and they can\'t accept an offer that says you will.'] },
  NY: { form: 'an attorney-drafted contract', src: 'https://www.nycbar.org/get-legal-help/article/real-property-law/purchase-sale-real-property/',
    notes: ['An accepted offer isn\'t binding until the attorneys write the contract and both sides sign; inspections usually happen before you sign.'] }
};
function stateRule(h) { return STATE_RULES[houseState(h)] || null; }
// The protections that apply to this house, in deal order, with their days.
function contsFor(h) {
  const r = stateRule(h) || {}, rep = r.replaces || [], o = h.offer || {}, cont = o.cont || {}, days = o.days || {};
  const list = [];
  (r.extra || []).forEach(x => list.push({ id: x.id, days: days[x.id] || x.days, business: !!x.business, kept: true, fixed: true }));
  const add = (id, show = true) => { if (!show || rep.includes(id)) return; const d = days[id] || (r.days || {})[id] || CONT_DAYS[id]; list.push({ id, days: d, kept: CONT_LIB[id].fixed ? true : cont[id] !== false && (cont[id] || ['inspection', 'appraisal', 'financing', 'lead', 'hoa'].includes(id)), fixed: !!CONT_LIB[id].fixed }); };
  add('inspection'); add('lead', h.year && h.year < 1978); add('hoa', (h.hoa || 0) > 0); add('appraisal'); add('financing'); add('sale', !!S.profile.selling); add('insurance'); add('title');
  if (list.find(x => x.id === 'sale')) list.find(x => x.id === 'sale').kept = !!cont.sale;
  if (list.find(x => x.id === 'insurance')) list.find(x => x.id === 'insurance').kept = !!cont.insurance;
  return list;
}
// The offer form's protections section: each protection, what it does, its days, and what you give up without it.
function contFormHTML(h) {
  const r = stateRule(h), st = houseState(h), list = contsFor(h);
  return `<div class="k" style="margin:14px 0 6px">Protections to keep (${T('contingency', 'contingencies')})</div>
  ${st ? `<div class="statecard"><b>${r ? `How offers work in ${esc(stateName(st))}` : `Offers in ${esc(stateName(st))}`}</b>${r ? `<span>Most offers use ${esc(r.form)}.</span><ul>${r.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul><a href="${esc(r.src)}" target="_blank" rel="noopener" class="k">Where this comes from</a>` : '<span>Your agent\'s standard state form sets the days. Common ranges: inspection 7 to 10 days, appraisal 1 to 3 weeks, financing 21 to 30 days.</span>'}</div>` : ''}
  <div class="conts">${list.map(x => { const L = CONT_LIB[x.id];
    return `<div class="cont${x.kept ? '' : ' off'}"><div class="row" style="justify-content:space-between;align-items:center;gap:8px">${x.fixed ? `<span class="chkfix">✓ <b>${L.name}</b></span>` : `<label class="f chk" style="margin:0"><input type="checkbox" class="cb" data-oc="${x.id}"${x.kept ? ' checked' : ''}><b>${L.name}</b></label>`}
      ${x.id === 'title' ? '<small class="k">Always included</small>' : `<span class="daysin"><input type="text" inputmode="numeric" data-odays="${x.id}" value="${x.days || ''}" aria-label="${L.name} days"> ${x.business ? 'business days' : 'days'}</span>`}</div>
      <small>${esc(L.what)}${L.negotiated ? ' The number of days is negotiated.' : ''}</small>${!x.kept && L.waive ? `<small class="waive">${esc(L.waive)}</small>` : ''}${L.src ? ` <a href="${L.src}" target="_blank" rel="noopener" class="k" style="font-size:12.5px">Source</a>` : ''}</div>`; }).join('')}</div>`;
}

// ---------------- The deal: from "accepted" to clear to close ----------------
function addBizDays(iso0, n) { const d = parseD(iso0); if (!d) return ''; let k = 0; while (k < n) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w && w < 6) k++; } return iso(d); }
const dealDue = (deal, c) => deal.signed ? (c.business ? addBizDays(deal.signed, c.days || 0) : addDays(deal.signed, c.days || 0)) : '';
let dealPanel = {};   // which step's help is open: { [houseId]: stepId }
function startDealForm(h) {
  const o = h.offer || {}, list = contsFor(h).filter(x => x.id !== 'insurance' || x.kept);
  return `<form id="deal-form" class="stack" style="gap:10px" data-h="${h.id}"><div class="fd info"><span><b>Congratulations, your offer was accepted</b>Confirm what's in the signed contract and ${BRAND} will track every deadline and walk you through each step.</span></div>
   <div class="grid2 tight">${fieldT('id', 'df-signed', todayISO(), 'Date everyone signed', 'date')}${fieldT('id', 'df-close', o.closeDate || '', 'Closing date (from the contract)', 'date')}</div>
   <div class="k">Protections in the signed contract</div>
   ${list.filter(x => x.id !== 'title').map(x => `<label class="f chk" style="margin:0"><input type="checkbox" class="cb" name="dfc" value="${x.id}"${x.kept ? ' checked' : ''}${x.fixed ? ' disabled' : ''}>${CONT_LIB[x.id].name} · <input type="text" inputmode="numeric" class="dmini" name="dfd-${x.id}" value="${x.days || ''}" aria-label="days"> ${x.business ? 'business days' : 'days'}</label>`).join('')}
   <div class="row"><button type="submit" class="btn pri">Start tracking my deal</button></div><p class="k" style="margin:0;font-size:13px">Use the dates in your signed contract. You can change any of them later in Deadlines.</p></form>`;
}
function saveDealForm(f) {
  const h = S.houses.find(x => x.id === f.dataset.h); if (!h) return;
  const signed = $('df-signed').value || todayISO(), closing = $('df-close').value || '';
  const kept = new Set([...f.querySelectorAll('input[name=dfc]:checked')].map(i => i.value));
  const conts = [{ id: 'earnest', days: 3 }].concat(contsFor(h).filter(x => x.fixed || kept.has(x.id)).map(x => ({ id: x.id, days: num((f.querySelector(`[name="dfd-${x.id}"]`) || {}).value) || x.days || 0, business: x.business })));
  h.deal = { signed, closing, conts, st: {}, asks: [] };
  h.status = 'contract'; if (closing) h.offer.closeDate = closing;
  S.contract = { ...S.contract, houseId: h.id, signed, closing };
  S.contract.items = contractTemplate();
  if (stageIdx(S.stage) < stageIdx('contract')) S.stage = 'contract';
  ['o-plan', 'o-cont', 'o-walk', 'c-dates'].forEach(k => { S.done[k] = 1; });
  save(); rerender();
}
// Where the deal stands, for the stepper and the home page.
function dealProgress(h) {
  const d = h.deal; if (!d) return null;
  const steps = d.conts.filter(c => c.id !== 'title').map((c, i) => ({ ...c, i, st: (d.st[c.id] || {}).s || 'pending', due: dealDue(d, c) })).sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.i - b.i);
  const open = steps.filter(s => !['ok', 'resolved', 'waived'].includes(s.st));
  return { steps, open, walked: steps.some(s => s.st === 'walked'), clear: !open.length };
}
const STEP_LABEL = { pending: 'Waiting', ok: 'Done', issue: 'Needs a decision', resolved: 'Resolved', waived: 'Waived', walked: 'Cancelled', asked: 'Waiting on seller' };
function dealHTML(h) {
  const d = h.deal, p = dealProgress(h), c = houseCost(h), price = priceUsed(h);
  if (p.walked) return `<h2 style="font-size:20px;margin-bottom:8px">Your deal</h2><div class="fd warn"><span><b>You cancelled this contract</b>Make sure your agent or attorney sent the written notice before the deadline, and ask when your earnest money will be returned. This house is now marked Passed.</span></div><div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap"><button type="button" class="btn pri" data-go="houses">See my other houses</button><button type="button" class="btn" data-dundo="${h.id}">I marked this by mistake</button></div>`;
  const head = `<h2 style="font-size:20px;margin-bottom:2px">Your deal</h2><p class="k" style="margin:0 0 12px">Signed ${nice(d.signed)}${d.closing ? ` · closing ${nice(d.closing)} (${rel(daysFrom(d.closing))})` : ''} · ${money(price)}${(h.offer || {}).credit ? ` with ${money(h.offer.credit)} credit` : ''}</p>`;
  const nextOpen = p.open[0];
  const steps = p.steps.map(s => {
    const L = CONT_LIB[s.id], late = s.due && daysFrom(s.due) < 0 && !['ok', 'resolved', 'waived'].includes(s.st), isNext = nextOpen && nextOpen.id === s.id;
    const status = `<span class="dstat ${s.st}${late ? ' late' : ''}">${late ? 'Past deadline' : STEP_LABEL[s.st]}</span>`;
    const done = ['ok', 'resolved', 'waived'].includes(s.st);
    const open = isNext || s.st === 'issue' || s.st === 'asked' || dealPanel[h.id + ':open'] === s.id;
    const body = open ? stepBody(h, s) : done ? stepRecap(h, s) + `<button type="button" class="term" data-dstep="${h.id}:${s.id}:pending" style="margin-top:4px">Change this answer</button>` : `<button type="button" class="term" data-dopen="${h.id}:${s.id}" style="margin-top:4px">Update this step</button>`;
    return `<div class="dstep${isNext ? ' now' : ''} ${s.st}"><div class="row" style="justify-content:space-between;gap:8px;align-items:flex-start"><div><b>${L.name}</b><small>${s.due ? `Deadline ${nice(s.due)} · ${rel(daysFrom(s.due))}` : 'No deadline set'}</small></div>${status}</div>${body}</div>`;
  }).join('');
  const done = p.clear ? `<div class="fd info" style="margin-top:12px"><span><b>Every protection is handled</b>Next: insurance in place, final walkthrough, and closing${d.closing ? ' on ' + nice(d.closing) : ''}. Read your Closing Disclosure the day it arrives.</span></div><button type="button" class="btn pri" data-go="deadlines" style="margin-top:8px">Open my closing checklist</button>` : '';
  return head + `<div class="dsteps">${steps}</div>` + done + `<p class="k" style="margin:10px 0 0">Deadlines come from the days you entered. Your contract and your agent have the final word; if a date is wrong, change it in Deadlines.</p>`;
}
// What to do at this step, with buttons that move the deal forward.
function stepBody(h, s) {
  const L = CONT_LIB[s.id], st = (h.deal.st[s.id] || {}), id = `${h.id}:${s.id}`;
  const btns = (...b) => `<div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap">${b.join('')}</div>`;
  const b = (k, label) => `<button type="button" class="btn sm" data-dstep="${id}:${k}">${label}</button>`;
  const cancelNote = `<p class="k" style="margin:6px 0 0;font-size:13px">To cancel, your agent or attorney must send written notice before ${nice(s.due)}.</p>`;
  const why = `<details class="dwhy"><summary>What is this?</summary><p>${esc(L.what)}</p></details>`;
  if (s.id === 'inspection' || s.id === 'option' || s.id === 'duediligence') {
    if (st.s === 'issue' || st.s === 'asked') return why + inspectionPanel(h, s);
    const fl = houseState(h) === 'FL' ? '<p class="dhint">With Florida\'s AS IS contract the seller doesn\'t have to agree to any repairs; your protection is the right to cancel during the inspection period.</p>' : '';
    return why + fl + (st.booked ? `<p class="dhint">✓ Inspection booked. When the report is in:</p>` + btns(b('ok', 'Results are in: nothing big'), b('issue', 'Results are in: found problems'), b('walk', 'I want to cancel')) + cancelNote
      : `<p class="dhint">${s.id === 'inspection' ? 'Book the inspection right away; inspectors fill up and the clock is running.' : 'Book the inspection now, and if you\'re financing, make sure the appraisal and loan approval can happen inside this window.'}</p>` + btns(b('booked', 'I booked the inspection'), b('ok', 'Results are in: nothing big'), b('issue', 'Results are in: found problems')));
  }
  if (s.id === 'appraisal') {
    if (st.s === 'issue') return why + appraisalPanel(h, s);
    return why + `<p class="dhint">Your lender orders this. Ask them for the appraisal report as soon as it\'s in.</p>` + btns(b('ok', 'Appraised at or above the price'), b('issue', 'It came in low'));
  }
  if (s.id === 'financing') {
    if (st.s === 'issue') return why + `<div class="fd warn" style="margin-top:8px"><span><b>Before the deadline</b>${esc(L.issue)} Don't open new credit or change jobs until closing. If it can't be fixed in time, your agent can send written notice to cancel and protect your earnest money.</span></div>` + btns(b('ok', 'Fixed: loan approved'), b('walk', 'Cancel the contract')) + cancelNote;
    return why + `<p class="dhint">Send your lender anything they ask for the same day. You're done when you have a written loan commitment.</p>` + btns(b('ok', 'I have my loan commitment'), b('issue', 'There\'s a problem with my loan'));
  }
  if (s.id === 'earnest') return why + btns(b('ok', 'Deposit sent'));
  if (s.id === 'attorney') return why + btns(b('ok', 'Review done, contract stands'), b('issue', 'An attorney asked for changes'), b('walk', 'An attorney cancelled it'));
  if (st.s === 'issue') return why + `<p class="dhint">Talk to your agent before ${nice(s.due)}. Until then you can usually ask for changes or cancel and keep your earnest money.</p>` + btns(b('resolved', 'Sorted out'), b('walk', 'Cancel the contract')) + cancelNote;
  return why + btns(b('ok', 'Done, no problems'), b('issue', 'There\'s a problem'), ...(CONT_LIB[s.id].fixed ? [] : [b('waived', 'Not needed')]));
}
// After the inspection: what to ask for, with the effect of each choice, then the seller's answer.
function inspectionPanel(h, s) {
  const reps = h.repairs || [], total = reps.reduce((a, r) => a + (r.cost || 0), 0), big = reps.filter(r => r.level === 'safety' || r.level === 'big');
  const c = houseCost(h), id = h.id, asks = h.deal.asks || [], last = asks[asks.length - 1], room = Math.max(0, c.sellerCreditCap - c.sellerCredit);
  const picked = reps.filter(r => r.decision === 'credit' || r.decision === 'price').reduce((a, r) => a + (r.cost || 0), 0), fixN = reps.filter(r => r.decision === 'repair').length;
  const ask = Math.round((picked || big.reduce((a, r) => a + (r.cost || 0), 0) || total) / 500) * 500;
  let out = `<div class="dpanel">`;
  if (!reps.length) out += `<p class="dhint">Add what the inspector found in the <button type="button" class="term" data-htab="repairs">Repairs</button> tab, or drop the report in Documents and let AI sort it. Then you'll see what a credit, a lower price or repairs would mean in dollars.</p>
   <div class="dopts"><div class="dopt"><b>Accept the house as it is</b><span>Nothing changes; you budget for the repairs yourself.</span><button type="button" class="btn sm" data-dstep="${id}:${s.id}:resolved">Accept as is</button></div>
   <div class="dopt"><b>Cancel the contract</b><span>Before ${nice(s.due)}, your earnest money normally comes back.</span><button type="button" class="btn sm" data-dstep="${id}:${s.id}:walk">I want to cancel</button></div></div>`;
  else out += `<p class="dhint">${reps.length} item${reps.length > 1 ? 's' : ''} on your repair list, about <b>${money(total)}</b>${big.length ? `, ${big.length} safety or big-ticket` : ''}. Options to consider with your agent before ${nice(s.due)}:</p>`;
  if (last && last.status === 'sent') {
    out += `<div class="fd info"><span><b>You asked for ${askText(last)}</b>Sent ${nice(last.date)}. What did the seller say?</span></div>
     <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn sm pri" data-dans="${id}:agreed">They agreed</button><button type="button" class="btn sm" data-dans="${id}:counter">They offered something else</button><button type="button" class="btn sm" data-dans="${id}:refused">They said no</button></div>
     ${dealPanel[id] === 'counter' ? `<form class="row" id="dcounter-form" data-h="${id}" style="gap:6px;margin-top:8px;align-items:flex-end">${fieldN('id', 'dc-amt', last.amount, 'Their offer', '$')}<button type="submit" class="btn sm pri">Save</button></form>` : ''}`;
    return out + '</div>';
  }
  if (last && last.status === 'refused') out += `<div class="fd warn"><span><b>The seller said no</b>You can accept the house as it is, try a smaller request, or cancel before ${nice(s.due)}.</span></div>`;
  if (last && last.status === 'counter') out += `<div class="fd info"><span><b>The seller offered ${money(last.counter)}${last.kind === 'repairs' ? ' in repairs' : last.kind === 'price' ? ' off the price' : ' as a credit'}</b>Accept it, or ask again.</span></div><div class="row" style="gap:6px;margin-top:8px"><button type="button" class="btn sm pri" data-dans="${id}:takecounter">Accept their offer</button></div>`;
  if (reps.length) {
    const credit = Math.min(ask, room), withCredit = houseCostAt(h, { credit: c.sellerCredit + credit }), lower = houseCostAt(h, { price: priceUsed(h) - ask, credit: (h.offer || {}).credit || 0 });
    const opt = (kind, title, eff, note) => `<div class="dopt"><b>${title}</b><span>${eff}</span>${note ? `<small>${note}</small>` : ''}${kind ? `<button type="button" class="btn sm" data-dask="${id}:${kind}:${kind === 'credit' ? credit : ask}">I asked for this</button>` : ''}</div>`;
    out += `<div class="dopts">
     ${credit >= 500 ? opt('credit', `A ${money(credit)} credit at closing`, `Cash to close drops to about ${money(withCredit.cashToClose)}. Your payment stays the same.`, credit < ask ? `Your loan only lets the seller pay ${money(room)} more toward your costs.` : 'You choose your own contractors after closing.') : ''}
     ${opt('price', `${money(ask)} off the price`, `Payment drops to about ${money(lower.monthly.total)}/month; cash to close about ${money(lower.cashToClose)}.`, 'Lowers your property tax basis in many places too.')}
     ${opt('repairs', `Seller fixes ${fixN || big.length || reps.length} item${(fixN || big.length || reps.length) > 1 ? 's' : ''} before closing`, 'No change to your numbers.', 'Ask for licensed contractors and receipts; check the work at the final walkthrough.')}
     <div class="dopt"><b>Accept the house as it is</b><span>Nothing changes; you budget for the repairs yourself.</span><button type="button" class="btn sm" data-dstep="${id}:${s.id}:resolved">Accept as is</button></div>
     <div class="dopt"><b>Cancel the contract</b><span>Before ${nice(s.due)}, your earnest money normally comes back. Your agent or attorney must send written notice before the deadline.</span><button type="button" class="btn sm" data-dstep="${id}:${s.id}:walk">I want to cancel</button></div></div>`;
  }
  out += `<form class="dopt" id="dask-form" data-h="${id}" style="margin-top:8px"><b>${reps.length ? 'Ask for a different amount' : 'Record what you asked for'}</b><div class="row" style="gap:6px;align-items:flex-end;flex-wrap:wrap">${fieldN('id', 'da-amt', '', 'Amount', '$')}<label class="f"><span>As</span><select id="da-kind"><option value="credit">A credit</option><option value="price">Off the price</option></select></label><button type="submit" class="btn sm">I asked for this</button></div></form>`;
  return out + '</div>';
}
const askText = a => a.kind === 'credit' ? `a ${money(a.amount)} credit` : a.kind === 'price' ? `${money(a.amount)} off the price` : 'repairs before closing';
function appraisalPanel(h, s) {
  const st = h.deal.st.appraisal || {}, P = priceUsed(h), V = st.value || 0, id = h.id, c = houseCost(h), dp = c.downRate;
  if (!V || V >= P || st.newval) return `<div class="dpanel"><form class="row" id="dval-form" data-h="${id}" style="gap:6px;align-items:flex-end">${fieldN('id', 'dv-val', V || '', 'Appraised value', '$')}<button type="submit" class="btn sm pri">See my options</button></form></div>`;
  const gap = P - V, mid = Math.round((P + V) / 2 / 500) * 500, extra = Math.round(gap * (1 - dp)), left = usableCash() - c.cashToClose - extra;
  const at = p => houseCostAt(h, { price: p });
  const opt = (k, title, eff, note) => `<div class="dopt"><b>${title}</b><span>${eff}</span>${note ? `<small>${note}</small>` : ''}<button type="button" class="btn sm" data-dappr="${id}:${k}">${k === 'walk' ? 'I want to cancel' : 'This is what we agreed'}</button></div>`;
  return `<div class="dpanel"><form class="row" id="dval-form" data-h="${id}" style="gap:6px;align-items:flex-end;margin-bottom:8px">${fieldN('id', 'dv-val', V, 'Appraised value', '$')}<button type="submit" class="btn sm">Update</button></form><p class="dhint">Appraised at <b>${money(V)}</b>, ${money(gap)} under your price. Your lender lends based on the lower number. Options to consider with your agent:</p><div class="dopts">
   ${opt('lower', `Seller lowers the price to ${money(V)}`, `About ${money(at(V).monthly.total)}/month, ${money(at(V).cashToClose)} to close.`, 'Many sellers agree, because the next buyer\'s appraisal would likely say the same.')}
   ${opt('split', `Meet in the middle at ${money(mid)}`, `You'd bring about ${money(Math.round((mid - V) * (1 - dp)))} more cash than at ${money(V)}.`, '')}
   ${opt('cover', 'You cover the gap in cash', `About ${money(extra)} more at closing. ${left >= 0 ? `You'd have about ${money(left)} left after.` : `That's ${money(-left)} more than you have.`}`, (h.offer || {}).gap ? `You offered to cover up to ${money(h.offer.gap)}.` : '')}
   <div class="dopt"><b>Challenge the appraisal</b><span>Your lender can request a reconsideration of value if your agent finds better comparable sales or errors.</span><small>It works sometimes, and it takes time; watch your deadline.</small>${st.recon ? `<small><b>Reconsideration requested.</b> When it's back, enter the new value above.</small>` : `<button type="button" class="btn sm" data-dappr="${id}:recon">We asked for a reconsideration</button>`}</div>
   ${opt('walk', 'Cancel the contract', `With your appraisal protection, before ${nice(s.due)}, your earnest money normally comes back.`, '')}</div></div>`;
}
function dealClick(d) {
  if (d.dstep) { const [hid, sid, k] = d.dstep.split(':'), h = S.houses.find(x => x.id === hid); if (!h || !h.deal) return true;
    if (k === 'walk' && !confirm('Mark this contract as cancelled? Do this only after your agent has sent the written notice.')) return true;
    if (k === 'booked') { h.deal.st[sid] = { ...(h.deal.st[sid] || {}), booked: todayISO() }; save(); rerender(); return true; }
    h.deal.st[sid] = { ...(h.deal.st[sid] || {}), s: k === 'walk' ? 'walked' : k, date: todayISO() };
    if (k === 'pending' && h.status === 'passed') h.status = 'contract';
    if (k === 'walk') h.status = 'passed';
    const item = (S.contract.items || []).find(it => it.cont === sid); if (item) item.done = ['ok', 'resolved', 'waived'].includes(k);
    save(); rerender(); return true; }
  if (d.dopen) { const [hid, sid] = d.dopen.split(':'); dealPanel[hid + ':open'] = sid; rerender(); return true; }
  if (d.dundo) { const h = S.houses.find(x => x.id === d.dundo); if (h && h.deal) { Object.keys(h.deal.st).forEach(k => { if (h.deal.st[k].s === 'walked') h.deal.st[k].s = 'issue'; }); h.status = 'contract'; save(); rerender(); } return true; }
  if (d.dask) { const [hid, kind, amt] = d.dask.split(':'), h = S.houses.find(x => x.id === hid); if (!h) return true;
    h.deal.asks.push({ kind, amount: +amt, status: 'sent', date: todayISO() }); const sid = h.deal.conts.find(c => ['inspection', 'option', 'duediligence'].includes(c.id)).id; h.deal.st[sid] = { ...(h.deal.st[sid] || {}), s: 'asked' }; save(); rerender(); return true; }
  if (d.dans) { const [hid, a] = d.dans.split(':'), h = S.houses.find(x => x.id === hid); if (!h) return true;
    const last = h.deal.asks[h.deal.asks.length - 1], sid = h.deal.conts.find(c => ['inspection', 'option', 'duediligence'].includes(c.id)).id;
    if (a === 'counter') { dealPanel[hid] = 'counter'; rerender(); return true; }
    if (a === 'agreed' || a === 'takecounter') { const amt = a === 'takecounter' ? last.counter : last.amount; last.status = 'agreed'; applyAsk(h, last.kind, amt); h.deal.st[sid] = { s: 'resolved', date: todayISO() }; }
    if (a === 'refused') { last.status = 'refused'; h.deal.st[sid] = { s: 'issue' }; }
    save(); rerender(); return true; }
  if (d.dappr) { const [hid, k] = d.dappr.split(':'), h = S.houses.find(x => x.id === hid); if (!h) return true;
    const st = h.deal.st.appraisal, P = priceUsed(h), V = st.value;
    if (k === 'recon') { st.recon = true; save(); rerender(); return true; }
    if (k === 'walk') { if (!confirm('Mark this contract as cancelled? Do this only after your agent has sent the written notice.')) return true; st.s = 'walked'; h.status = 'passed'; }
    else { if (k === 'lower') h.offer.price = V; if (k === 'split') h.offer.price = Math.round((P + V) / 2 / 500) * 500; st.s = 'resolved'; st.outcome = k; }
    save(); rerender(); return true; }
  return false;
}
function applyAsk(h, kind, amt) { if (kind === 'credit') h.offer.credit = (Number(h.offer.credit) || 0) + amt; if (kind === 'price') h.offer.price = priceUsed(h) - amt; }
function dealSubmit(f) {
  if (f.id === 'deal-form') { saveDealForm(f); return true; }
  if (f.id === 'dcounter-form') { const hid = f.dataset.h, h = S.houses.find(x => x.id === hid), last = h.deal.asks[h.deal.asks.length - 1]; last.status = 'counter'; last.counter = num($('dc-amt').value) || 0; dealPanel[hid] = ''; const sid = h.deal.conts.find(c => ['inspection', 'option', 'duediligence'].includes(c.id)).id; h.deal.st[sid] = { s: 'issue' }; save(); rerender(); return true; }
  if (f.id === 'dask-form') { const hid = f.dataset.h, h = S.houses.find(x => x.id === hid), amt = num($('da-amt').value); if (!h || !amt) return true; h.deal.asks.push({ kind: $('da-kind').value, amount: amt, status: 'sent', date: todayISO() }); const sid = h.deal.conts.find(c => ['inspection', 'option', 'duediligence'].includes(c.id)).id; h.deal.st[sid] = { ...(h.deal.st[sid] || {}), s: 'asked' }; save(); rerender(); return true; }
  if (f.id === 'dval-form') { const h = S.houses.find(x => x.id === f.dataset.h), v = num($('dv-val').value); if (h && v) { h.deal.st.appraisal = { ...(h.deal.st.appraisal || {}), s: v >= priceUsed(h) ? 'ok' : 'issue', value: v, date: todayISO(), newval: false }; save(); rerender(); } return true; }
  return false;
}
// The deadlines list built from the signed contract's protections.
function dealDeadlines(h) {
  const d = h.deal; if (!d) return null;
  return d.conts.filter(c => c.id !== 'title').map(c => ({ id: 'c-' + c.id, cont: c.id, label: `${CONT_LIB[c.id].name} ends`, date: dealDue(d, c), done: ['ok', 'resolved', 'waived'].includes((d.st[c.id] || {}).s), kind: 'deal' }));
}
// Where the whole offer stands, for the stepper at the top of the Offer tab.
function offerStage(h) {
  const rs = h.rounds || [], last = rs[rs.length - 1];
  if (h.deal) { const p = dealProgress(h); return p.walked ? 'ended' : p.clear ? 'clear' : 'contract'; }
  if (last && last.status === 'accepted') return 'accepted';
  if (last && last.who === 'seller') return 'answer';
  if (rs.length) return 'sent';
  return 'plan';
}
function offerStepperHTML(h) {
  const stg = offerStage(h), p = h.deal ? dealProgress(h) : null;
  const steps = [['plan', 'Plan'], ['sent', 'Offer sent'], ['answer', 'Seller\'s answer'], ['contract', 'Under contract'], ['clear', 'Clear to close']];
  const at = { plan: 0, sent: 1, answer: 2, accepted: 3, contract: 3, clear: 5, ended: 3 }[stg];
  const sub = p && !p.clear ? `${p.steps.length - p.open.length} of ${p.steps.length} protections handled` : '';
  return `<ol class="ostep" aria-label="Where this offer stands">${steps.map(([k, l], i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}"><span>${i < at ? '✓' : i + 1}</span>${l}${i === at && sub ? `<small>${sub}</small>` : ''}</li>`).join('')}</ol>`;
}

// Under contract: the signed terms at a glance, instead of the blank offer form.
function contractSummaryHTML(h) {
  const o = h.offer || {}, c = houseCost(h), d = h.deal;
  const kv = (k, v) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;
  return `<div class="card" style="margin-bottom:18px"><h2 style="font-size:20px;margin-bottom:8px">Your contract</h2>
   ${kv('Price', money(priceUsed(h)))}${o.credit ? kv('Seller credit', money(o.credit) + (c.sellerCredit < o.credit - 1 ? ` (${money(c.sellerCredit)} can count)` : '')) : ''}${o.earnest ? kv('Earnest money', money(o.earnest)) : ''}${kv('Monthly payment', money(c.monthly.total))}${kv('Cash to close', money(c.cashToClose))}${d.closing ? kv('Closing', nice(d.closing)) : ''}
   <div class="k" style="margin:10px 0 4px">Protections in the contract</div><p style="margin:0;font-size:14.5px">${d.conts.map(x => `${CONT_LIB[x.id].name}${x.days ? ` (${x.days} ${x.business ? 'business ' : ''}days)` : ''}`).join(' · ')}</p></div>`;
}

// One line under a finished step saying what happened.
function stepRecap(h, s) {
  const st = h.deal.st[s.id] || {}, asks = h.deal.asks || [];
  let t = '';
  if (['inspection', 'option', 'duediligence'].includes(s.id) && asks.length) { const a = asks[asks.length - 1]; t = `You asked for ${askText(a)}${a.counter ? `; the seller offered ${money(a.counter)}` : ''}${a.status === 'agreed' ? '; agreed' : a.status === 'refused' ? '; they said no' : ''}.`; }
  else if (s.id === 'appraisal' && st.value) t = `Appraised at ${money(st.value)}${st.outcome === 'lower' ? '; the price came down to match' : st.outcome === 'split' ? '; you met in the middle' : st.outcome === 'cover' ? '; you\'re covering the gap in cash' : ''}.`;
  else if (st.s === 'resolved' && s.id === 'inspection') t = 'Accepted as is.';
  return t ? `<p class="k" style="margin:6px 0 0;font-size:13.5px">${esc(t)}</p>` : '';
}
