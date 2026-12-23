// ---------------- Money ----------------
function moneyView() {
  const N = S.nums, f = (k, l, u, h, p) => fieldN('data-n', k, N[k], l, u, h, p);
  const setup = S.setup === 'money', steps = S.profile.selling ? 3 : 2;
  return `${setup ? '' : subtabs('org', 'money')}${H1(setup ? 'Your money' : 'Money', setup ? 'Step 2 of ' + steps + '. The same questions as What can I afford?, so every house shows what it really costs you. Type totals only; no bank statements or logins.' : 'A few totals give you a price range. Type totals only; no bank statements or logins.')}
  ${setup ? `<p class="k noterms" style="margin:0 0 16px;font-size:15px">Have a pre-approval letter or Loan Estimate already? <button type="button" class="linkbtn" data-go="lenders">Drop it in Lenders</button> and ${BRAND} fills in your rate, fees and approved amount. Totally optional.</p>` : ''}
  <div class="g2">
  <section class="card"><div class="stack">
    ${statesBlock()}
    ${f('income', 'Household income per year, before taxes', '$', 'Everyone on the loan', '95,000')}
    ${f('debts', 'Monthly debt payments', '$', 'Minimums on cards, car and student loans', '400')}
    ${f('cash', 'Cash you have for buying', '$', 'Checking, savings, investments you\'d use and any gift. A total is fine.', '45,000')}
    ${f('buffer', 'Keep in the bank after closing', '$', 'Your emergency savings plus moving and first repairs. It\'s kept out of the down payment and closing costs.', '10,000')}
    ${f('approved', 'Pre-approved up to', '$', 'The purchase price on your pre-approval letter. Leave blank until you have one.', '400,000')}
    ${S.profile.selling ? f('saleNet', 'Expected net from selling your home', '$', 'Estimate it in <button type="button" class="term" data-go="selling">Selling</button>', '30,000') : ''}
    <label class="f">Loan type<select data-n="program" data-u="t">${[['conventional', 'Conventional'], ['fha', 'FHA'], ['va', 'VA'], ['usda', 'USDA']].map(([v, l]) => `<option value="${v}"${N.program === v ? ' selected' : ''}>${l}</option>`).join('')}</select><small>Not sure? Leave it on conventional, or <button type="button" class="term" data-topic="loantypes">compare loan types</button>.</small></label>
  </div>
  <details style="margin-top:16px"><summary class="sum">Refine the estimate</summary>
    <div class="grid2" style="margin-top:8px">
    ${f('takeHome', 'Take-home pay per month', '$', 'Adds your own budget as a limit', '6,400')}
    ${f('spending', 'Everyday spending per month, not housing', '$', 'Food, car, childcare, phone, fun', '3,000')}
    ${f('rate', 'Interest rate', '%', rateHint('n'))}
    ${f('taxRate', 'Property tax per year', '%', 'Of price; varies a lot by town')}
    ${f('insMo', 'Homeowners insurance', 'mo', 'Assumed; get quotes')}
    ${f('closing', 'Closing costs', '%', 'Of price, often 2–5%')}
    ${f('agentPct', 'Your agent\'s pay, from your buyer agreement', '%', 'Most sellers still pay it. If a seller won\'t, it\'s added to that house\'s cash to close. Blank if you\'re not sure yet.')}
    ${f('downPct', 'Down payment you plan to make', '%', 'Blank puts all your available cash toward it')}
    <label class="f">Credit score range<select data-n="score" data-u="n">${[[760, '740+'], [700, '680–739'], [650, '620–679'], [600, '580–619'], [550, '500–579'], [0, 'Not sure']].map(([v, l]) => `<option value="${v}"${Number(N.score) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="f" style="flex-direction:row;align-items:center;gap:10px;min-height:48px"><input type="checkbox" data-n="firstTime" data-u="b"${N.firstTime ? ' checked' : ''} class="cb">A buyer is a first-time buyer</label>
    </div>
    <p style="font-size:14px;margin:14px 0 0">Want every line item? Open the ${ext(CALC_URL, 'detailed calculator')}.</p>
  </details></section>
  <section class="card" id="m-out" aria-live="polite"></section></div>
  ${setup ? `<section class="card nextup"><div class="k">${S.profile.selling ? 'Next: selling your home' : 'That\'s it'}</div><p style="margin:4px 0 12px;font-size:16px">${S.profile.selling ? 'Next, what you\'d walk away with from your sale. It counts toward the cash for every house.' : N.income && N.cash != null ? 'Your price range is set. Next, add a house to see its true monthly cost and cash to close.' : 'Fill in what you know. You can come back to Money anytime.'}</p><div class="row" style="align-items:center;gap:14px"><button type="button" class="btn pri" data-setupdone="1">${S.profile.selling ? 'Next: selling your home' : 'See my plan'}</button>${N.income ? '' : '<button type="button" class="term" data-setupdone="1">Skip for now, add it later</button>'}</div><p class="k" style="margin:10px 0 0">Everything here is saved in My file → Your numbers. Change it anytime.</p></section>`
    : nextCard(S.lenders.length ? 'Your houses use your lender\'s rate and fees. Change which lender in Lenders.' : 'Take this range to a lender and get pre-approved. Then drop their Loan Estimate or pre-approval letter in Lenders and your houses use their real numbers.', 'lenders', 'Open Lenders')}`;
}
function updateMoney() {
  const N = S.nums, out = $('m-out'); if (!out) return;
  if (!N.income || N.cash == null) { out.innerHTML = `<div class="k">Your range</div><div class="big" style="color:var(--mute)">$—</div><p style="color:var(--mute);margin:8px 0 0">Enter your income and cash to see a price range.</p>`; return; }
  const lo = afford([0.25, 0.36]), hi = afford([0.28, 0.43]);
  const top = Math.max(hi.price, lo.price, 1);
  const why = { cash: 'your cash for the down payment and closing costs', budget: 'your monthly budget', lender: 'typical lender limits on income and debt', 'loan limit': 'this loan type\'s limit' };
  out.innerHTML = `<div class="k">Comfortable price</div><div class="big">${money(lo.price)}</div>
  <p style="margin:6px 0 16px">About <b>${money(lo.monthly)}/month</b>, all in. Limited by ${why[lo.limitedBy] || 'your numbers'}.</p>
  <div class="stack" style="gap:10px;margin-bottom:18px">
   <div><div class="row" style="justify-content:space-between;font-size:14px"><span>Comfortable</span><b>${money(lo.price)}</b></div><div class="bar"><div style="width:${lo.price / top * 100}%;background:var(--acc)"></div></div></div>
   <div><div class="row" style="justify-content:space-between;font-size:14px"><span>A lender may allow up to</span><b>${money(hi.price)}</b></div><div class="bar"><div style="width:${hi.price / top * 100}%;background:color-mix(in srgb,var(--acc) 40%,var(--line))"></div></div></div>
  </div>
  <div class="kv"><span>${T('downpayment', 'Down payment')} at the comfortable price</span><b>${money(lo.down)} · ${pct(lo.downRate)}</b></div>
  <div class="kv"><span>${T('closingcosts', 'Closing costs')}, estimated</span><b>${money(lo.price * (N.closing || 0) / 100)}</b></div>
  <div class="kv"><span>${T('dti', 'Total debt')} at that price</span><b>${pct(lo.debtRatio)} of income</b></div>
  <p class="k" style="margin:12px 0 0">"Comfortable" keeps housing near 25% and all debts near 36% of income; "may allow" uses common lender limits of 28% and 43%. A ${T('preapproval', 'pre-approval')} gives you the real number.</p>
  <div id="m-flags"></div>`;
  drawFindings($('m-flags'), hi.findings.filter(f => f.id !== 'housing-guide' && f.id !== 'dti-guide'), 'm');
}

// ---------------- Compare block (table on wide screens, cards on phones) ----------------
function compareBlock(items, nameOf, rows) {
  const best = rows.map(r => { if (!r[2]) return -1; const v = items.map(r[2]); const ok = v.filter(x => x != null && isFinite(x)); if (ok.length < 2) return -1; return v.indexOf(Math.min(...ok)); });
  const table = `<div class="card cmp-t" style="padding:0;overflow:hidden"><div style="overflow-x:auto"><table class="tbl" style="min-width:${180 + items.length * 160}px"><thead><tr><th></th>${items.map(it => `<th>${esc(nameOf(it))}</th>`).join('')}</tr></thead><tbody>${rows.map(([l, f], i) => `<tr><th scope="row">${l}</th>${items.map((it, j) => `<td${j === best[i] ? ' class="best"' : ''}>${f(it)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  const cards = `<div class="cmp-c stack">${items.map((it, j) => `<div class="card"><h3 style="font-size:18px;margin-bottom:6px">${esc(nameOf(it))}</h3>${rows.map(([l, f], i) => `<div class="kv"><span>${l}</span><b${j === best[i] ? ' class="best"' : ''}>${f(it)}${j === best[i] ? ' · lowest' : ''}</b></div>`).join('')}</div>`).join('')}</div>`;
  return table + cards;
}

// ---------------- Lenders ----------------
const LED_OPEN = new Set();
const LF = [['rate', 'Interest rate', '%', 'Page 1'], ['apr', 'APR', '%', 'Page 3'], ['origination', 'Origination charges (Section A)', '$', 'Page 2, includes points'], ['lenderCredit', 'Lender credits (Section J)', '$', 'Page 2'], ['cashToClose', 'Estimated cash to close', '$', 'Page 1'], ['monthly', 'Estimated total monthly payment', '$', 'Page 1'], ['five', '"In 5 years": total you will have paid', '$', 'Page 3, first number'], ['fivePrincipal', '"In 5 years": principal paid off', '$', 'Page 3, second number']];
const fiveCost = l => l.five != null && l.fivePrincipal != null ? l.five - l.fivePrincipal : null;
function lendersView() {
  const ls = S.lenders;
  const progs = [...new Set(ls.map(l => l.program))];
  const lockSoon = ls.filter(l => l.lock && daysFrom(l.lock) != null && daysFrom(l.lock) <= 7 && daysFrom(l.lock) >= 0);
  const v = (x, u) => x == null || x === '' ? '—' : u === '%' ? x + '%' : money(x);
  const basis = basisLender();
  return `${subtabs('org', 'lenders')}${H1('Lenders', `Drop your ${T('le', 'Loan Estimate')} or pre-approval letter and ${BRAND} reads it for you. One lender is enough: your houses use its rate and fees.`)}
  ${ls.length ? `<div class="fd ok" style="margin:0 0 14px"><span><b>${basis ? `Your houses use ${esc(basis.name || 'your lender')}'s numbers` : 'Your houses use planning guesses'}</b>${basis ? `Rate ${basis.rate ? basis.rate + '%' : 'from the Loan Estimate'}, plus its lender fees and credits.` : `Pick a lender below to use their real rate and fees.`} <label class="row" style="gap:8px;margin-top:6px">Use numbers from <select data-basis="1"><option value="">${BRAND}'s planning guesses (${S.nums.rate}% rate)</option>${ls.map(x => `<option value="${x.id}"${S.costBasis === x.id ? ' selected' : ''}>${esc(x.name || 'Lender')}${x.rate ? ' (' + x.rate + '%)' : ''}</option>`).join('')}</select></label></span></div>` : ''}
  ${ls.length ? `<details class="card" style="margin-bottom:14px"><summary class="sum">Add another Loan Estimate (optional)</summary><div style="margin-top:10px">${readerHTML('Drop a Loan Estimate or pre-approval letter', 'PDF or a photo. ' + BRAND + ' reads the rate, fees and loan amount.')}</div></details>` : readerHTML('Drop your Loan Estimate or pre-approval letter', 'PDF or a photo, from any lender. ' + BRAND + ' reads the rate, fees and loan amount, and every house uses them. Optional: without one, houses use planning guesses.')}
  ${ls.length >= 2 ? `<h2 class="sec">Side by side</h2>${progs.length > 1 ? '<div class="fd warn"><span><b>These quotes are for different loan types</b>Ask each lender to quote the same loan type, term and down payment so the numbers line up.</span></div>' : ''}${lockSoon.map(l => `<div class="fd warn"><span><b>${esc(l.name)}'s rate lock ends ${rel(daysFrom(l.lock))}</b>Ask what an extension costs if you might not close in time.</span></div>`).join('')}
  ${compareBlock(ls, l => l.name || 'Lender', [['Rate', l => v(l.rate, '%'), l => l.rate], ['APR', l => v(l.apr, '%'), l => l.apr], ['Origination charges', l => v(l.origination), l => l.origination], ['Lender credits', l => v(l.lenderCredit), null], ['Cash to close', l => v(l.cashToClose), l => l.cashToClose], ['Monthly payment', l => v(l.monthly), l => l.monthly], ['Five-year cost', l => v(fiveCost(l)), fiveCost], ['Rate lock ends', l => l.lock ? nice(l.lock) : '—', null]])}
  <p class="k" style="margin:8px 0 18px">Lowest in each row is marked. Five-year cost = total paid in five years minus principal paid off. Show the best offer to your favorite lender and ask them to match.</p>` : ''}
  ${ls.length ? `<div class="row" style="justify-content:space-between;margin:16px 0 10px"><h2 class="sec" style="margin:0">Your lenders</h2><button type="button" class="btn sm" data-addlender="1">Type one in instead</button></div>` : ''}
  ${ls.length ? `<div class="grid2">${ls.map(l => `<section class="card"><div class="stack">${fieldT('data-l', l.id + ':name', l.name, 'Lender')}
   <details class="led" data-led="${l.id}"${LED_OPEN.has(l.id) ? ' open' : ''}><summary class="sum">Loan Estimate numbers</summary><div class="stack" style="margin-top:8px">
   <label class="f">Loan type<select data-l="${l.id}:program">${[['conventional', 'Conventional'], ['fha', 'FHA'], ['va', 'VA'], ['usda', 'USDA']].map(([k, t]) => `<option value="${k}"${l.program === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
   <div class="grid2 tight">${LF.map(([k, lab, u, h]) => fieldN('data-l', l.id + ':' + k, l[k], lab, u, h)).join('')}</div>
   ${fieldT('data-l', l.id + ':lock', l.lock, 'Rate lock ends (if locked)', 'date')}
   <label class="f">Notes<textarea data-l="${l.id}:notes" style="min-height:70px">${esc(l.notes || '')}</textarea></label></div></details>
   <div class="row" style="justify-content:space-between"><span class="k">Five-year cost: <b>${fiveCost(l) == null ? '—' : money(fiveCost(l))}</b></span><button type="button" class="btn sm danger" data-dellender="${l.id}">Remove</button></div></div></section>`).join('')}</div>`
    : `<p class="k" style="margin:12px 0 0">No PDF handy? <button type="button" class="term" data-addlender="1">Type the numbers in instead</button>. Don't have a lender yet? Your houses use ${BRAND}'s planning guesses until you do. <button type="button" class="term" data-topic="loanestimate">How to read a Loan Estimate</button></p>`}
  ${ls.length === 1 ? `<p class="k" style="margin:14px 0 0">Happy with this lender? You're set. If you want to check, a second quote often saves money (Freddie Mac found about $1,500 on average); drop it above and ${BRAND} lines them up side by side.</p>` : ''}
  ${nextCard(ls.length ? 'Save your loan officer in Your team, then add the houses you like.' : 'Add a house to see what it really costs you.', ls.length ? 'team' : 'houses', ls.length ? 'Open Your team' : 'Open Houses')}`;
}

// ---------------- Deadlines ----------------
function contractTemplate() {
  const dh = S.houses.find(x => x.id === S.contract.houseId && x.deal);
  if (dh) return dealDeadlines(dh).concat([{ id: 'insure', label: 'Homeowners insurance in place', days: -10, kind: 'close' }, { id: 'cd', label: 'Closing Disclosure received (latest)', kind: 'trid' }, { id: 'walk', label: 'Final walkthrough', days: -1, kind: 'close' }, { id: 'closing', label: 'Closing', days: 0, kind: 'close' }].map(x => ({ date: '', done: false, ...x })));
  const t = [['earnest', 'Earnest money due', 3], ['inspect', 'Inspection contingency ends', 10], ['appraisal', 'Appraisal contingency ends', 21], ['finance', 'Financing contingency ends (loan commitment)', 30]];
  return t.map(([id, label, days]) => ({ id, label, days, date: '', done: false, kind: 'signed' }))
    .concat([...(S.profile.selling ? [{ id: 'sale', label: 'Home sale contingency ends', days: -14, kind: 'close' }] : []), { id: 'insure', label: 'Homeowners insurance in place', days: -10, kind: 'close' }, { id: 'cd', label: 'Closing Disclosure received (latest)', kind: 'trid' }, { id: 'walk', label: 'Final walkthrough', days: -1, kind: 'close' }, { id: 'closing', label: 'Closing', days: 0, kind: 'close' }].map(x => ({ date: '', done: false, ...x })));
}
function itemDate(it) {
  const c = S.contract;
  if (it.date) return it.date;
  if (it.kind === 'signed') return c.signed ? addDays(c.signed, it.days || 0) : '';
  if (it.kind === 'close') return c.closing ? addDays(c.closing, it.days || 0) : '';
  if (it.kind === 'trid') return c.closing ? minusTridDays(c.closing, 3) : '';
  return '';
}
function upcoming(n) {
  if (!S.contract.items) return [];
  return S.contract.items.map(it => ({ ...it, when: itemDate(it) })).filter(it => it.when && !it.done).sort((a, b) => a.when.localeCompare(b.when)).slice(0, n);
}
function deadlinesView() {
  const c = S.contract;
  const houseOpts = `<option value="">Choose a house</option>${S.houses.map(h => `<option value="${h.id}"${c.houseId === h.id ? ' selected' : ''}>${esc(h.address)}</option>`).join('')}`;
  const setup = `<section class="card"><h2 style="font-size:20px;margin-bottom:10px">Your contract</h2><div class="grid2 tight">
   <label class="f">House<select data-c="houseId">${houseOpts}</select></label>${fieldT('data-c', 'signed', c.signed, 'Date the contract was fully signed', 'date')}${fieldT('data-c', 'closing', c.closing, 'Closing date', 'date')}</div>
   <p class="k" style="margin:10px 0 0">The days below are examples. Your contract sets the real ones, and they vary by state and deal. Change any date to match.</p></section>`;
  if (!c.items) return `${subtabs('org', 'deadlines')}${H1('Deadlines', 'Once you\'re under contract, every protection has an expiry date. Miss one and you can lose your earnest money.')}${setup}
   <div class="card empty" style="margin-top:18px"><h2 style="font-size:22px;margin-bottom:8px">Start your timeline</h2><p>Enter your signing and closing dates, then build a timeline you can adjust to your contract.</p><button type="button" class="btn pri" data-buildtimeline="1">Build my timeline</button></div>
   ${nextCard('Not under contract yet? Fill this in the day your offer is accepted.', 'houses', 'Open Houses')}`;
  const rows = c.items.map((it, i) => ({ it, i, when: itemDate(it) })).sort((a, b) => (a.when || '9').localeCompare(b.when || '9'));
  return `${subtabs('org', 'deadlines')}${H1('Deadlines', 'Every protection in your contract has an expiry date. Tick each one off as it\'s handled.')}${setup}
  <div class="row" style="justify-content:space-between;margin:20px 0 8px"><h2 class="sec" style="margin:0">Timeline</h2><div class="row"><button type="button" class="btn sm" data-copydates="1">Copy all dates</button><button type="button" class="btn sm" data-adddeadline="1">Add a date</button></div></div>
  <div class="card" style="padding:6px 20px">${rows.map(({ it, i, when }) => { const d = daysFrom(when); const cls = it.done ? 'ok' : d == null ? '' : d < 0 ? 'late' : d <= 3 ? 'soon' : '';
    return `<div class="dl ${cls}"><input type="checkbox" class="cb" data-dldone="${i}"${it.done ? ' checked' : ''} aria-label="Done: ${esc(it.label)}"><div class="dl-m">${it.custom ? `<span class="in" style="min-height:40px"><input type="text" data-dllabel="${i}" value="${esc(it.label)}" aria-label="Label"></span>` : `<b>${esc(it.label)}</b>`}<small>${when ? nice(when) + ' · ' + (it.done ? 'done' : rel(d)) : 'Add your dates above'}${it.kind === 'trid' ? ' · 3 business days before closing, not counting Sundays or holidays' : ''}</small></div><input type="date" class="dl-d" data-dldate="${i}" value="${esc(when)}" aria-label="Date for ${esc(it.label)}">${it.custom ? `<button type="button" class="btn sm danger" data-dldel="${i}" aria-label="Remove">✕</button>` : ''}</div>`; }).join('')}</div>
  <p class="k" style="margin:8px 0 0">Holidays aren't counted in the Closing Disclosure date; check it with your lender.</p>
  ${nextCard((upcoming(1)[0] ? `Next up: <b>${esc(upcoming(1)[0].label)}</b>, ${rel(daysFrom(upcoming(1)[0].when))}.` : 'Everything here is done.') + ' Share the list with your agent so you\'re working from the same dates.', 'team', 'Open Team')}`;
}

// ---------------- Team ----------------
function teamView() {
  return `${subtabs('org', 'team')}${H1('Your team', 'Everyone working on your purchase, in one place. Typed in by you, kept in this browser.')}
  <div class="grid2">${TEAM_ROLES.map(([r, label]) => { const p = S.team[r] || {};
    return `<section class="card"><h2 style="font-size:19px;margin-bottom:10px">${esc(label)}</h2><div class="grid2 tight">${fieldT('data-t', r + ':name', p.name, 'Name')}${fieldT('data-t', r + ':company', p.company, 'Company')}${fieldT('data-t', r + ':phone', p.phone, 'Phone', 'tel')}${fieldT('data-t', r + ':email', p.email, 'Email', 'email')}</div>
    ${r === 'title' ? `<div class="fd stop" style="margin-top:12px"><span><b>Wire fraud check</b>Get this phone number from the company's own website or your contract, never from an email. Call it before sending any money.</span></div><label class="f" style="flex-direction:row;gap:10px;align-items:center;margin-top:10px"><input type="checkbox" class="cb" data-t="title:verified"${p.verified ? ' checked' : ''}>I found this number myself, not in an email</label>` : ''}
    ${r === 'counselor' ? `<p class="k" style="margin:10px 0 0">${ext(L.counselor, 'Find a HUD-approved counselor')} or call 800-569-4287.</p>` : ''}
    <div class="row" style="margin-top:10px">${p.phone ? `<a class="btn sm" href="tel:${esc(String(p.phone).replace(/[^0-9+]/g, ''))}">Call</a>` : ''}${p.email ? `<a class="btn sm" href="mailto:${esc(p.email)}">Email</a>` : ''}</div></section>`; }).join('')}</div>
  <div class="row" style="margin-top:16px"><button type="button" class="btn" data-copyteam="1">Copy team list</button></div>
  ${nextCard('Keep every document they send you in Documents, so nothing gets lost in email.', 'docs', 'Open Documents')}`;
}

// ---------------- Documents ----------------
const DOCS = [['preapproval', 'Pre-approval letter', 'preapproval', 'Sellers expect it with your offer.'], ['le', 'Loan Estimates', 'preapproval', 'One per lender. Compare them in Lenders.', 'Loan Estimate'], ['agreement', 'Buyer agreement', 'search', 'Check it against the list in the explainer before you sign.', 'Buyer agreement'],
  ['contract', 'Purchase agreement', 'offer', 'Your deadlines come from this.'], ['disclosure', 'Seller\'s disclosure', 'offer', 'What the seller says they know about the home.', 'Seller\'s disclosure'], ['hoa', 'HOA documents', 'offer', 'Budget, rules and any planned special assessments.', 'HOA documents'],
  ['inspection', 'Inspection report', 'contract', 'Sort it into safety, big-ticket and minor.', 'Home inspection report'], ['repairs', 'Repair or credit agreement', 'contract', 'What the seller agreed to fix or credit.'], ['appraisal', 'Appraisal report', 'contract', 'Your lender must give you a copy.'],
  ['insurance', 'Homeowners insurance binder', 'contract', 'Your lender needs it before closing.'], ['commitment', 'Loan commitment or clear to close', 'contract', 'Final loan approval.'], ['cd', 'Closing Disclosure', 'close', 'Compare it line by line with your Loan Estimate.', 'Closing Disclosure'],
  ['signed', 'Signed closing documents', 'close', 'Keep for taxes, refinancing and selling.'], ['deed', 'Deed and owner\'s title policy', 'close', 'Often arrive by mail weeks after closing.']];
function docRow([id, name, , tip]) {
  const stt = S.docs[id] || '', sum = S.docs[id + ':summary'], canRead = KINDS.some(k => k[0] === id);
  return `<div class="docrow"><div class="dl-m"><b>${esc(name)}</b><small>${esc(tip)}</small>${sum ? `<div class="readsum"><span class="k">Read by ${BRAND}${S.docs[id + ':date'] ? ' on ' + nice(S.docs[id + ':date']) : ''}</span>${esc(sum)}</div>` : ''}${stt === 'have' ? `<span class="in" style="min-height:40px;margin-top:6px"><input type="text" data-dw="${id}" value="${esc(S.docs[id + ':where'] || '')}" placeholder="Where you saved it (optional)" aria-label="Where ${esc(name)} is saved"></span>` : ''}${canRead && !sum ? `<button type="button" class="linkbtn" data-upload="${id}" style="align-self:flex-start;margin-top:4px">Upload and have it explained ›</button>` : ''}</div>
  <select data-ds="${id}" aria-label="Status of ${esc(name)}" class="docstat"><option value=""${stt === '' ? ' selected' : ''}>Not yet</option><option value="have"${stt === 'have' ? ' selected' : ''}>Have it</option><option value="na"${stt === 'na' ? ' selected' : ''}>Not needed</option></select></div>`;
}
function docsView() {
  const have = DOCS.filter(d => (S.docs[d[0]] || '') === 'have').length, cur = stageIdx(S.stage);
  setTimeout(() => { ensureSample().then(s => { if (!s && $('rd-status')) $('rd-status').textContent = 'The AI reader works when this page is open on claude.ai. You can still keep your checklist here.'; }); }, 0);
  const nowDocs = DOCS.filter(d => stageIdx(d[2]) <= cur), later = DOCS.filter(d => stageIdx(d[2]) > cur);
  return `${subtabs('org', 'docs')}${H1('Documents', `Upload any document to have it explained, and keep track of what you've collected. ${have} of ${DOCS.length} so far.`)}
  <div style="max-width:860px">${readerHTML()}
  <h2 class="sec">Your checklist</h2><div class="card" style="padding:4px 20px">${nowDocs.map(docRow).join('')}</div>
  ${later.length ? `<details class="later"><summary class="sum">Later in the process (${later.length})</summary><div class="card" style="padding:4px 20px;margin-top:10px">${later.map(docRow).join('')}</div></details>` : ''}</div>`;
}

// ---------------- Selling your current home ----------------
function saleCalc() {
  const s = S.sale;
  return s.value ? C.saleProceeds({ valueToday: s.value || 0, growthPerYear: 0, monthsUntilSale: s.months || 0, monthlyPrincipalInterest: s.pi || 0, extraPrincipal: 0, rate: (s.rate || 0) / 100, balanceToday: s.balance || 0, commissionRate: (s.commission || 0) / 100, sellerTransferTaxRate: (s.transfer || 0) / 100, otherSellingCosts: s.other || 0 }) : null;
}
// The estimated net goes straight into Money and every house's cash; no copying by hand.
function syncSale() { const r = saleCalc(); S.nums.saleNet = r ? Math.round(r.net) : null; }
function sellingView() {
  const s = S.sale;
  const r = saleCalc(), setup = S.setup === 'selling';
  const fav = S.houses.find(h => h.status === 'favorite' || h.status === 'offer' || h.status === 'contract') || S.houses[0];
  const both = fav && s.monthlyNow ? s.monthlyNow + houseCost(fav).monthly.total : null;
  const f = (k, l, u, h) => fieldN('data-s', k, s[k], l, u, h);
  const sc = buyStates()[0], avg = COMMISSION_AVG[sc] || COMMISSION_NATIONAL, where = sc ? 'in ' + stateName(sc) : 'nationally';
  return `${setup ? '' : subtabs('org', 'selling')}${H1(setup ? 'Selling your home' : 'Selling your current home', setup ? 'Step 3 of 3. Roughly what you\'d walk away with. It counts toward the cash for every house. Rough numbers are fine; skip anything you don\'t know.' : S.profile.selling ? 'Estimate what you\'ll walk away with and how to line up two closings. Saved here and used for every house.' : 'Only for buyers who own a home now. Skip this if you don\'t.')}
  <label class="f" style="flex-direction:row;align-items:center;gap:10px;min-height:44px;margin:0 0 12px"><input type="checkbox" class="cb" data-sellon="1"${S.profile.selling ? ' checked' : ''}>I'll use money from selling my home toward this purchase</label>
  <div class="g2"><section class="card"><h2 style="font-size:20px;margin-bottom:10px">What you'd walk away with</h2><div class="grid2 tight">
   ${f('value', 'What your home could sell for', '$', 'Ask your agent for a price opinion')}${f('balance', 'Mortgage balance today', '$', 'From your latest statement')}${f('pi', 'Monthly principal and interest', '$', 'Not taxes or insurance')}${f('rate', 'Your mortgage rate', '%')}${f('months', 'Months until you sell', 'n')}${f('commission', 'Agent pay, both agents', '%', `Negotiable. Average ${where}: ${(avg[0] + avg[1]).toFixed(2)}% (${avg[0]}% yours, ${avg[1]}% the buyer's agent, which most sellers still offer to pay).`)}${f('transfer', 'Transfer tax you pay as seller', '%', sc ? sellerTransferNote(sc, s.value || 400000) : 'From 0% to about 2% depending on the state.')}${f('other', 'Other selling costs', '$', 'Title, settlement, attorney where used, credits to the buyer and getting the home ready: often 1% to 2.5% of the price.')}
  </div><p style="margin:12px 0 0"><button type="button" class="btn sm" data-saletypical="1">Fill in typical costs${sc ? ' for ' + esc(stateName(sc)) : ''}</button></p></section>
  <section class="card" aria-live="polite">${r ? `<div class="k">Estimated net from your sale</div><div class="big">${money(r.net)}</div>
   <div class="kv"><span>Sale price</span><b>${money(r.salePrice)}</b></div><div class="kv"><span>Mortgage payoff</span><b>−${money(r.payoff)}</b></div><div class="kv"><span>Commissions</span><b>−${money(r.commission)}</b></div><div class="kv"><span>Transfer tax</span><b>−${money(r.transferTax)}</b></div><div class="kv"><span>Other costs</span><b>−${money(r.otherCosts)}</b></div>
   <p class="fd info" style="margin-top:14px"><span>${S.profile.selling ? `<b>Counted toward every house</b>${money(r.net)} is added to your cash in Money and to each house's cash to close.` : '<b>Not counted yet</b>Tick the box at the top to add it to your cash for buying.'}</span></p>
   <p class="k" style="margin:10px 0 0">Your title company calculates the real payoff. Capital gains taxes aren't included; ask a tax professional.</p>` : '<div class="k">Estimated net from your sale</div><div class="big" style="color:var(--mute)">$—</div><p style="color:var(--mute)">Enter what your home could sell for to see an estimate.</p>'}
   <h3 style="font-size:17px;margin:20px 0 6px">If you buy before you sell</h3>${fieldN('data-s', 'monthlyNow', s.monthlyNow, 'Your full monthly payment now', '$', 'Including taxes and insurance')}
   ${both ? `<p style="margin:10px 0 0">Owning both with ${esc(fav.address)}: about <b>${money(both)}/month</b> until yours sells. Ask your lender whether you qualify carrying both.</p>` : ''}</section></div>
  <h2 class="sec">Four ways to line up two closings</h2><div class="grid2">${[['Sell first', 'Lowest risk. You may need a short-term place to live, or a rent-back from your buyer.'], ['Contingent offer', 'You only buy if yours sells. Safer for you, but sellers often prefer other offers.'], ['Buy first', 'A bridge loan or HELOC covers the down payment. You carry both payments until it sells.'], ['Same-day closings', 'No overlap, but a delay on either side affects both.']].map(([t, d]) => `<div class="card" style="padding:16px"><b>${t}</b><p style="margin:4px 0 0;font-size:15px;color:var(--mute)">${d}</p></div>`).join('')}</div>
  <p style="margin:12px 0 0"><button type="button" class="btn sm" data-topic="selling">Read the full explainer</button></p>
  ${setup ? `<section class="card nextup"><div class="k">That's it</div><p style="margin:4px 0 12px;font-size:16px">${r ? 'Your sale money is part of your plan. Next, add a house to see its true monthly cost and cash to close.' : 'Fill in what you know, or come back later. It\'s saved in My file → Your numbers.'}</p><div class="row" style="align-items:center;gap:14px"><button type="button" class="btn pri" data-setupdone="1">See my plan</button>${r ? '' : '<button type="button" class="term" data-setupdone="1">Skip for now, add it later</button>'}</div></section>`
    : nextCard('Talk with your agent about which path fits your market, then put both sets of dates in Deadlines.', 'deadlines', 'Open Deadlines')}`;
}

// ---------------- First year ----------------
const FY = [['docs', 'Save your closing documents in one place'], ['autopay', 'Set up your first mortgage payment and note the due date'], ['homestead', 'Ask your county about a homestead exemption or tax relief'], ['locks', 'Change the locks'], ['shutoffs', 'Find the main water shutoff and breaker panel'], ['alarms', 'Test smoke and carbon monoxide alarms'], ['hvac', 'Replace the furnace filter and schedule a heating and cooling service'], ['gutters', 'Clean gutters and check drainage away from the house'], ['escrow', 'Read your yearly escrow statement when it arrives'], ['reshop', 'Shop homeowners insurance before it renews'], ['upkeep', 'Track what you spend on repairs and upkeep']];
function firstYearView() {
  const h = S.houses.find(x => x.id === S.contract.houseId) || S.houses.find(x => x.status === 'contract' || x.status === 'favorite') || S.houses[0];
  let pmiHTML = '<p style="color:var(--mute)">Add a house to see when mortgage insurance could end.</p>';
  if (h) {
    const c = houseCost(h), value = priceUsed(h), r = (S.nums.rate || 0) / 1200, pay = C.pmt(r, 360, c.loan);
    const monthAt = t => { for (let m = 0; m <= 360; m++) if (C.balanceAfter(r, m, pay, c.loan) <= t * value) return m; return null; };
    const start = S.contract.closing || todayISO();
    const when = m => { const d = parseD(start); d.setMonth(d.getMonth() + m); return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); };
    if (S.nums.program === 'va') pmiHTML = '<p>VA loans have no monthly mortgage insurance.</p>';
    else if (S.nums.program !== 'conventional') pmiHTML = `<p>${S.nums.program === 'fha' ? 'FHA' : 'USDA'} loans follow their own mortgage insurance rules, and for many loans it lasts as long as the loan. Ask your lender how and when yours ends.</p>`;
    else if (c.downRate >= 0.2) pmiHTML = '<p>With 20% or more down, you won\'t pay mortgage insurance.</p>';
    else { const a = monthAt(0.8), b = monthAt(0.78); pmiHTML = `<div class="kv"><span>You can ask to cancel (80%)</span><b>${a == null ? '—' : when(a)}</b></div><div class="kv"><span>It ends automatically (78%)</span><b>${b == null ? '—' : when(b)}</b></div><p class="k" style="margin:8px 0 0">For ${esc(h.address)}, regular payments only, starting ${S.contract.closing ? 'at closing' : 'today'}. Extra payments get you there sooner. ${ext(L.pmi, 'CFPB: removing PMI')}</p>`; }
  }
  const upkeep = h ? priceUsed(h) * 0.01 : 0;
  const ps = h ? projOf(h) : [], todo = ps.filter(p => !p.done), byWhen = k => todo.filter(p => p.when === k).length;
  const closeCard = h ? `<section class="card" style="margin-bottom:18px"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px"><div><h2 style="font-size:20px;margin-bottom:2px">${esc(h.address)}</h2>
    <p class="k" style="margin:0">${h.deal && h.deal.closing ? 'Closing ' + nice(h.deal.closing) : h.status === 'contract' ? 'Under contract' : 'The house you\'re furthest along on'}</p></div>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" data-gohouse="${h.id}:projects">Projects (${todo.length})</button><button type="button" class="btn pri sm" data-report="${h.id}">Download the final report</button></div></div>
    ${todo.length ? `<p style="margin:12px 0 0">${[byWhen('before') && byWhen('before') + ' before you move in', byWhen('first') && byWhen('first') + ' in the first year', byWhen('later') && byWhen('later') + ' for someday'].filter(Boolean).join(' · ')}${todo.some(p => p.cost) ? `, about ${money(todo.reduce((s2, p) => s2 + (p.cost || 0), 0))} in all` : ''}.</p>` : '<p class="k" style="margin:12px 0 0">No projects yet. Add them on the house\'s Projects tab; they go into your final report.</p>'}
    <div id="rp-msg"></div></section>` : '';
  return `${subtabs('org', 'firstyear')}${H1('Close and move in', 'Closing day, your projects for the house, a final report of the whole purchase, and your first year.')}
  ${closeCard}
  <div class="g2"><section class="card"><h2 style="font-size:20px;margin-bottom:4px">First-year checklist</h2>${FY.map(([id, t]) => `<div class="task${S.firstyear[id] ? ' done' : ''}"><input type="checkbox" id="fy-${id}" data-fy="${id}"${S.firstyear[id] ? ' checked' : ''}><label for="fy-${id}">${esc(t)}</label></div>`).join('')}</section>
  <section class="col"><div class="card"><h2 style="font-size:20px;margin-bottom:8px">When ${T('pmi', 'mortgage insurance')} could end</h2>${pmiHTML}</div>
  <div class="card"><h2 style="font-size:20px;margin-bottom:8px">Upkeep budget</h2>${h ? `<div class="big" style="font-size:34px">${money(upkeep / 12)}<small style="font:500 15px Inter;color:var(--mute)">/month</small></div><p class="k" style="margin:6px 0 0">A common planning rule: 1% of the price a year (${money(upkeep)}). Older homes often need more.</p>` : '<p style="color:var(--mute)">Add a house to see a budget.</p>'}</div></section></div>
  ${nextCard('That\'s the whole journey. Keep ' + BRAND + ' as your home file: documents, team and dates stay here.', 'home', 'Back to home')}`;
}

// ---------------- Monthly payment (the free calculator, inside the portal) ----------------
// Any price, priced with the buyer's own saved numbers: loan type, rate (or lender's), cash, state taxes and insurance.
function calcResult() {
  const k = S.calc || {}; if (!k.price) return null;
  const h = { id: 'calc', address: '', price: k.price, hoa: k.hoa || 0, tax: k.tax || null, offer: {}, docs: [], repairs: [] };
  return { price: k.price, c: houseCostAt(h, k.downPct != null ? { downPct: k.downPct } : {}) };
}
function calcView() {
  const k = S.calc || {}, lo = S.nums.income && S.nums.cash != null ? afford([0.25, 0.36]) : null;
  const f = (key, l, u, hint, ph) => fieldN('data-calc', key, k[key], l, u, hint, ph);
  return `${subtabs('org', 'calc')}${H1('Monthly payment', 'Try any price. It uses your saved numbers from Money, so the payment and cash to close match what each house will show.')}
  <div class="g2"><section class="card"><div class="stack">
   ${f('price', 'Home price', '$', lo ? `Your comfortable price is ${money(lo.price)}` : 'Any price you\'re curious about', lo ? Math.round(lo.price / 1000).toLocaleString('en-US') + ',000' : '350,000')}
   ${f('downPct', 'Down payment', '%', S.nums.downPct != null ? `Blank uses your plan in Money (${S.nums.downPct}%)` : 'Blank puts your available cash toward it', S.nums.downPct != null ? String(S.nums.downPct) : '')}
   ${f('hoa', 'HOA dues per month', '$', 'Blank if none', '0')}
   ${f('tax', 'Property tax per year', '$', 'Blank uses your state\'s average', '')}
  </div><p class="k" style="margin:14px 0 0">Also used: ${esc(({ conventional: 'Conventional', fha: 'FHA', va: 'VA', usda: 'USDA' })[S.nums.program] || 'Conventional')} loan, ${rateUsed()}% rate, ${money(usableCash())} cash${S.nums.buffer ? `, keeping ${money(S.nums.buffer)} in the bank` : ''}. <button type="button" class="term" data-go="money">Change these in Money</button></p></section>
  <section class="card" id="calc-out" aria-live="polite"></section></div>`;
}
function updateCalc() {
  const out = $('calc-out'); if (!out) return;
  const cr = calcResult();
  if (!cr) { out.innerHTML = `<div class="k">All-in monthly payment</div><div class="big" style="color:var(--mute)">$—</div><p style="color:var(--mute);margin:8px 0 0">Type a price to see it.</p>`; return; }
  const c = cr.c, m = c.monthly, lo = S.nums.income && S.nums.cash != null ? afford([0.25, 0.36]) : null, left = usableCash() - c.cashToClose;
  const row = (a, b) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`;
  out.innerHTML = `<div class="k">All-in monthly payment</div><div class="big">${money(m.total)}</div>
  ${lo ? `<p style="margin:6px 0 12px">${m.total <= lo.monthly + 1 ? `Within your comfortable payment of about ${money(lo.monthly)}.` : `About ${money(m.total - lo.monthly)} over your comfortable payment of ${money(lo.monthly)}.`}</p>` : '<p class="k" style="margin:6px 0 12px">Add your income and cash in Money to see how this fits.</p>'}
  ${row(T('pi', 'Principal and interest'), money(m.principalInterest))}${row(T('tax', 'Property tax'), money(m.propertyTax))}${row(T('insurance', 'Homeowners insurance'), money(m.insurance))}${m.pmi > 0.5 ? row(T('pmi', 'Mortgage insurance'), money(m.pmi)) : ''}${m.hoa ? row('HOA dues', money(m.hoa)) : ''}
  <h3 style="font-size:17px;margin:16px 0 4px">${T('cashtoclose', 'Cash to close')}</h3>
  ${row(T('downpayment', 'Down payment'), money(c.down) + ' · ' + pct(c.downRate))}${row('Closing costs and prepaids', money(c.closingCosts + c.prepaids))}<div class="kv total"><span>Cash to close</span><b>${money(c.cashToClose)}</b></div>
  ${row('Left after closing', `<span class="${left < 0 ? 'late' : ''}">${money(left)}</span>`)}
  <p class="k" style="margin:10px 0 0">Estimates. Taxes and insurance vary by house; your lender's numbers are final.</p>
  <div class="row" style="margin-top:12px"><button type="button" class="btn" data-go="houses">Add a real house</button></div>`;
}
