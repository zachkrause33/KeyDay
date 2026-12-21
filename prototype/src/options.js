// ---------------- Options to consider: offers, and ways to make a house work ----------------
// Keystimate never recommends an offer. It lays out options from the buyer's own numbers and what they know about
// the house, with the trade-offs, so they can take them to their agent. The agent knows recent sales; we know the math.
function comfortPay() {
  const lo = comfortable(); if (!lo) return null;
  const caps = [lo.lenderPayment, lo.budgetPayment].filter(x => x > 0);
  return caps.length ? Math.min(...caps) : null;
}
const round1k = x => Math.round(x / 1000) * 1000;
const round500 = x => Math.round(x / 500) * 500;
// Down payment percentage the buyer's plan gives at the asking price; options keep it fixed so they compare fairly.
function planDownPct(h) { const b = houseCostAt(h, { price: h.price || priceUsed(h), credit: 0 }); return Math.round(b.downRate * 1000) / 10; }
// Highest price (to the $1,000) where the all-in payment fits a target, at a fixed down payment percentage.
function priceForPayment(h, target, dp) {
  let lo = 0, hi = (h.price || priceUsed(h)) * 1.5;
  const at = p => houseCostAt(h, { price: p, credit: 0, downPct: dp }).monthly.total;
  if (at(hi) <= target) return round1k(hi);
  for (let i = 0; i < 32 && hi - lo > 200; i++) { const mid = (lo + hi) / 2; if (at(mid) <= target) lo = mid; else hi = mid; }
  return Math.floor(lo / 1000) * 1000;
}
// What the buyer (or the lookup) knows about the market for this house. Shapes which options show, never a number we push.
function mktOf(h) {
  const m = h.mkt || {}, dom = m.dom != null ? m.dom : h.dom != null ? h.dom : null;
  const total = m.relisted && m.totalDays > (dom || 0) ? m.totalDays : dom, area = areaDays(h);
  return { dom, total, cut: m.cut || 0, comp: m.comp || '', relisted: !!m.relisted, area, slowVsArea: area && total != null && total >= area * 1.5 };
}
function offerOptions(h) {
  const L = h.price || 0; if (!L) return { opts: [], dp: 0 };
  const dp = planDownPct(h), m = mktOf(h), o = h.offer || {};
  const hot = m.comp === 'hot' || (m.total != null && m.total <= 7 && m.comp !== 'slow' && !m.cut && !m.relisted);
  const slow = m.comp === 'slow' || (m.total != null && m.total >= 45) || m.cut > 0 || m.relisted || m.slowVsArea;
  const base = houseCostAt(h, { price: L, credit: 0, downPct: dp }), cpay = comfortPay();
  const mk = x => ({ ...x, c: houseCostAt(h, { price: x.metricPrice || x.price, credit: x.credit || 0, downPct: dp }) });
  const opts = [], rs = h.rounds || [], last = rs[rs.length - 1], mine = [...rs].reverse().find(r => r.who === 'you');
  const keep = { ...((h.offer || {}).cont || { inspection: true, appraisal: true, financing: true }) };
  if (last && last.who === 'seller' && last.status === 'counter' && mine) {
    const ac = mk({ id: 'counter', title: `Accept their counter: ${money(last.price)}${last.credit ? ' with ' + money(last.credit) + ' credit' : ''}`, price: last.price, credit: last.credit || 0, cont: keep,
      when: 'The counter fits your numbers and the house is the one you want. Ending the back-and-forth now removes the chance another offer comes in first.',
      trade: `Compared with your last offer, about ${money(0)} more a month and ${money(0)} more cash to close.${o.walkAway ? ` It's ${last.price <= o.walkAway ? money(o.walkAway - last.price) + ' under' : money(last.price - o.walkAway) + ' over'} your walk-away price.` : ''}` });
    const was = houseCostAt(h, { price: mine.price, credit: mine.credit || 0, downPct: dp });
    ac.trade = ac.trade.replace(money(0), money(Math.max(0, ac.c.monthly.total - was.monthly.total))).replace(money(0), money(Math.max(0, ac.c.cashToClose - was.cashToClose)));
    opts.push(ac);
    const midP = round500((last.price + mine.price) / 2), midC = round500(((last.credit || 0) + (mine.credit || 0)) / 2);
    if (midP !== last.price || midC !== (last.credit || 0)) opts.push(mk({ id: 'middle', title: `Meet in the middle: ${money(midP)}${midC ? ' with ' + money(midC) + ' credit' : ''}`, price: midP, credit: midC, cont: keep,
      when: 'You want to show good faith but think there\'s still room. Many buyers counter somewhere between the two prices; ask your agent what\'s typical here.',
      trade: 'Another round takes a day or two, and the seller may hold firm. Ask your agent whether anything else matters more to the seller, like the closing date.' }));
  }
  opts.push(mk({ id: 'list', title: 'Asking price, keep every protection', price: L, credit: 0, cont: { inspection: true, appraisal: true, financing: true, sale: !!S.profile.selling },
    when: hot ? 'Interest looks strong. A clean offer at asking keeps you in the running without giving up your ways out.' : 'You want this one, and recent sales nearby (ask your agent) support the price.',
    trade: 'You pay full price, but you keep the inspection, appraisal and financing protections, so you can still walk away if something big turns up.' }));
  if (!hot) {
    const off = m.cut > 0 || m.relisted || (m.total != null && m.total >= 90) ? 0.06 : slow ? 0.04 : 0.03, price = round1k(L * (1 - off));
    const why = [m.relisted ? `it was taken off the market and relisted, so it has really been for sale about ${m.total} days, not the ${m.dom || 0} the listing shows` : m.total != null && m.total >= 30 ? `it has been listed ${m.total} days` : '',
      m.area && m.total != null && m.total >= m.area * 1.2 ? `homes nearby typically sell in about ${m.area} days` : '', m.cut > 0 ? `the price already dropped ${money(m.cut)}` : ''].filter(Boolean);
    opts.push(mk({ id: 'below', title: `About ${Math.round(off * 100)}% below asking`, price, credit: 0, cont: { inspection: true, appraisal: true, financing: true, sale: !!S.profile.selling },
      when: why.length ? `The seller may be ready to talk: ${why.join(' and ')}.` : 'There\'s no sign of a rush. Starting a little lower leaves room to meet in the middle.',
      trade: `Saves about ${money(base.monthly.total - houseCostAt(h, { price, credit: 0, downPct: dp }).monthly.total)}/month. The seller may counter or say no, and if another buyer offers more you could lose the house.` }));
  }
  const want = Math.floor(Math.min(base.sellerCreditCap, base.closingCosts + base.prepaids) / 500) * 500;
  if (want >= 1000) opts.push(mk({ id: 'credit', title: `Asking price, seller pays ${money(want)} of your closing costs`, price: L, credit: want, cont: { inspection: true, appraisal: true, financing: true, sale: !!S.profile.selling },
    when: 'Cash is your tight spot more than the monthly payment. This keeps more money in your account after closing.',
    trade: `The seller nets ${money(want)} less, which feels the same to them as a lower price, but your payment doesn't drop. Your loan lets the seller pay up to ${money(base.sellerCreditCap)} here. Some buyers offer above asking by the same amount so the seller nets the same; that only works if the house appraises at the higher price.` }));
  if (cpay && base.monthly.total > cpay + 1) {
    const p = priceForPayment(h, cpay, dp);
    if (p >= L * 0.8 && !opts.some(x => Math.abs(x.price - p) < 2500)) opts.push(mk({ id: 'comfort', title: 'The price where the payment fits your budget', price: p, credit: 0, cont: { inspection: true, appraisal: true, financing: true, sale: !!S.profile.selling },
      when: `At asking, the payment is ${money(base.monthly.total - cpay)}/month over your comfortable ${money(cpay)}. At ${money(p)} it fits.`,
      trade: p < L * 0.95 ? `That's ${pct((L - p) / L)} below asking. Unless the house has been sitting, the seller may not engage, so look at the other ways to close the gap on the Summary tab.` : 'Close enough to asking that it could be a realistic opening number.' }));
  }
  if (hot) {
    const left = usableCash() - base.cashToClose - (S.nums.buffer || 0);
    let top = round1k(L * 1.03); if (o.walkAway) top = Math.min(top, o.walkAway); if (S.nums.approved) top = Math.min(top, S.nums.approved);
    if (top > L + 999) opts.push(mk({ id: 'compete', title: `Asking price, rising to beat other offers up to ${money(top)}`, price: L, esc: top, metricPrice: top, credit: 0, cont: { inspection: true, appraisal: true, financing: true, sale: !!S.profile.selling },
      when: 'Several buyers are likely. An escalation clause raises your price automatically, in small steps, up to a cap you choose.',
      trade: `The numbers shown are at the cap. If the house appraises below your final price, your lender goes by the lower value and you cover the gap in cash. ${left > 2000 ? `You'd have about ${money(left)} above your cushion for that.` : 'You have little cash above your cushion for that, so keeping the appraisal protection matters.'}` }));
  }
  // Once the seller has countered, only show numbers between your last offer and their counter.
  const theirs = [...rs].reverse().find(r => r.who === 'seller' && r.status === 'counter');
  if (theirs && mine) {
    const lo = Math.min(mine.price, theirs.price), hi = Math.max(mine.price, theirs.price);
    for (let i = opts.length - 1; i >= 0; i--) { const x = opts[i]; if (['counter', 'middle'].includes(x.id)) continue; if (x.esc || x.price < lo || x.price > hi) opts.splice(i, 1); }
    if (last && last.who === 'seller' && last.status === 'counter') {
      opts.push(mk({ id: 'hold', title: `Stand firm at your offer: ${money(mine.price)}${mine.credit ? ' with ' + money(mine.credit) + ' credit' : ''}`, price: mine.price, credit: mine.credit || 0, cont: keep,
        when: 'You believe your offer is fair, for example if recent sales support it or the house has been sitting.', trade: 'The seller may say no or take another offer. Ask your agent how firm they think the seller is.' }));
      const cap = theirs.price * (base.sellerCreditCap / L), more = Math.floor(Math.min(cap, base.closingCosts + base.prepaids) / 500) * 500;
      if (more > (theirs.credit || 0) + 1000) opts.push(mk({ id: 'ctrade', title: `Their price, with ${money(more)} toward your closing costs`, price: theirs.price, credit: more, cont: keep,
        when: 'The price is acceptable but your cash is tight. Some sellers would rather give a credit than lower the price.', trade: `The seller nets ${money(more - (theirs.credit || 0))} less than their counter. Your payment is the same as accepting their price.` }));
    }
  }
  return { opts, dp, base, cpay };
}
function optFit(h, x, cpay) {
  const c = x.c, left = usableCash() - c.cashToClose, months = c.monthly.total ? left / c.monthly.total : 0, ap = Number(S.nums.approved) || 0, price = x.metricPrice || x.price;
  const out = [];
  if (cpay) out.push(c.monthly.total <= cpay + 1 ? ['ok', 'Fits your comfortable payment'] : ['bad', `${money(c.monthly.total - cpay)}/mo over your comfortable payment`]);
  if (ap) out.push(price <= ap ? ['ok', 'Within your pre-approval'] : ['bad', `${money(price - ap)} over your pre-approval`]);
  if (x.credit && c.sellerCredit < x.credit - 1) out.push(['bad', `Only ${money(c.sellerCredit)} of the credit can count`]);
  out.push(left < 0 ? ['bad', `${money(-left)} short of cash`] : months < 2 ? ['warn', `${money(left)} left after closing, under 2 months of payments`] : ['ok', `${money(left)} left after closing (${Math.floor(months)} months of payments)`]);
  if (c.findings.some(f => f.level === 'stop')) out.push(['bad', 'Breaks a loan rule; see the Summary tab']);
  return out;
}
function agentQuestions(h, opts) {
  const qs = ['What have similar homes nearby sold for in the last few months?', 'How many showings and offers has it had so far?', 'Does the seller need a quick closing, or time to move out?'];
  const m = mktOf(h); if (m.cut || m.relisted || (m.total != null && m.total >= 30)) qs.push('Why hasn\'t it sold yet, and has the seller said anything about the price?');
  if (m.relisted) qs.push('Why was it taken off the market before? Did a deal fall through, and if so, why?');
  if (opts.some(o => o.id === 'credit')) qs.push('Would the seller consider paying some of our closing costs?');
  (h.docs || []).flatMap(d => d.items || []).filter(i => i.level === 'big' || i.level === 'safety').slice(0, 2).forEach(i => qs.push(`The documents mention "${i.title.toLowerCase()}". What do we know about it before we offer?`));
  return qs;
}
function offerOptionsHTML(h) {
  const m = mktOf(h);
  return `<section class="card" id="opts" style="margin-bottom:18px"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="font-size:21px;margin-bottom:2px">Offer options to consider</h2>
   <p class="k" style="margin:0;max-width:720px">Built from your numbers and this house. These aren't recommendations: your agent knows recent sales and the seller's situation, so take the ones that fit you to them.</p></div></div>
   ${listHistoryHTML(h)}
   <div class="grid3 tight" style="margin:14px 0 6px">${fieldN('data-mkt', 'dom', m.dom, 'Days on the market', 'n', m.area ? `Homes nearby: about ${m.area} days` : h.dom != null && !(h.mkt || {}).dom ? 'From the listing lookup' : 'From the listing or your agent')}${fieldN('data-mkt', 'cut', m.cut || '', 'Price drops so far', '$', 'Total, if any')}
   <label class="f"><span>What your agent says about interest</span><select data-mkt="comp" data-u="t">${[['', 'Not sure yet'], ['hot', 'Other offers likely'], ['normal', 'Normal'], ['slow', 'Not much interest']].map(([v, l]) => `<option value="${v}"${m.comp === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
   <label class="f chk" style="margin:0 0 6px"><input type="checkbox" class="cb" data-mkt="relisted" data-u="b"${m.relisted ? ' checked' : ''}>It was taken off the market and relisted</label>
   <div id="opt-list">${optListHTML(h)}</div></section>`;
}
function optListHTML(h) {
  const { opts, dp, cpay } = offerOptions(h);
  if (!opts.length) return '<p class="k">Add the asking price to see options.</p>';
  const cur = h.offer || {};
  return `<div class="opts">${opts.map((x, i) => { const c = x.c, on = cur.price === x.price && (Number(cur.credit) || 0) === (x.credit || 0) && (cur.escMax || 0) === (x.esc || 0);
    return `<article class="opt${on ? ' on' : ''}"><div class="k">Option ${i + 1}</div><h3>${esc(x.title)}</h3>
    <div class="optnums"><div><span>${x.esc ? 'Starts at' : 'Offer'}</span><b>${money(x.price)}</b></div><div><span>Monthly${x.esc ? ' at cap' : ''}</span><b>${money(c.monthly.total)}</b></div><div><span>Cash to close</span><b>${money(c.cashToClose)}</b></div></div>
    <div class="fitpills">${optFit(h, x, cpay).map(([l, t]) => `<span class="fit ${l}">${esc(t)}</span>`).join('')}</div>
    <p><b>Worth considering when</b> ${esc(x.when)}</p><p><b>Trade-off</b> ${esc(x.trade)}</p>
    <button type="button" class="btn sm${on ? '' : ' pri'}" data-useopt="${h.id}:${x.id}"${on ? ' disabled' : ''}>${on ? 'In your offer plan' : 'Start my offer plan from this'}</button></article>`; }).join('')}</div>
  <p class="k" style="margin:10px 0 0">Every option keeps your down payment at ${dp}% and uses ${rateUsed().toFixed(2)}% for the rate. Estimates only; your lender's numbers are final.</p>
  <div class="agentqs"><b>Questions to ask your agent before you offer</b><ul>${agentQuestions(h, opts).map(q => `<li>${esc(q)}</li>`).join('')}</ul></div>`;
}
function useOption(hid, id) {
  const h = S.houses.find(x => x.id === hid); if (!h) return;
  const x = offerOptions(h).opts.find(o => o.id === id); if (!x) return;
  h.offer = { ...(h.offer || {}), price: x.price, credit: x.credit || 0, escMax: x.esc || null, escStep: x.esc ? (h.offer || {}).escStep || 1000 : null, cont: { ...((h.offer || {}).cont || {}), ...x.cont } };
  if (['considering', 'toured'].includes(h.status)) h.status = 'favorite';
  save(); render(); setTimeout(() => { const f = document.querySelector('[data-o="price"]'); if (f) f.scrollIntoView({ block: 'center' }); }, 60);
}

// ---------------- What this means for you (Summary tab) ----------------
// Turns the numbers into plain sentences and, when something is tight, the ways to fix it with the dollar effect of each.
function pmiYears(c, price) {
  if (!c.monthly.pmi || !c.loan) return null;
  const r = rateUsed() / 1200, pay = c.monthly.principalInterest;
  for (let mth = 1; mth <= 360; mth++) if (C.balanceAfter(r, mth, pay, c.loan) <= price * 0.8) return Math.ceil(mth / 12);
  return null;
}
function houseGuideHTML(h) {
  if (!priceUsed(h)) return '';
  const c = houseCost(h), price = priceUsed(h), cpay = comfortPay(), left = usableCash() - c.cashToClose, months = c.monthly.total ? left / c.monthly.total : 0;
  const ap = Number(S.nums.approved) || 0, N = S.nums, lines = [], ways = [];
  if (cpay) lines.push(c.monthly.total <= cpay + 1 ? ['ok', `The payment fits your budget`, `About ${money(c.monthly.total)}/month, ${money(cpay - c.monthly.total)} under the most you said is comfortable.`]
    : ['warn', `The payment is ${money(c.monthly.total - cpay)}/month over your comfortable number`, `About ${money(c.monthly.total)}/month against ${money(cpay)}. Ways to close the gap are below.`]);
  else lines.push(['info', `About ${money(c.monthly.total)}/month, all in`, 'Add your income and cash in Money to see how this fits your budget.']);
  lines.push(left < 0 ? ['stop', `You're about ${money(-left)} short of cash to close`, 'See the ways to lower your cash to close below.']
    : months < 2 ? ['warn', `${money(left)} left after closing`, `That's under 2 months of payments. Many lenders like to see at least that much left (reserves), and it's your cushion for the first surprise repair.`]
    : ['ok', `${money(left)} left after closing`, `About ${Math.floor(months)} months of payments in reserve.`]);
  if (ap) lines.push(price <= ap ? ['ok', 'Within your pre-approval', `${money(ap - price)} of room under ${money(ap)}.`] : ['stop', `${money(price - ap)} over your pre-approval`, 'Your lender would need to approve a higher amount, or the price has to come down.']);
  if (c.monthly.pmi > 0.5) {
    const y = pmiYears(c, price), fha = N.program === 'fha', usda = N.program === 'usda';
    lines.push(['info', `Mortgage insurance adds ${money(c.monthly.pmi)}/month`, fha ? (c.downRate < 0.1 ? 'On FHA with under 10% down it stays for the life of the loan unless you refinance later.' : 'On FHA with 10% or more down it comes off after 11 years.') : usda ? 'USDA\'s yearly fee stays for the life of the loan.' : `It can come off once you owe 80% of the price${y ? `, about year ${y} on the normal schedule` : ''}, or sooner with extra payments or a higher appraisal.`]);
  }
  const step = C.pmt((rateUsed() + 0.25) / 1200, 360, c.loan) - c.monthly.principalInterest;
  lines.push(['info', `Each 0.25% on your rate is about ${money(step)}/month here`, `Using ${rateUsed().toFixed(2)}%. Comparing two or three lenders' Loan Estimates is the easiest way to save.`]);
  // Ways to fix what's tight
  const dp = planDownPct(h);
  if (cpay && c.monthly.total > cpay + 1) {
    const p = priceForPayment(h, cpay, dp); if (p > 0) ways.push(['A lower price', `At ${money(p)} (${pct((price - p) / price)} below) the payment fits.`, 'offer']);
    let need = null; for (let d = Math.ceil(c.downRate * 100) + 1; d <= 40; d++) { const x = houseCostAt(h, { downPct: d }); if (x.short) break; if (x.monthly.total <= cpay + 1) { need = [d, x]; break; } }
    if (need) ways.push(['More down', `Putting ${need[0]}% down takes about ${money(need[1].cashToClose - c.cashToClose)} more cash and leaves ${money(usableCash() - need[1].cashToClose)} after closing.`, '']);
    else ways.push(['More down', 'Your cash doesn\'t stretch far enough to get there with a bigger down payment alone.', '']);
    const pts = c.loan * 0.01; ways.push(['Buy down the rate', `About ${money(pts)} (1 point) often lowers the rate around 0.25%, saving about ${money(step)}/month. A seller credit can pay for it.`, 'offer']);
    if (comfortable()) ways.push(['Houses closer to your range', `Your comfortable price is about ${money(round1k(comfortable().price))} at today's numbers.`, '']);
  }
  if (left < 0 || months < 2) {
    const cap = c.sellerCreditCap - c.sellerCredit; if (cap > 500) ways.push(['Seller help with closing costs', `Your loan allows up to ${money(cap)} more from the seller toward your costs.`, 'offer']);
    ways.push(['Down payment assistance', 'Many states and counties offer grants or second loans for first-time buyers.', 'topic:downpayment']);
    if (c.downRate * 100 > minDownPct() + 0.5) ways.push(['A smaller down payment', `Your loan type allows as little as ${minDownPct()}% down; that keeps more cash in the bank but raises the payment.`, 'money']);
    ways.push(['Ask lenders about credits', 'A slightly higher rate can come with a lender credit toward closing costs.', 'lenders']);
  }
  ways.splice(6);
  const act = t => !t ? '' : t === 'offer' ? `<button type="button" class="term" data-htab="offer">Offer options</button>` : t.startsWith('topic:') ? `<button type="button" class="term" data-topic="${t.slice(6)}">Learn more</button>` : `<button type="button" class="term" data-go="${t}">Open ${t === 'money' ? 'Money' : 'Lenders'}</button>`;
  return `<section class="card" id="h-guide"><h2 style="font-size:19px;margin-bottom:2px">What this means for you</h2><p class="k" style="margin:0 0 12px">Your numbers and this house, in plain words.</p>
   <div class="guide">${lines.map(([l, t, d]) => `<div class="gline ${l}"><i aria-hidden="true"></i><div><b>${esc(t)}</b><span>${esc(d)}</span></div></div>`).join('')}</div>
   ${ways.length ? `<h3 style="font-size:16px;margin:16px 0 6px">Ways to make it work</h3><div class="ways">${ways.map(([t, d, a]) => `<div class="way"><b>${esc(t)}</b><span>${esc(d)}</span>${act(a)}</div>`).join('')}</div>` : ''}
   <p style="margin:14px 0 0"><button type="button" class="btn sm" data-htab="offer">See offer options for this house →</button></p></section>`;
}

// ---------------- Home: what needs a decision now ----------------
function attentionHTML() {
  const items = [];
  S.houses.filter(h => h.status !== 'passed').forEach(h => {
    const rs = h.rounds || [], last = rs[rs.length - 1];
    if (h.deal) { const p = dealProgress(h); if (p.clear) items.push(['ok', `${h.address}: every protection is handled`, `Next: insurance, the final walkthrough and closing${h.deal.closing ? ' ' + rel(daysFrom(h.deal.closing)) : ''}.`, h.id, 'Open my deal']);
      else { const n = p.open[0]; items.push([n.st === 'issue' ? 'warn' : 'info', `${CONT_LIB[n.id].name}${n.st === 'issue' ? ' needs a decision' : n.st === 'asked' ? ': waiting on the seller' : ' is next'}`, `${h.address}. Deadline ${nice(n.due)} (${rel(daysFrom(n.due))}).`, h.id, 'Open my deal']); }
      return; }
    if (last && last.status === 'accepted') { items.push(['warn', `Your offer on ${h.address} was accepted`, 'Confirm the contract dates and protections so the deadlines start counting.', h.id, 'Set up my deal']); return; }
    if (last && last.who === 'seller' && last.status === 'counter') items.push(['warn', `The seller countered on ${h.address}`, `${money(last.price)}${last.credit ? ' with a ' + money(last.credit) + ' credit' : ''}. See what it does to your payment and cash, and your options, before you answer.`, h.id, 'Review the counter']);
    else if (mktOf(h).comp === 'hot' && !rs.length && !S.houses.some(x => x.deal && !dealProgress(x).walked)) items.push(['info', `${h.address} may get several offers`, 'See the offer options, including one that rises to beat other offers up to a cap you choose.', h.id, 'See offer options']);
  });
  const t = todayRate(S.nums.program);
  const rate = t ? `<button type="button" class="ratechip" data-rateinfo="n">${rateWord()} average ${rateWeekly() ? '30-year' : PROG_NAME[S.nums.program] || ''} rate: <b>${t.rate.toFixed(2)}%</b>${t.weekAgo != null ? ` · ${t.rate > t.weekAgo ? 'up' : t.rate < t.weekAgo ? 'down' : 'flat'} this week` : ''} ⓘ</button>` : '';
  if (!items.length && !rate) return '';
  return `<section class="card" style="margin-top:18px"><div class="row" style="justify-content:space-between"><div class="k">Needs your attention</div>${rate}</div>
   ${items.map(([l, t2, d, hid, btn]) => `<div class="gline ${l}" style="margin-top:12px"><i aria-hidden="true"></i><div style="flex:1"><b>${esc(t2)}</b><span>${esc(d)}</span></div><button type="button" class="btn sm" data-houseoffer="${hid}">${btn}</button></div>`).join('')}</section>`;
}

// The listing's own history from the lookup: price drops and relisting, in plain words.
function listHistoryHTML(h) {
  const x = h.listHistory; if (!x || !x.events || !x.events.length) return '';
  const lines = [];
  if (x.originalPrice && x.originalPrice > (h.price || 0) && h.price) lines.push(`First listed at ${money(x.originalPrice)}${x.firstListed ? ' on ' + nice(x.firstListed) : ''}; now ${money(h.price)} (${money(x.originalPrice - h.price)} lower${x.cuts > 1 ? `, ${x.cuts} price cuts` : ''}).`);
  if (x.relisted) lines.push(`It was taken off the market and put back on, which resets the day count on most sites. It has really been for sale about ${x.totalDays} days.`);
  if (!lines.length) return '';
  return `<div class="fd info" style="margin-top:12px"><span><b>From the listing history</b>${lines.map(esc).join(' ')}</span></div>`;
}
