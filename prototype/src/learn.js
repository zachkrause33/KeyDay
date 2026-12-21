// ---------------- Explainers ----------------
const TOPICS = [
  { id: 'afford', stage: 'ready', title: 'How much house can you afford?', one: 'Your lender\'s maximum and a payment you\'re comfortable with are two different numbers.',
    body: ['Lenders look at your [[dti|debt-to-income ratio]]: your monthly debts plus the new payment, divided by income before taxes. Many cap it in the 43–50% range, but that\'s the most they\'ll lend, not what\'s comfortable.',
      'A comfortable number starts from your own budget: what you take home, what you spend, and what you want to keep saving. ' + BRAND + ' shows both, so you know where the edge is before you talk to a lender.',
      'The payment is more than [[pi|principal and interest]]. Add [[tax|property tax]], [[insurance|insurance]], [[pmi|mortgage insurance]] if you put less than 20% down, and [[hoa|HOA]] dues.'],
    doThis: ['Enter four numbers to see your range', 'Keep an emergency reserve out of your down payment', 'Get pre-approved to learn your real number'], tool: ['money', 'Open Money'], sources: [['Fannie Mae: debt-to-income ratios', 'https://selling-guide.fanniemae.com/sel/b3-6-02/debt-income-ratios']] },
  { id: 'downpayment', stage: 'ready', title: 'Down payment: the 20% myth and where to find help', one: 'Most buyers put down far less than 20%, and many qualify for help they never look up.',
    body: ['Conventional loans can go as low as 3% down when at least one buyer is a first-time buyer, and usually 5% otherwise. [[fha|FHA]] needs 3.5% with a 580+ credit score. [[va|VA]] and [[usda|USDA]] loans can need nothing down.',
      'The trade-off of a small down payment is [[pmi|mortgage insurance]] and a bigger loan. On a conventional loan, mortgage insurance can come off later, at 80% of the original value on request and automatically at 78%.',
      'Every state has a housing finance agency, and many offer down payment or closing cost help as grants or second loans, often with income and price limits. A HUD-approved housing counselor can tell you what you qualify for, usually free or at low cost.'],
    doThis: ['Find your state\'s housing finance agency', 'Talk to a HUD-approved housing counselor', 'Ask each lender which assistance programs they work with'], tool: ['money', 'Try different down payments'], assist: true,
    sources: [['Fannie Mae: 97% loan-to-value options', L.f97], ['HUD Handbook 4000.1 (FHA)', L.hud], ['NCSHA: find a state housing finance agency', L.ncsha], ['CFPB: find a housing counselor', L.counselor], ['CFPB: removing PMI', L.pmi]] },
  { id: 'loantypes', stage: 'preapproval', title: 'Loan types side by side', one: 'Four main loan types; the right one depends on your cash, credit and eligibility.', loanCards: true,
    body: ['Your lender will confirm which you qualify for. The biggest differences are the minimum down payment, mortgage insurance, and how much the seller can put toward your costs.'],
    doThis: ['Ask lenders to quote the same loan type so you can compare', 'If you served in the military, ask about VA eligibility', 'If you\'re buying outside a city, check USDA eligibility'], tool: ['lenders', 'Compare your Loan Estimates'],
    sources: [['Fannie Mae: interested party contributions', L.ipc], ['HUD Handbook 4000.1 (FHA)', L.hud], ['VA Lenders Handbook', L.va], ['USDA guaranteed loan program', L.usda]] },
  { id: 'loanestimate', stage: 'preapproval', title: 'Reading and comparing Loan Estimates', one: 'Every lender uses the same three-page form, so the right numbers are easy to line up.',
    body: ['Apply with two or three lenders within a few days and ask for the same loan type, term and down payment. Each must send a [[le|Loan Estimate]] within three business days.',
      'Page 1 shows the rate, monthly payment and cash to close. Page 2, Section A, lists [[origination|origination charges]], the lender\'s own fees; it\'s the total that matters. [[lendercredit|Lender credits]] are in Section J.',
      'Page 3 has the [[fiveyears|"In 5 years"]] line: total paid in five years and principal paid off. Subtract the second from the first for a fair five-year cost. The [[apr|APR]] folds fees into one rate.',
      'Use the cheapest offer to ask the others to match. Lenders often will.'],
    doThis: ['Enter each Loan Estimate in Lenders', 'Compare origination charges and five-year cost', 'Ask your favorite lender to match the best offer', 'Note when your rate lock expires'], tool: ['lenders', 'Open Lenders'],
    sources: [['CFPB: compare Loan Estimates', L.leCompare], ['CFPB: Loan Estimate explainer', L.le]] },
  { id: 'agreement', stage: 'search', title: 'Buyer agreements: what to check before you sign', one: 'You now sign a written agreement with your agent before touring. Read it like any contract.', agreeList: true,
    body: ['Since August 17, 2024, an agent who uses the MLS must have a signed written agreement with you before touring a home with you, in person or by live video.',
      'The agreement has to state the agent\'s pay in a way you can actually calculate, not "whatever the seller offers." The agent can\'t collect more than that from any source. Commissions aren\'t set by law and are fully negotiable.',
      'You can also negotiate how long it lasts, how to end it, any period after it ends when the agent still earns a fee, and how conflicts like dual agency are handled.'],
    doThis: ['Tick off the checklist below', 'Ask what happens if the seller doesn\'t pay your agent', 'Keep a signed copy in Documents'], tool: ['docs', 'Open Documents'], sources: [['NAR: written buyer agreements 101', L.nar]] },
  { id: 'offer', stage: 'offer', title: 'Making an offer, and the back and forth', one: 'An offer is a price plus terms. Almost every term can be negotiated, and most deals go back and forth a few times.',
    body: ['Your agent writes the offer; you decide what\'s in it. Beyond price: [[earnest|earnest money]], the closing date, any [[credit|seller credit]], costs the seller pays for you, and your [[contingency|contingencies]].',
      '**Who pays for what is negotiable.** You can ask the seller to give a credit toward your closing costs, or to pay specific costs like your share of the [[transfer|transfer tax]], your owner\'s title insurance, HOA dues for the first months, or a home warranty. You can also negotiate the closing date, a rent-back (the seller stays a few days after closing), and which appliances or items stay.',
      '**Seller help has a limit.** It counts against your loan\'s cap: on a conventional loan, 3% of the price under 10% down, 6% at 10–25% down and 9% at 25% or more; FHA and USDA 6%; VA 4%, not counting normal closing costs. It can\'t pay your down payment or more than your closing costs. On a conventional loan, help above the limit is subtracted from the price for the loan, so asking for a lower price is usually better than asking for more. Costs the seller pays by local custom don\'t count toward the cap. Furniture and other non-house items can count as a price concession.',
      '**Counteroffers.** The seller can accept, say no, or counter with a different price or terms. You can accept their counter, counter back, or walk away. Each counter replaces the last one, so keep track of what\'s on the table. Decide your walk-away price before you start.',
      '**Credit or lower price?** For the same amount, a credit lowers the cash you need at closing, and a lower price lowers your monthly payment and often your property tax. ' + BRAND + ' shows both for each house.',
      '**In a bidding war.** An escalation clause raises your offer by a set amount above competing offers, up to a cap you choose. Appraisal gap coverage promises cash if the appraisal comes in low, up to an amount you choose. Both make an offer stronger and both add risk, so set their limits from what you\'d have left after closing.',
      'Contingencies are your exits: inspection, appraisal, financing and, for move-up buyers, selling your home. Dropping one can win a deal, but you take on that risk yourself.'],
    doThis: ['Fill in the Offer tab for the house', 'Compare a credit with a lower price', 'Write down your walk-away price', 'Log each counteroffer as it comes in'], tool: ['houses', 'Open Houses'],
    sources: [['Fannie Mae: interested party contributions', L.ipc], ['HUD Handbook 4000.1 (FHA)', L.hud], ['VA Lenders Handbook', L.va], ['USDA guaranteed loan program', L.usda], ['Freddie Mac: escalation clauses', 'https://myhome.freddiemac.com/blog/homeownership/20210707-offer-escalation-clause'], ['Chase: appraisal gap coverage', 'https://www.chase.com/personal/mortgage/education/buying-a-home/appraisal-gap-what-it-means']] },
  { id: 'selling', stage: 'search', title: 'Buying while you sell your current home', one: 'Move-up buyers have to line up two closings. There are four common ways to do it.',
    body: ['**Sell first.** Clean and low risk, but you may need a place to live in between, or a rent-back from your buyer.',
      '**Make a [[contingent|contingent offer]].** You only buy if yours sells. Safer for you, weaker to sellers. Buyers unable to sell were blamed for about 21% of canceled deals in one agent survey.',
      '**Buy first with a [[bridge|bridge loan]] or [[heloc|HELOC]].** You borrow against your current home for the down payment. Your lender has to count both payments, and you carry both until it sells.',
      '**Time both closings for the same day.** Possible, but the margin for delay is thin.'],
    doThis: ['Estimate what you\'d walk away with from your sale', 'Ask your lender whether you qualify carrying both payments', 'Ask your agent how contingent offers do in your market'], tool: ['selling', 'Open Selling your home'],
    sources: [['Redfin: how often contingent offers fall through', L.redfin]] },
  { id: 'inspection', stage: 'contract', title: 'Inspections and repairs', one: 'The report will be long and alarming. Sort it before you react.',
    body: ['Book the [[inspection|inspection]] as soon as the contract is signed; your inspection window is short. Go if you can, and ask questions.',
      'Sort findings into three piles: safety (wiring, gas, structure, water), big-ticket (roof, furnace, foundation, sewer line), and minor. Negotiate on the first two.',
      'You can ask the seller to fix things, give a credit, or lower the price. A lower price or a credit lets you choose who does the work. Credits still have to fit your loan\'s limit, and some lenders need certain repairs done before closing.',
      'Inspection issues were blamed for about 70% of canceled deals in one agent survey. Get specialist quotes for anything big before your deadline.'],
    doThis: ['Paste the report into Ask ' + BRAND + ' to sort it', 'Get bids for big-ticket items before your deadline', 'Decide repair, credit or price for each item'], tool: ['ask', 'Explain my report'], sources: [['Redfin: why deals fall through', L.redfin]] },
  { id: 'appraisal', stage: 'contract', title: 'The appraisal, and what if it comes in low', one: 'The lender lends on the lower of the price and the appraised value.',
    body: ['Your lender orders an [[appraisal|appraisal]] after you\'re under contract. If it comes in at or above your price, nothing changes.',
      'If it\'s low, that\'s an [[appraisalgap|appraisal gap]]. You can pay the difference in cash, ask the seller to drop the price, split it, challenge the appraisal with better comparable sales, or walk away if you kept an appraisal contingency.'],
    doThis: ['Know your appraisal deadline', 'Decide in advance how much of a gap you could cover', 'Ask your agent for recent comparable sales'], tool: ['deadlines', 'Open Deadlines'], sources: [] },
  { id: 'closing', stage: 'close', title: 'Closing day and your Closing Disclosure', one: 'Three business days to review the final numbers, and one rule about wiring money.',
    body: ['You must receive your [[cd|Closing Disclosure]] at least three business days before closing. For this rule, business days include Saturdays but not Sundays or federal holidays.',
      'Compare it with your [[le|Loan Estimate]]: rate, monthly payment, cash to close and Section A. Ask about every difference.',
      'A new three-day wait starts only if the APR becomes inaccurate, the loan product changes (fixed to adjustable, say) or a prepayment penalty is added. Most other fixes can happen at closing.',
      'Wire fraud targets this exact moment. Never act on wiring instructions from an email or text. Call your title company at a number you found yourself. If money went to the wrong place, call your bank immediately and report it at ic3.gov.'],
    doThis: ['Check your Closing Disclosure date in Deadlines', 'Confirm wiring instructions by phone', 'Bring ID and anything the title company asks for', 'Do the final walkthrough'], tool: ['deadlines', 'Open Deadlines'],
    sources: [['CFPB: TILA-RESPA disclosure FAQs', L.trid], ['CFPB: Know Before You Owe', L.kbyo], ['FBI Internet Crime Complaint Center', L.ic3]] },
  { id: 'firstyear', stage: 'close', title: 'Your first year in the home', one: 'Owning has its own calendar: taxes, insurance, upkeep and mortgage insurance.',
    body: ['Keep your closing documents together. You\'ll want them for taxes, refinancing and selling.',
      'Your [[escrow|escrow account]] is reviewed every year, and your payment can change if taxes or insurance go up. Check whether your area offers a [[homestead|homestead exemption]] or other property tax relief; you usually have to apply.',
      'Budget for upkeep. A common planning rule is 1% of the price a year, more for older homes.',
      'On a conventional loan, you can ask to drop [[pmi|mortgage insurance]] once you reach 80% of the original value, and it ends automatically at 78%.'],
    doThis: ['See when mortgage insurance could end', 'Set an upkeep budget', 'Re-shop insurance before renewal'], tool: ['firstyear', 'Open First year'], sources: [['CFPB: removing PMI', L.pmi]] }
];
const topicById = id => TOPICS.find(t => t.id === id);
const AGREE = [['pay', 'Says exactly how much or what percentage the agent is paid, or how it\'s calculated'], ['notopen', 'Pay isn\'t open-ended, like "whatever the seller offers"'], ['cap', 'Says the agent can\'t collect more than that from any source'], ['negot', 'Says commissions aren\'t set by law and are negotiable'], ['term', 'Shows how long it lasts and how to end it'], ['tail', 'Shows any period after it ends when you\'d still owe a fee'], ['dual', 'Explains what happens if the agent also represents the seller'], ['scope', 'Lists the services you\'ll get']];
const LOANS = [
  ['Conventional', [['Down payment', '3% (a first-time buyer on the loan) or 5%'], ['Mortgage insurance', 'Under 20% down; can come off later'], ['Seller credit limit', '3%, 6% or 9% by down payment'], ['Good fit', 'Solid credit, 5–20% down']]],
  ['FHA', [['Down payment', '3.5% with 580+ credit; 10% with 500–579'], ['Mortgage insurance', 'On every loan'], ['Seller credit limit', '6%'], ['Good fit', 'Lower credit scores or small savings']]],
  ['VA', [['Down payment', 'Can be 0%'], ['Mortgage insurance', 'None monthly; a funding fee instead'], ['Seller credit limit', '4%, plus normal closing costs'], ['Good fit', 'Eligible veterans and service members']]],
  ['USDA', [['Down payment', 'Can be 0%'], ['Mortgage insurance', 'Guarantee fees instead'], ['Seller credit limit', '6%'], ['Good fit', 'Eligible rural areas and incomes']]]
];
let topicOpen = null;

const subtabs = (group, cur) => {
  if (group === 'org') return `<button type="button" class="btn sm back" data-go="file">← My file</button>`;
  const items = [['roadmap', 'Steps'], ['topics', 'Explainers'], ['words', 'Glossary']];
  return `<div class="seg big" role="tablist" aria-label="Guide sections">${items.map(([id, l]) => `<button type="button" role="tab" data-go="${id}" aria-selected="${cur === id}" class="${cur === id ? 'on' : ''}">${l}</button>`).join('')}</div>`;
};

function trackHTML(sel) {
  const cur = stageIdx(S.stage);
  return `<div class="track" role="group" aria-label="Stages">${STAGES.map((st, i) => {
    const state = i < cur ? 'done' : i === cur ? 'now' : 'later';
    const dot = state === 'done' ? `<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="14" fill="var(--acc)"/><path d="M9.5 15.5l3.5 3.5 7.5-8" fill="none" stroke="var(--on-acc)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
      : `<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13" fill="${state === 'now' ? 'var(--soft)' : 'var(--card)'}" stroke="${state === 'now' ? 'var(--acc)' : 'var(--line)'}" stroke-width="2.5"/><text x="15" y="20" text-anchor="middle" font-size="14" font-weight="700" fill="${state === 'now' ? 'var(--acc)' : 'var(--mute)'}" font-family="Inter,sans-serif">${i + 1}</text></svg>`;
    return `<button type="button" class="stg${i === sel ? ' sel' : ''}" data-stage="${st.id}" aria-pressed="${i === sel}"><span class="stg-dot">${dot}</span><span class="stg-l">${st.name}${state === 'now' ? '<em>You are here</em>' : ''}</span></button>`;
  }).join('')}</div>`;
}
const TOOLNAME = { money: 'Open Money', houses: 'Open Houses', compare: 'Compare houses', ask: 'Ask ' + BRAND + '', lenders: 'Open Lenders', team: 'Open Team', deadlines: 'Open Deadlines', docs: 'Open Documents', firstyear: 'Open First year', selling: 'Open Selling' };
const toolBtn = tool => !tool ? '' : tool.startsWith('topic:') ? `<button type="button" class="linkbtn" data-topic="${tool.slice(6)}">Show me how ›</button>` : `<button type="button" class="linkbtn" data-go="${tool}">${TOOLNAME[tool]} ›</button>`;

function roadmap() {
  const cur = stageIdx(S.stage), sel = stageIdx(S.viewStage || S.stage), s = STAGES[sel];
  const doneN = s.tasks.filter(t => S.done[t[0]]).length;
  return `${H1('Guide', LINE_JOURNEY + ' Six stages from getting ready to getting your keys. Tap a stage to look ahead.')}${subtabs('learn', 'roadmap')}
  ${trackHTML(sel)}
  <div class="g2">
  <section class="card">
    <div class="k">Stage ${sel + 1} of 6${sel === cur ? ' · you are here' : sel < cur ? ' · done' : ' · coming up'}</div>
    <h2 style="font-size:28px;margin:4px 0 10px">${s.name}</h2>
    <p style="margin:0 0 12px;font-size:16px">${linkTerms(s.about)}</p>
    ${timeHTML(s.id)}
    <div class="note ${s.note.kind}"><b>${esc(s.note.title)}</b>${linkTerms(s.note.text)}</div>
    <div class="row" style="justify-content:space-between"><h3 style="font-size:18px">Your tasks</h3><span class="k">${doneN} of ${s.tasks.length} done</span></div>
    <div style="margin-top:8px">${s.tasks.map(([id, t, tool]) => `<div class="task${S.done[id] ? ' done' : ''}"><input type="checkbox" id="t-${id}" data-task="${id}"${S.done[id] ? ' checked' : ''}><label for="t-${id}">${esc(t)}</label>${toolBtn(tool)}</div>`).join('')}</div>
    <div class="row" style="margin-top:16px">${sel === cur && cur < 5 ? `<button type="button" class="btn pri" data-advance="1">Done with this stage: go to ${STAGES[cur + 1].name}</button>` : ''}${sel !== cur ? `<button type="button" class="btn" data-stage="${STAGES[cur].id}">Back to where you are</button>` : ''}${sel === cur && cur > 0 ? `<button type="button" class="btn" data-back="1">I'm actually still in ${STAGES[cur - 1].name}</button>` : ''}</div>
  </section>
  <section class="card"><h3 style="font-size:18px;margin-bottom:8px">Learn this stage</h3>${s.topics.map(id => `<button type="button" class="linkrow" data-topic="${id}"><span><b>${esc(topicById(id).title)}</b><small>${esc(topicById(id).one)}</small></span><span aria-hidden="true">›</span></button>`).join('')}
    <details class="qs"><summary>Who's involved</summary><div class="row" style="margin-top:6px">${s.who.map(w => `<span class="chip">${esc(w)}</span>`).join('')}</div></details>
    ${s.qs.map(([to, list]) => `<details class="qs"><summary>Questions for ${esc(to.charAt(0).toLowerCase() + to.slice(1))}</summary><ul>${list.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>`).join('')}
  </section></div>
  }`;
}

function topicsView() {
  if (topicOpen) return topicDetail(topicById(topicOpen));
  return `${H1('Guide', 'Short, plain-English guides to the parts that confuse people most.')}${subtabs('learn', 'topics')}
  ${STAGES.map(st => { const ts = TOPICS.filter(t => t.stage === st.id); return ts.length ? `<h2 class="sec">${esc(st.name)}</h2><div class="grid2">${ts.map(t => `<button type="button" class="card tcard" data-topic="${t.id}"><b style="font:600 18px Fraunces,Inter,sans-serif">${esc(t.title)}</b><span style="color:var(--mute);font-size:15px">${esc(t.one)}</span></button>`).join('')}</div>` : ''; }).join('')}
  `;
}
function para(p) { return linkTerms(p).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); }
function topicDetail(t) {
  if (!t) { topicOpen = null; return topicsView(); }
  const extra = (t.loanCards ? `<div class="grid2" style="margin:16px 0">${LOANS.map(([n, rows]) => `<div class="card" style="padding:16px"><h3 style="font-size:19px;margin-bottom:6px">${n}</h3>${rows.map(([k, v]) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`).join('')}</div>`).join('')}</div>` : '')
    + (t.agreeList ? `<div class="card" style="margin:16px 0"><h3 style="font-size:18px;margin-bottom:4px">Check your agreement</h3><p class="k" style="margin:0 0 6px">Tick each one you can find in the agreement. Ask your agent about anything missing.</p>${AGREE.map(([id, l]) => `<div class="task${S.agreeCheck[id] ? ' done' : ''}"><input type="checkbox" id="ag-${id}" data-agree="${id}"${S.agreeCheck[id] ? ' checked' : ''}><label for="ag-${id}">${esc(l)}</label></div>`).join('')}<p class="k" style="margin:10px 0 0">${AGREE.filter(a => S.agreeCheck[a[0]]).length} of ${AGREE.length} found</p></div>` : '')
    + (t.assist ? `<div class="card" style="margin:16px 0"><h3 style="font-size:18px;margin-bottom:8px">Find help where you're buying</h3><label class="f">Your state<select data-prof="state"><option value="">Choose a state</option>${STATES.map(s => `<option${S.profile.state === s ? ' selected' : ''}>${s}</option>`).join('')}</select></label><p style="margin:12px 0 0;font-size:15px">${S.profile.state ? `Look up ${esc(S.profile.state)}'s housing finance agency in the ` : 'Every state\'s housing finance agency is listed in the '}${ext(L.ncsha, 'NCSHA directory')}. To talk it through, ${ext(L.counselor, 'find a HUD-approved housing counselor')} near you or call HUD at 800-569-4287.</p></div>` : '');
  return `<button type="button" class="btn sm back" data-topic="">← All explainers</button>
  <div class="k">${esc(STAGES[stageIdx(t.stage)].name)}</div><h1 style="font-size:clamp(26px,4vw,36px);margin:4px 0 8px">${esc(t.title)}</h1>
  <p style="font-size:18px;margin:0 0 16px">${esc(t.one)}</p>
  <div class="g2"><section class="card prose">${t.body.map(p => `<p>${para(p)}</p>`).join('')}${extra}
  ${t.sources.length ? `<p class="k" style="margin-top:14px">Sources: ${t.sources.map(([l, u]) => ext(u, l)).join(' · ')}</p>` : ''}</section>
  <section class="col"><div class="card"><h3 style="font-size:18px;margin-bottom:6px">Do this</h3><ol style="margin:0;padding-left:20px">${t.doThis.map(d => `<li style="margin:6px 0">${esc(d)}</li>`).join('')}</ol>${t.tool ? `<button type="button" class="btn pri" data-go="${t.tool[0]}" style="margin-top:12px">${esc(t.tool[1])}</button>` : ''}</div>
  <div class="card"><h3 style="font-size:18px;margin-bottom:6px">Still unsure?</h3><p style="margin:0 0 12px;color:var(--mute);font-size:15px">Ask in your own words. ${BRAND} explains, and tells you who can confirm it.</p><button type="button" class="btn" data-go="ask">Ask ${BRAND}</button></div></section></div>`;
}

function words() {
  const roles = {}; STAGES.forEach(s => s.qs.forEach(([to, list]) => { (roles[to] = roles[to] || []).push(...list); }));
  return `${H1('Guide', 'Plain-English definitions and the questions worth asking.')}${subtabs('learn', 'words')}
  <div class="g2">
  <section class="card"><h2 style="font-size:20px;margin-bottom:10px">Words you'll hear</h2><label class="f" style="margin-bottom:8px"><span class="in"><input type="search" id="g-q" placeholder="Search terms, like escrow or PMI" aria-label="Search terms"></span></label>
  <div id="g-list">${Object.entries(G).sort((a, b) => a[1][0].localeCompare(b[1][0])).map(([k, [t, d]]) => `<div class="gl" data-txt="${esc((t + ' ' + d).toLowerCase())}" style="padding:12px 0;border-top:1px solid var(--line)"><b>${esc(t)}</b><div style="font-size:15px;color:var(--mute)">${esc(d)}</div></div>`).join('')}</div></section>
  <section class="col"><div class="card"><h2 style="font-size:20px;margin-bottom:4px">Questions to ask</h2>${Object.entries(roles).map(([to, list]) => `<details class="qs"><summary>${esc(to)}</summary><ul>${list.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>`).join('')}</div>
  <div class="card" style="background:var(--stopsoft);color:var(--stop);border-color:transparent"><h2 style="font-size:20px;margin-bottom:8px">Protect your closing money</h2><ol style="margin:0;padding-left:20px;font-size:15px"><li>Never act on wiring instructions from email or text alone.</li><li>Call your title company at a number you found yourself.</li><li>If money went to the wrong place, call your bank right away and report it at ic3.gov.</li></ol></div></section></div>`;
}
