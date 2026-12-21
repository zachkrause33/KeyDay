// ---------------- Offer: plan, negotiation log, credit or lower price ----------------
let roundForm = false, cvpAmount = null, countering = false;
const sp = h => ((h.offer || {}).sellerPays || {});
function offerTabHTML(h, roundsAbove) {
  h.offer = h.offer || {}; if (!h.offer.cont) h.offer.cont = { inspection: true, appraisal: true, financing: true, lead: true, hoa: true };
  const o = h.offer || {}, cont = o.cont || {}, c = houseCost(h), con = concessions(h), s = sp(h);
  const more = [o.closeDate, o.gap, o.escMax, o.rentback, o.warranty, o.included, s.transfer, s.ownerTitle, s.hoa, s.other].some(Boolean);
  setTimeout(() => { drawOfferWarn(h); drawFindings($('h-flags'), c.findings, 'h'); }, 0);
  const rs = h.rounds || [], lastR = rs[rs.length - 1];
  const right = h.deal ? dealHTML(h) + (rs.length ? `<details style="margin-top:14px"><summary class="sum">How you got here (${rs.length} step${rs.length > 1 ? 's' : ''})</summary>${roundsHTML(h, true)}</details>` : '')
    : lastR && lastR.status === 'accepted' ? startDealForm(h) + `<details style="margin-top:14px"><summary class="sum">How you got here</summary>${roundsHTML(h, true)}</details>` : roundsAbove ? cvpHTML(h) : roundsHTML(h);
  const termsCard = h.deal ? contractSummaryHTML(h) : '';
  return `<div class="g2">
  <section class="col">${termsCard}<div class="card">${h.deal ? '<details><summary class="sum">Change the contract terms</summary><p class="k" style="margin:8px 0 12px">Only after you and the seller sign a change. Every number on this house updates.</p>' : '<h2 style="font-size:20px;margin-bottom:2px">Your offer</h2><p class="k" style="margin:0 0 12px">Fill this in before you talk to your agent. Your agent writes the actual offer.</p>'}<div class="grid2 tight">
    ${of(h, 'price', 'Offer price', '$')}${of(h, 'walkAway', 'Walk-away price', '$', 'The most you\'ll pay. Only you see this.')}${of(h, 'earnest', T('earnest', 'Earnest money'), '$')}${of(h, 'credit', T('credit', 'Seller credit') + ' to ask for', '$', 'Checked against your loan\'s limit')}</div>
    ${contFormHTML(h)}
    <details style="margin-top:10px"${more ? ' open' : ''}><summary class="sum">More terms you can negotiate</summary>
     <div class="k" style="margin:10px 0 4px">Costs the seller pays for you</div>
     <label class="f chk"><input type="checkbox" class="cb" data-osp="transfer"${s.transfer ? ' checked' : ''}>Your share of the ${T('transfer', 'transfer tax')} (${money(priceUsed(h) * (h.transfer != null ? h.transfer : 1) / 100)})</label>
     <label class="f chk"><input type="checkbox" class="cb" data-osp="ownerTitle"${s.ownerTitle ? ' checked' : ''}>Your ${T('title', 'owner\'s title insurance')} (${money(priceUsed(h) * PLAN.ownerTitle)})</label>
     <label class="f chk"><input type="checkbox" class="cb" data-osp="agent"${s.agent !== false ? ' checked' : ''}>Your agent's pay${S.nums.agentPct ? ` (${S.nums.agentPct}%, ${money(priceUsed(h) * S.nums.agentPct / 100)})` : ''}<small style="display:block;color:var(--mute);font-weight:400">${S.nums.agentPct ? 'Most sellers still cover it. Untick if this seller won\'t, and it\'s added to your cash to close.' : 'Add your agent\'s rate under Money (from your buyer agreement) to see what it would cost you if the seller won\'t cover it.'}</small></label>
     <div class="grid2 tight">${fieldN('data-ospn', 'hoa', s.hoa, 'HOA dues after closing', '$', 'Up to 12 months can count')}${fieldN('data-ospn', 'other', s.other, 'Other closing costs', '$')}</div>
     <div class="k" style="margin:14px 0 4px">Other terms</div>
     <div class="grid2 tight">${fieldT('data-ot', 'closeDate', o.closeDate, 'Closing date you want', 'date')}${fieldN('data-o', 'rentback', o.rentback, 'Days the seller can stay after closing (rent-back)', 'n')}${fieldN('data-o', 'gap', o.gap, T('appraisalgap', 'Appraisal gap') + ' you\'d cover', '$', 'Cash you promise if the appraisal is low')}${fieldN('data-o', 'escMax', o.escMax, 'Escalation: highest price you\'d go to', '$', 'Beats other offers up to this price')}${fieldN('data-o', 'escStep', o.escStep, 'Escalation: beat other offers by', '$')}</div>
     <label class="f chk"><input type="checkbox" class="cb" data-oc="warranty"${cont.warranty ? ' checked' : ''}>Seller pays for a home warranty</label>
     <label class="f" style="margin-top:6px">Items included (appliances, furniture, fixtures)<span class="in"><input type="text" data-ot="included" value="${esc(o.included || '')}" placeholder="Washer, dryer, patio furniture"></span><small>Furniture and other non-house items can count against your loan as a price concession; ask your lender.</small></label>
    </details>
    <div id="o-sum" class="osum">${offerSum(h, c)}</div><div id="o-warn"></div><div id="h-flags"></div>
    <p style="margin:10px 0 0"><button type="button" class="term" data-topic="offer">How offers and counteroffers work</button></p>${h.deal ? '</details>' : ''}</div>
    ${h.deal || roundsAbove ? '' : cvpHTML(h)}</section>
  ${roundsAbove ? `<section>${right}</section>` : `<section class="card" id="rounds">${right}</section>`}</div>`;
}
const offerSum = (h, c) => {
  const con = concessions(h);
  return (h.offer && h.offer.price ? `At your offer of <b>${money(h.offer.price)}</b>: ` : 'At the list price: ') + `about <b>${money(c.monthly.total)}/month</b> and <b>${money(c.cashToClose)}</b> to close.`
    + (con.total ? `<br>Seller pays ${money(con.total)} toward your costs${con.parts.length > 1 ? ' (' + con.parts.map(p => p[0].toLowerCase() + ' ' + money(p[1])).join(', ') + ')' : ''}${c.sellerCredit < con.total - 1 ? `, but only <b>${money(c.sellerCredit)}</b> can count` : ''}.` : '');
};
function drawOfferWarn(h) {
  const w = $('o-warn'); if (!w) return;
  const o = h.offer || {}, cont = o.cont || {}, msgs = [], c = houseCost(h), con = concessions(h);
  if (o.price && o.walkAway && o.price > o.walkAway) msgs.push(['warn', 'Your offer is above your walk-away price', 'Lower the offer or rethink the walk-away number.']);
  if (o.escMax && o.walkAway && o.escMax > o.walkAway) msgs.push(['warn', 'Your escalation cap is above your walk-away price', 'Keep the cap at or below the most you\'ll pay.']);
  if (o.price && !cont.inspection) msgs.push(['warn', 'No inspection contingency', 'If the inspection finds problems, you can\'t back out and keep your earnest money.']);
  if (o.price && !cont.appraisal) msgs.push(['warn', 'No appraisal contingency', 'If the appraisal comes in low, you\'d cover the gap in cash or risk your earnest money.']);
  if (o.gap && usableCash() - c.cashToClose < o.gap) msgs.push(['stop', 'You may not have the cash for your appraisal gap promise', `After closing you'd have about ${money(usableCash() - c.cashToClose)} left, less than the ${money(o.gap)} you'd promise.`]);
  if (o.price && S.profile.selling && !cont.sale) msgs.push(['info', 'No home-sale contingency', 'Make sure you can close even if your current home hasn\'t sold.']);
  if (con.total > c.sellerCredit + 1) msgs.push(['warn', 'Not all of the seller\'s help can count', `Your loan allows about ${money(c.sellerCredit)} here. On a conventional loan, help above the limit is subtracted from the price for the loan, so ask for a lower price instead of the extra.`]);
  w.innerHTML = msgs.map(([l, t, d]) => `<div class="fd ${l}"><span><b>${t}</b>${d}</span></div>`).join('');
}

// Credit or a lower price? Same seller cost, different effect on you.
function cvpHTML(h) {
  const repairs = (h.repairs || []).filter(r => r.decision === 'credit' || r.decision === 'price').reduce((s, r) => s + (r.cost || 0), 0);
  const a = cvpAmount || repairs || 10000;
  const P = priceUsed(h), C0 = Number((h.offer || {}).credit) || 0;
  // Keep the same down payment percentage in every row, so the difference shows up where it really lands.
  const base = houseCost(h), dp = Math.round(base.downRate * 1000) / 10;
  const rows = [['Lower the price by ' + money(a), houseCostAt(h, { price: P - a, downPct: dp })], ['A seller credit of ' + money(a), houseCostAt(h, { credit: C0 + a, downPct: dp })], ['Half and half', houseCostAt(h, { price: P - a / 2, credit: C0 + a / 2, downPct: dp })]];
  const credit = rows[1][1], cut = rows[0][1], counted = credit.sellerCredit - base.sellerCredit;
  const capped = counted < a - 1;
  const monthSave = base.monthly.total - cut.monthly.total, cashSave = base.cashToClose - credit.cashToClose;
  return `<div class="card" id="cvp"><h2 style="font-size:20px;margin-bottom:2px">A credit or a lower price?</h2><p class="k" style="margin:0 0 10px">The same amount from the seller lands differently for you.</p>
  <div style="max-width:220px">${fieldN('data-cvp', 'a', a, 'Amount to ask for', '$', repairs ? 'From your repair list' : '')}</div>
  <div class="tblwrap" style="margin-top:10px"><table class="tbl sm"><thead><tr><th>If the seller gives</th><th>Monthly</th><th>Cash to close</th></tr></thead><tbody>
  <tr class="cur"><td>Nothing more (today's plan)</td><td>${money(base.monthly.total)}</td><td>${money(base.cashToClose)}</td></tr>
  ${rows.map(([l, c]) => `<tr><td>${l}</td><td>${money(c.monthly.total)}</td><td>${money(c.cashToClose)}</td></tr>`).join('')}</tbody></table></div>
  <p style="margin:10px 0 0;font-size:15px">${counted <= 1 ? `<b>A bigger credit wouldn't help here:</b> the seller's help is already at your loan's limit or your closing costs. Ask for a lower price instead, which saves about <b>${money(monthSave)}/month</b>.` : `A credit saves you about <b>${money(cashSave)}</b> in cash at closing. A lower price saves about <b>${money(monthSave)}/month</b> and often lowers your property tax.${capped ? ' Only ' + money(counted) + ' of the credit would count because of your loan\'s limit or your closing costs.' : ''}`}</p>
  <p class="k" style="margin:6px 0 0">Every row keeps your down payment at ${dp}%.</p></div>`;
}

// Back and forth: every offer and counteroffer, in order.
function roundsHTML(h, historyOnly) {
  const rs = h.rounds || [], last = rs[rs.length - 1], o = h.offer || {};
  const line = r => { const c = houseCostAt(h, { price: r.price, credit: r.credit || 0 }); return `<div class="round ${r.who}"><div class="k">${r.who === 'you' && r.status === 'accepted' ? 'You accepted their terms' : r.who === 'you' ? 'You offered' : r.status === 'accepted' ? 'Seller accepted' : r.status === 'rejected' ? 'Seller said no' : 'Seller countered'} · ${nice(r.date)}</div>${r.status === 'rejected' ? '' : `<b>${money(r.price)}${r.credit ? ' with ' + money(r.credit) + ' credit' : ''}</b><small>About ${money(c.monthly.total)}/month · ${money(c.cashToClose)} to close</small>`}${r.notes ? `<small>${esc(r.notes)}</small>` : ''}</div>`; };
  let actions = '';
  if (historyOnly) return `<div class="rounds">${rs.map(line).join('')}</div>`;
  if (!rs.length) actions = `<p class="k" style="margin:4px 0 12px">Once your agent sends your offer, record it here. Then log each counteroffer so you can see where things stand.</p><button type="button" class="btn pri" data-round="sent"${o.price ? '' : ' disabled'}>I sent this offer</button>${o.price ? '' : '<p class="k" style="margin:8px 0 0">Enter an offer price first.</p>'}`;
  else if (last.status === 'accepted') actions = `<div class="fd info"><span><b>Accepted at ${money(last.price)}</b>Next, put your contract dates in Deadlines. Your inspection window is usually short.</span></div><button type="button" class="btn pri" data-go="deadlines" style="margin-top:8px">Set up my deadlines</button>`;
  else if (last.who === 'you' && !roundForm) actions = `<p class="k" style="margin:4px 0 10px">Sent ${nice(last.date)}. Sellers often answer within a day or two. When your agent tells you, record it here:</p><div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn" data-round="acc">They accepted (signed)</button><button type="button" class="btn" data-round="form">They countered</button><button type="button" class="btn" data-round="no">They said no</button></div>`;
  else if (last.who === 'seller' && last.status === 'counter' && countering && !roundForm) actions = `<div class="fd info"><span><b>Countering</b>Change your numbers in Your offer, then record it here once your agent sends it.</span></div><div class="row" style="margin-top:8px"><button type="button" class="btn pri" data-round="sent">I sent my counteroffer</button><button type="button" class="btn" data-round="uncounter">Cancel</button></div>`;
  else if (last.who === 'seller' && last.status === 'counter' && !roundForm) {
    const over = o.walkAway && last.price > o.walkAway;
    actions = `${over ? `<div class="fd warn"><span><b>Their counter is above your walk-away price</b>It's ${money(last.price - o.walkAway)} over the most you said you'd pay.</span></div>` : ''}<div class="row" style="margin-top:8px"><button type="button" class="btn" data-round="accept">We accepted their counter (signed)</button><button type="button" class="btn" data-round="counter">We're countering back</button><button type="button" class="btn" data-round="form">They changed their counter</button></div><p class="k" style="margin:8px 0 0">${BRAND} doesn't send anything to the seller; your agent does. Countering back copies their numbers into your offer so you can adjust them.</p>`;
  } else if (last.status === 'rejected' && !roundForm) actions = `<p class="k">You can change your offer and send a new one.</p><button type="button" class="btn" data-round="sent"${o.price ? '' : ' disabled'}>I sent a new offer</button>`;
  if (roundForm) actions = `<form id="round-form" class="stack" style="gap:10px"><label class="f">What did the seller do?<select id="rf-status"><option value="counter">Countered</option><option value="accepted">Accepted my offer</option><option value="rejected">Said no</option></select></label><div class="grid2 tight">${fieldN('id', 'rf-price', last ? last.price : o.price, 'Their price', '$')}${fieldN('id', 'rf-credit', last ? last.credit : o.credit, 'Their seller credit', '$')}</div><label class="f">Anything else that changed<span class="in"><input type="text" id="rf-notes" placeholder="Closing date moved to Feb 20; no home warranty"></span></label><div class="row"><button type="submit" class="btn pri">Save</button><button type="button" class="btn" data-round="cancel">Cancel</button></div></form>`;
  const title = last && last.who === 'seller' && last.status === 'counter' ? 'The seller countered. What did you decide with your agent?' : last && last.who === 'you' && last.status === 'sent' ? 'Waiting on the seller' : 'Back and forth';
  const undo = rs.length && !roundForm ? `<p style="margin:10px 0 0"><button type="button" class="term" data-round="undo">Undo the last entry</button></p>` : '';
  return `<h2 style="font-size:20px;margin-bottom:8px">${title}</h2>${rs.length ? `<div class="rounds">${rs.map(line).join('')}</div>` : ''}${actions}${undo}`;
}
function roundAction(a) {
  const h = S.houses.find(x => x.id === houseId); if (!h) return;
  h.rounds = h.rounds || []; h.offer = h.offer || {};
  const last = h.rounds[h.rounds.length - 1];
  if (a === 'uncounter') countering = false;
  if (a === 'sent') { countering = false; h.rounds.push({ who: 'you', status: 'sent', date: todayISO(), price: h.offer.price, credit: Number(h.offer.credit) || 0 }); if (['considering', 'toured', 'favorite'].includes(h.status)) h.status = 'offer'; roundForm = false; }
  if (a === 'form') roundForm = true;
  if ((a === 'acc' || a === 'accept') && !confirm(`Only record this after you and the seller have both signed. ${BRAND} doesn't send anything to the seller.`)) return;
  if (a === 'undo' && h.rounds.length) { const r = h.rounds.pop(); if (r.status === 'accepted' || (last && last.accepted)) { (h.rounds[h.rounds.length - 1] || {}).accepted = false; h.status = 'offer'; delete h.deal; } if (!h.rounds.length && h.status === 'offer') h.status = 'favorite'; countering = false; roundForm = false; save(); rerender(); return; }
  if (a === 'acc' && last) { h.rounds.push({ who: 'seller', status: 'accepted', date: todayISO(), price: last.price, credit: last.credit || 0 }); h.offer.price = last.price; h.offer.credit = last.credit || 0; h.status = 'contract'; S.contract.houseId = h.id; roundForm = false; }
  if (a === 'no' && last) { h.rounds.push({ who: 'seller', status: 'rejected', date: todayISO(), price: last.price, credit: last.credit || 0 }); roundForm = false; }
  if (a === 'cancel') roundForm = false;
  if (a === 'counter' && last) { h.offer.price = last.price; h.offer.credit = last.credit || 0; roundForm = false; countering = true; save(); rerender(); setTimeout(() => { const f = document.querySelector('[data-o="price"]'); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); } }, 50); return; }
  if (a === 'accept' && last) { h.rounds.push({ who: 'you', status: 'accepted', date: todayISO(), price: last.price, credit: last.credit || 0 }); last.accepted = true; h.offer.price = last.price; h.offer.credit = last.credit || 0; h.status = 'contract'; S.contract.houseId = h.id; roundForm = false; }
  save(); rerender();
}
function saveRound() {
  const h = S.houses.find(x => x.id === houseId); if (!h) return;
  const status = $('rf-status').value, last = (h.rounds || [])[h.rounds.length - 1] || {};
  const r = { who: 'seller', status, date: todayISO(), price: num($('rf-price').value) || last.price, credit: num($('rf-credit').value) || 0, notes: $('rf-notes').value.trim().slice(0, 200) };
  h.rounds.push(r);
  if (status === 'accepted') { h.offer.price = r.price; h.offer.credit = r.credit; h.status = 'contract'; S.contract.houseId = h.id; }
  roundForm = false; save(); rerender();
}
