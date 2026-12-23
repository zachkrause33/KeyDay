// ================= Public website: free tools, guide, pricing, sign in =================
// The website is free and saves nothing. The portal (first house free, then a pass) saves everything for one purchase.
let mode = 'site', route = '', routeArg = '';
const MAX_PROJECTS = 1; // one purchase per account; prices and passes live in plans.js
const FROM_PRICE = Math.min(...PASSES.map(p => p.price));
const LOGO = '<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><path d="M2.5 14.5L10 8l7.5 6.5V24h-15z" fill="var(--acc)"/><circle cx="10" cy="17" r="2.3" fill="var(--card)"/><path d="M10 18.5v2.8" stroke="var(--card)" stroke-width="2" stroke-linecap="round"/><path d="M17.5 16.5h12v3h-1.8V23h-2.6v-3.5h-1.5V22h-2.6v-2.5h-3.5z" fill="var(--brass)"/></svg>';
const SITE_ROUTES = ['', 'tools', 'afford', 'payment', 'equity', 'trends', 'guide', 'explainers', 'topic', 'glossary', 'pricing', 'privacy', 'terms'];

// ---------- Free-tool numbers: kept only for this browser tab, never saved to an account ----------
const WKEY = 'keyday-free-v1';
const WDEF = { income: null, car: null, student: null, cards: null, otherDebt: null, checking: null, savings: null, invest: null, retire: null, countRetire: false, gift: null, cushion: 5000,
  own: 'no', ownPlan: 'sell', homeValue: null, homeBal: null, homePay: null, sellState: '', listPct: 2.76, buyerPct: 2.70, payBuyer: true, transfer: 1,
  titleWho: 'unsure', settle: 1000, attorney: 0, hoaFee: 0, credits: 1, prep: 1500, state: '', buyTransfer: 1, loanTax: 0,
  program: 'conventional', rate: 7.25, taxRate: 1.25, insMo: 150, score: 700, firstTime: true, closing: 3,
  price: 400000, downPct: 10, downMode: 'pct', downAmt: null, term: 30, insYear: 1800, hoa: 0 };
let W;
try { W = { ...WDEF, ...(JSON.parse(sessionStorage.getItem(WKEY)) || {}) }; } catch (e) { W = { ...WDEF }; }
const saveW = () => { try { sessionStorage.setItem(WKEY, JSON.stringify(W)); } catch (e) {} };
const n0 = x => Number(x) || 0;
const wDebts = () => n0(W.car) + n0(W.student) + n0(W.cards) + n0(W.otherDebt) + (W.own === 'yes' && W.ownPlan === 'keep' ? n0(W.homePay) : 0);
// Selling costs, line by line. Owner's title is about 0.5% of the price where the seller buys it (counted unless the buyer pays).
function wSellCosts(price) {
  const p = n0(price), pct = x => p * n0(x) / 100;
  const r = { listing: pct(W.listPct), buyerAgent: W.payBuyer ? pct(W.buyerPct) : 0, transferTax: pct(W.transfer), title: W.titleWho === 'buyer' ? 0 : p * 0.005,
    settle: n0(W.settle), attorney: n0(W.attorney), hoaFee: n0(W.hoaFee), credits: pct(W.credits), prep: n0(W.prep) };
  r.commissionRate = (n0(W.listPct) + (W.payBuyer ? n0(W.buyerPct) : 0)) / 100;
  r.other = r.title + r.settle + r.attorney + r.hoaFee + r.credits + r.prep;
  r.total = r.listing + r.buyerAgent + r.transferTax + r.other;
  return r;
}
function wSaleAt(value) {
  const k = wSellCosts(value);
  return { ...C.saleProceeds({ valueToday: n0(value), balanceToday: n0(W.homeBal), monthsUntilSale: 0, commissionRate: k.commissionRate, sellerTransferTaxRate: n0(W.transfer) / 100, otherSellingCosts: k.other }), parts: k };
}
function wSale() {
  if (W.own !== 'yes' || W.ownPlan !== 'sell' || !W.homeValue) return null;
  return wSaleAt(W.homeValue);
}
function wSetSellState(c) {
  W.sellState = c; if (!STATE_DATA[c]) { saveW(); return; }
  Object.assign(W, sellDefaults(c, n0(W.homeValue) || 400000)); saveW();
}
function wCash() {
  const sale = wSale(), accounts = n0(W.checking) + n0(W.savings) + n0(W.invest), retire = W.countRetire ? n0(W.retire) : 0, gift = n0(W.gift), equity = sale ? Math.max(0, sale.net) : 0;
  return { accounts, retire, gift, equity, total: accounts + retire + gift + equity };
}
function wAfford(limits) {
  return C.affordability({ program: W.program, firstTime: !!W.firstTime, score: n0(W.score), rate: n0(W.rate) / 100, termYears: 30, propertyTaxRate: n0(W.taxRate) / 100, insuranceMonthly: n0(W.insMo), hoaMonthly: 0,
    closingCostRate: n0(W.closing) / 100, movingBuffer: n0(W.cushion), cashForPurchase: wCash().total, grossMonthlyIncome: n0(W.income) / 12,
    housingRatioLimit: limits[0], debtRatioLimit: limits[1], monthlyDebts: wDebts(), takeHomeMonthly: 1e9, monthlySpending: 0, monthlyCushion: 0 });
}
// The down payment, typed as a percent or in dollars.
const wDownIs = d => { const p = n0(W.price); if (!p) return W.downMode === 'usd' ? 'The dollar amount you plan to put down.' : 'Percent of the price.'; const dd = d == null ? wDown(p) : d; return W.downMode === 'usd' ? (W.downAmt ? `That's ${(dd / p * 100).toFixed(1)}% of the price.` : 'The dollar amount you plan to put down.') : `That's ${money(dd)}.`; };
const wDown = price => W.downMode === 'usd' ? Math.min(n0(W.downAmt), price) : price * n0(W.downPct) / 100;
function wPayment() {
  const price = n0(W.price), down = wDown(price);
  return C.houseCost({ price, annualTax: price * n0(W.taxRate) / 100, insuranceYear: n0(W.insYear), hoaMonthly: n0(W.hoa), sellerCredit: 0 },
    { program: W.program, firstTime: !!W.firstTime, score: n0(W.score), cash: down, cashCovers: 'down payment only', rate: n0(W.rate) / 100, pointsRate: 0, termYears: n0(W.term) || 30,
      fixedFees: DEFAULT_FEES, ownerTitleRate: PLAN.ownerTitle, buyerTransferTaxRate: n0(W.buyTransfer) / 100, loanTaxRate: n0(W.loanTax) / 100, insurancePrepaidMonths: PLAN.insPre, taxDueMonths: 0, insuranceEscrowMonths: PLAN.insEsc,
      taxEscrowMonths: PLAN.taxEsc, aggregateAdjustmentMonths: 0, perDiemDays: PLAN.perDiem, daysPerYear: 360, grossMonthlyIncome: n0(W.income) / 12, monthlyDebts: wDebts(), housingRatioLimit: 0.28, debtRatioLimit: 0.43 });
}
const hasFree = () => !!(W.income || W.checking || W.savings || W.homeValue);
// When someone unlocks the portal, carry the free-tool numbers into their first project.
function applyFree(st) {
  if (!hasFree()) return;
  const c = wCash(), sale = wSale(), N = st.nums;
  Object.assign(N, { income: W.income, debts: wDebts() || null, cash: c.accounts + c.retire + c.gift || null, buffer: n0(W.cushion), program: W.program, rate: W.rate, taxRate: W.taxRate, insMo: W.insMo, score: n0(W.score), firstTime: !!W.firstTime, closing: W.closing });
  if (W.state && STATE_DATA[W.state]) { st.profile.state = W.state; N.autoAssume = !W.customAssume; }
  if (sale) { st.profile.selling = true; N.saleNet = Math.round(sale.net); Object.assign(st.sale, { value: W.homeValue, balance: W.homeBal, commission: Math.round(sale.parts.commissionRate * 10000) / 100, transfer: W.transfer, other: Math.round(sale.parts.other), months: 0 }); }
}

// ---------- Routing ----------
function siteGo(r, opts) {
  r = r == null ? '' : String(r);
  const [a, b] = r.split('/');
  if (a === 'demo') { startDemo(); return; }
  if (a === 'signin') { mode = 'site'; route = route || ''; render(); signInDlg(); return; }
  if (a === 'portal') { if (canPortal()) { go('home'); return; } siteGo('signin'); return; }
  mode = 'site'; route = SITE_ROUTES.includes(a) ? a : ''; routeArg = b || '';
  try { history.replaceState(null, '', '#/' + (route + (routeArg ? '/' + routeArg : ''))); } catch (e) {}
  render(); if (!(opts && opts.keepScroll)) window.scrollTo(0, 0);
  if (opts && opts.focus) $('main').focus({ preventScroll: true });
}
function startDemo() {
  endTour(); mode = 'portal'; S = sampleAt('offer'); S.demo = true; finishSample(); view = 'home';
  try { history.replaceState(null, '', '#/demo'); } catch (e) {}
  render(); window.scrollTo(0, 0); startTour(false);
}
function exitDemo(to) {
  endTour(); S = A.active ? loadProject(A.active) : normalize(null); siteGo(to || '');
}

// ---------- Header and footer ----------
function drawSiteHead() {
  const h = $('site-head'); if (!h) return;
  if (mode !== 'site') { h.innerHTML = ''; return; }
  const link = (r, l) => `<button type="button" class="sh-l" data-site="${r}"${(route === r || (r === 'guide' && ['explainers', 'topic', 'glossary'].includes(route)) || (r === 'tools' && ['afford', 'payment', 'equity', 'trends'].includes(route))) ? ' aria-current="page"' : ''}>${l}</button>`;
  const right = canPortal() ? `<button type="button" class="btn pri sm" data-site="portal">Open my portal</button>` : `<button type="button" class="sh-l hide-phone" data-site="signin">Sign in</button><button type="button" class="btn pri sm" data-site="afford">Try it free</button>`;
  h.innerHTML = `<div class="sh-in"><button type="button" class="brand sh-brand" data-site="" aria-label="${BRAND} home">${LOGO}<span>${BRAND}</span></button>
   <nav class="sh-links" aria-label="Website">${link('tools', 'Calculators')}${link('guide', 'Guide')}${link('pricing', 'Pricing')}<button type="button" class="sh-l" data-site="demo">See the portal</button>${canPortal() ? '' : '<button type="button" class="sh-l show-phone-inline" data-site="signin">Sign in</button>'}</nav>
   <div class="sh-r">${right}</div></div>`;
}
const siteFoot = () => `<footer class="sf"><div class="sf-in"><div><div class="brand" style="padding:0 0 8px">${LOGO}<span>${BRAND}</span></div><p class="k" style="margin:0;max-width:420px">${TAGLINE} Estimates are for planning only: your lender sets your actual rate, costs and approval. ${BRAND} is not a lender, mortgage broker or real estate brokerage, and no one pays us to send you anywhere.</p></div>
  <div class="sf-links"><b>Free</b><button type="button" class="term" data-site="afford">What can I afford?</button><button type="button" class="term" data-site="payment">Monthly payment</button><button type="button" class="term" data-site="trends">Home price trends</button><button type="button" class="term" data-site="equity">Your home's equity</button><button type="button" class="term" data-site="guide">Step-by-step guide</button></div>
  <div class="sf-links"><b>Portal</b><button type="button" class="term" data-site="demo">Tour the sample</button><button type="button" class="term" data-site="pricing">Pricing</button><button type="button" class="term" data-site="${canPortal() ? 'portal' : 'signin'}">${canPortal() ? 'Open my portal' : 'Sign in'}</button><button type="button" class="term" data-site="privacy">Privacy</button><button type="button" class="term" data-site="terms">Terms of use</button></div></div>
  <p class="k" style="text-align:center;margin:18px 0 0">${SB.on ? 'Early access · Passes open soon' : 'Prototype · Accounts and payments are simulated in this browser'}</p></footer>`;

function siteView() {
  const r = { '': siteHome, tools: toolsPage, afford: affordPage, payment: paymentPage, equity: equityPage, guide: guideSteps, explainers: () => topicsView(), glossary: () => words(), pricing: pricingPage, privacy: privacyPage, terms: termsPage, trends: trendsPage,
    topic: () => { const t = topicById(routeArg); return t ? topicDetail(t) : topicsView(); } }[route] || siteHome;
  const mine = { afford: ['money', 'What you can afford'], payment: ['calc', 'Monthly payment'], equity: ['selling', 'Selling your home'] }[route];
  const note = mine && canPortal() && !S.demo ? `<div class="fd info" style="margin:0 0 16px"><span><b>Your saved numbers are in your portal</b>This free page is for trying numbers. The ones every house uses are in My file → Your numbers.</span><button type="button" data-go="${mine[0]}">Open ${mine[1]}</button></div>` : '';
  return note + r() + siteFoot();
}
function afterSite() {
  if (route === 'afford') updateAfford();
  if (route === 'payment') updatePayment();
  if (route === 'equity') updateEquity();
}

// ---------- Home ----------
const TOOLS = [['afford', 'money', 'What can I afford?', 'Income, debts, savings and the equity in a home you own, turned into a comfortable price and an all-in monthly payment.'],
  ['payment', 'houses', 'Monthly payment', 'Pick a price and down payment. See principal, interest, taxes, insurance and mortgage insurance, plus cash to close.'],
  ['equity', 'selling', 'Your home\'s equity', 'What you\'d walk away with if you sell: price minus your loan, agent pay, transfer tax and other costs.'],
  ['trends', 'money', 'Home price trends', 'How home values and the pace of sales are moving in your state, from public data updated monthly.'],
  ['guide', 'learn', 'Step-by-step guide', 'Six stages from getting ready to getting your keys, 11 plain-English explainers and a glossary.']];
const toolCards = () => `<div class="tgrid">${TOOLS.map(([r, ic, t, d]) => `<button type="button" class="card tool" data-site="${r}"><svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">${ICONS[ic]}</svg><b>${t}</b><span>${d}</span><em>${r === 'guide' ? 'Read the guide' : r === 'trends' ? 'See the trends' : 'Open calculator'} ›</em></button>`).join('')}</div>`;
const PORTAL_FEATS = [['houses', 'Every house, fully priced', 'Monthly payment and cash to close for each house, side by side, plus a Word or PowerPoint tour packet to take along.'],
  ['money', 'Offers and counteroffers', 'Seller credits, who pays what, escalation and appraisal gaps, with a check against your loan\'s limits.'],
  ['docs', 'Upload and understand', 'Upload a Loan Estimate, inspection or contract. ' + BRAND + ' explains it and fills in your tools.'],
  ['deadlines', 'Never miss a date', 'Contract deadlines, lender comparisons, your team and your documents in one place.'],
  ['org', 'Your whole purchase in one place', 'Houses, numbers, documents, team and dates for your purchase, kept together in your account.'],
  ['ask', 'Ask about your purchase', 'Questions answered with your own numbers in view, with who to confirm it with.']];
function siteHome() {
  return `<section class="hero site-hero"><div><div class="kicker">Free calculators · plain-English guide · portal from $${FROM_PRICE}</div>
  <h1 class="display">${TAGLINE}</h1>
  <p class="lede"><b>${TAGLINE_2}</b> Start free: see what you can afford, what a payment really costs and what your home could sell for. Ready to buy? Your first house in the portal is free, with its true monthly cost, cash to close and every deadline in one place.</p>
  <div class="row"><button type="button" class="btn pri" data-site="afford">What can I afford? It's free</button><button type="button" class="btn" data-site="demo">Tour the portal (1 minute)</button></div>
  <p class="k" style="margin-top:12px">No sign-up, no documents and no bank logins for the free tools.</p></div>${previewMock()}</section>

  <section class="sec-block"><div class="sec-head"><span class="pill">Free</span><h2>Just starting out? Start here.</h2><p>${LINE_KEYNUMS} Use these as often as you like. Nothing is saved, and nothing is asked of you.</p></div>${toolCards()}</section>

  <section class="sec-block"><div class="sec-head"><span class="pill brass">Portal · first house free</span><h2>Buying now? Keep it all in one place.</h2><p>${LINE_JOURNEY} The portal is where your purchase lives once you're really doing it. Try it free on your first house; passes start at $${FROM_PRICE}.</p></div>
  <div class="portal-split"><div class="feat-grid">${PORTAL_FEATS.map(([ic, t, d]) => `<div class="feat"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${ICONS[ic]}</svg><div><b>${t}</b><span>${d}</span></div></div>`).join('')}</div>
  ${priceCard(true)}</div></section>

  <section class="sec-block"><div class="sec-head"><h2>How ${BRAND} works</h2></div><div class="how">${[['Explore free', 'Use the calculators and the guide to figure out what you can do. No account needed.'], ['Try it on one house, free', 'Make a free account and run your first house through the portal. Your calculator numbers come with you.'], ['Choose a pass when you\'re ready', 'Houses, offers, lenders, deadlines and documents, saved and organized, for ' + PASSES.map(p => p.months).join(', ').replace(/, (\d+)$/, ' or $1') + ' months.']].map(([t, d], i) => `<div class="card"><span class="hownum">${i + 1}</span><h3 style="font-size:19px;margin:8px 0 4px">${t}</h3><p style="margin:0;color:var(--mute);font-size:15px">${d}</p></div>`).join('')}</div></section>

  <section class="sec-block"><button type="button" class="video" data-site="demo" aria-label="Watch how the portal works: start the guided tour"><span class="play" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span><span><b>See how the portal works</b><small>Short how-to videos are coming. For now, take the 1-minute guided tour with a sample buyer.</small></span></button></section>

  <section class="sec-block trust">${[['Never asks for bank logins or statements', 'You type in totals. That\'s it.'], ['Never sells your data', 'No ads, no lead lists, no selling your name to lenders.'], ['On your side', 'We\'re not a lender or agent, and no one pays us to steer you.']].map(([t, d]) => `<div><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 12l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><b>${t}</b><span>${d}</span></div>`).join('')}</section>

  <section class="sec-block"><div class="sec-head"><h2>Questions</h2></div>${faqHTML(FAQ.slice(0, 5))}</section>`;
}
const FAQ = [['Is ' + BRAND + ' a lender or a real estate agent?', 'No. ' + BRAND + ' helps you understand and organize your purchase. Your lender sets your real rate, costs and approval, and your agent handles listings, showings and negotiating. ' + BRAND + ' helps you ask better questions and keep track of everything.'],
  ['What do I get for free?', 'All the calculators and the full guide, as often as you like, with no account. With a free account you can also run your first house through the portal, including a public records check, 3 document reads and 3 questions.'],
  ['How do passes work?', 'Choose 1 month ($' + passById('m1').price + '), 3 months ($' + passById('m3').price + ') or 6 months ($' + passById('m6').price + '). Each is one payment. At checkout you choose whether it renews; it\'s off unless you turn it on, and we email you before it ends either way.'],
  ['What are AI credits?', 'Reading a document, checking public records and answering questions use AI, so each pass includes AI credits: ' + PASSES.map(p => p.credits + ' with ' + p.label).join(', ') + '. A question uses ' + AI_COST.question + ', a document ' + AI_COST.document + ' and a records check ' + AI_COST.records + '. Calculations, cost sheets and exports never use credits, and anything you start always finishes. Need more? Add ' + CREDIT_PACKS.map(k => k.credits + ' for $' + k.price).join(' or ') + ', one payment that lasts until your pass ends.'],
  ['What happens when my pass ends?', 'Your file becomes read-only and you can download everything. If you\'re still searching, you can buy another pass.'],
  ['Is my information safe?', 'The calculators never ask for documents, account numbers or logins, only totals you type. Documents you upload are read to fill in your tools and are never stored; account and Social Security numbers are hidden before anything is analyzed. We never sell your data. See the privacy page for details.'],
  ['Can I get a refund?', 'Try your first house free before you buy. If something goes wrong, like a double charge or a pass bought by mistake, ask us and we\'ll make it right.'],
  ['Can my partner or agent see it?', 'You can share a house summary or a cost sheet with anyone. Shared access for a co-buyer is on the way.']];
const faqHTML = list => `<div class="faq">${list.map(([q, a]) => `<details class="qs"><summary>${q}</summary><p style="margin:6px 0 4px">${a}</p></details>`).join('')}</div>`;
function priceCard(withTour) {
  return `<div class="card price-card"><div class="k">First house free · then a pass</div><div class="price">from $${FROM_PRICE}<small> one payment</small></div>
  <p style="margin:2px 0 14px;color:var(--mute)">${PASSES.map(p => `${p.label} $${p.price}`).join(' · ')}</p>
  ${canPortal() ? '<button type="button" class="btn pri" data-site="portal" style="width:100%">Open my portal</button>' : `<button type="button" class="btn pri" data-site="signin" style="width:100%">Try it free on one house</button>`}
  ${withTour ? '<button type="button" class="btn" data-site="demo" style="width:100%;margin-top:8px">Tour a sample portal first</button>' : ''}
  <p class="k" style="margin:12px 0 0">You choose at checkout whether a pass renews. It's off unless you turn it on.</p></div>`;
}

function toolsPage() {
  return `${H1('Free calculators', LINE_KEYNUMS + ' Use them as often as you like. Nothing is saved and nothing is uploaded. Every number is an estimate; your lender gives you the real ones.', ' ')}${toolCards()}
  ${upsell('Found a few houses you like? The portal prices each one, compares them and tracks your offer.')}`;
}
const upsell = text => `<section class="card upsell"><div><div class="k">When you're buying</div><p style="margin:4px 0 0;font-size:16px">${text}</p></div><div class="row"><button type="button" class="btn pri" data-site="pricing">See the portal</button><button type="button" class="btn" data-site="demo">Take the tour</button></div></section>`;
const wf = (k, l, u, h, p) => fieldN('data-w', k, W[k], l, u, h, p);
const wseg = (k, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" data-wset="${k}:${v}" aria-pressed="${String(W[k]) === String(v)}" class="${String(W[k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
const progSelect = () => `<label class="f">Loan type<select data-w="program" data-u="t">${[['conventional', 'Conventional'], ['fha', 'FHA'], ['va', 'VA'], ['usda', 'USDA']].map(([v, l]) => `<option value="${v}"${W.program === v ? ' selected' : ''}>${l}</option>`).join('')}</select><small>Not sure? Leave it on conventional, or <button type="button" class="term" data-topic="loantypes">compare loan types</button>.</small></label>`;
const scoreSelect = () => `<label class="f">Credit score range<select data-w="score" data-u="n">${[[760, '740+'], [700, '680–739'], [650, '620–679'], [600, '580–619'], [550, '500–579'], [0, 'Not sure']].map(([v, l]) => `<option value="${v}"${Number(W.score) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
const freeNote = '<p class="est" role="note" style="margin-top:0"><span>Free and private: type totals only. Nothing is uploaded or saved, and these are estimates. Your lender sets your real rate, costs and approval.</span></p>';

// ---------- State picker shared by the free tools ----------
function wStateField() {
  const st = W.state && stateCosts(W.state, n0(W.price) || 400000);
  return `<label class="f">State you're buying in<select data-wstate="1"><option value="">Choose a state</option>${Object.keys(STATE_DATA).map(c => `<option value="${c}"${c === W.state ? ' selected' : ''}>${esc(stateName(c))}</option>`).join('')}</select><small>${st ? `Using ${esc(st.name)} averages: property tax ${st.taxRate}%, insurance about ${money(st.insYear)} a year, ${st.transferPct ? 'your transfer tax ' + st.transferPct + '%' : 'no transfer tax for the buyer'}${st.loanTaxPct ? ', mortgage tax ' + st.loanTaxPct + '% of the loan' : ''}.` : 'Taxes, insurance and closing costs change a lot by state.'}</small></label>`;
}
function wSetState(c) {
  W.state = c; const st = stateCosts(c, n0(W.price) || 400000); if (!st) { saveW(); return; }
  Object.assign(W, { taxRate: st.taxRate, insMo: Math.round(st.insYear / 12), insYear: st.insYear, buyTransfer: st.transferPct, loanTax: st.loanTaxPct,
    closing: Math.round((2 + st.transferPct + st.loanTaxPct * 0.9) * 10) / 10, customAssume: false });
  if (!W.sellState) { wSetSellState(c); return; } // most people sell where they buy; they can change it on the equity page
  saveW();
}

// ---------- Free tool 1: What can I afford? ----------
function affordPage() {
  return `${H1('What can I afford?', 'Your whole picture: income, debts, the money you have and a home you own now. About three minutes.', ' ')}${freeNote}
  <div class="g2 tool-grid"><div class="stack">
  <section class="card"><div class="stepn">1</div><h2 class="tool-h">Income and monthly debts</h2><div class="stack">
    ${wStateField()}
    ${wf('income', 'Household income per year, before taxes', '$', 'Everyone who\'ll be on the loan', '95,000')}
    <div class="grid2 tight">${wf('car', 'Car payments', 'mo', '', '0')}${wf('student', 'Student loans', 'mo', 'Your monthly payment', '0')}${wf('cards', 'Credit card minimums', 'mo', 'The minimum, not the balance', '0')}${wf('otherDebt', 'Other monthly debts', 'mo', 'Personal loans, child support', '0')}</div>
    <p class="k" style="margin:0">Total monthly debts: <b id="w-debts">${money(wDebts())}</b>. Leave out rent, utilities and groceries; lenders don't count them.</p></div></section>
  <section class="card"><div class="stepn">2</div><h2 class="tool-h">Money you have</h2><div class="stack">
    <div class="grid2 tight">${wf('checking', 'Checking', '$', '', '0')}${wf('savings', 'Savings', '$', '', '0')}${wf('invest', 'Brokerage and other investments', '$', 'Stocks, funds, CDs you\'d use', '0')}${wf('gift', 'Gift from family', '$', 'Only if it\'s promised', '0')}</div>
    ${wf('retire', 'Retirement accounts (401(k), IRA)', '$', 'Not counted unless you tick the box. Withdrawals can bring taxes and penalties.', '0')}
    <label class="f chk"><input type="checkbox" data-w="countRetire" data-u="b" class="cb"${W.countRetire ? ' checked' : ''}>Count retirement money toward buying</label>
    ${wf('cushion', 'Keep aside for emergencies and moving', '$', 'Kept out of your down payment and closing costs', '5,000')}</div></section>
  <section class="card"><div class="stepn">3</div><h2 class="tool-h">A home you own now</h2>
    <div class="f" style="margin-bottom:12px"><span style="font-weight:600;font-size:14px">Do you own a home now?</span>${wseg('own', [['no', 'No'], ['yes', 'Yes']])}</div>
    ${W.own === 'yes' ? `<div class="f" style="margin-bottom:12px"><span style="font-weight:600;font-size:14px">Will you sell it to buy the next one?</span>${wseg('ownPlan', [['sell', 'Sell it'], ['keep', 'Keep it']])}</div>
    <div class="stack"><div class="grid2 tight">${wf('homeValue', 'What it would sell for', '$', 'A recent estimate or your agent\'s guess', '350,000')}${wf('homeBal', 'What you still owe on it', '$', 'Your mortgage balance, plus any home equity loan', '180,000')}</div>
    ${W.ownPlan === 'keep' ? wf('homePay', 'Its monthly mortgage payment', 'mo', 'Counted as a debt because you\'ll keep paying it', '1,600') : `<div class="f" id="w-sellsum">${sellSumHTML()}</div>
    <div class="eqbox" id="w-eq"></div>`}</div>` : '<p class="k" style="margin:0">Skip this if you rent or live with family.</p>'}</section>
  <section class="card"><div class="stepn">4</div><h2 class="tool-h">The loan</h2><div class="stack">${progSelect()}
    <div class="grid2 tight">${wf('rate', 'Interest rate', '%', rateHint('w'), '7.25')}${scoreSelect()}</div>
    <details><summary class="sum">More assumptions</summary><div class="grid2 tight" style="margin-top:8px">${wf('taxRate', 'Property tax per year', '%', 'Of price; varies a lot by town', '1.25')}${wf('insMo', 'Homeowners insurance', 'mo', 'Get quotes for real numbers', '150')}${wf('closing', 'Closing costs', '%', 'Of price, often 2–5%', '3')}
    <label class="f chk"><input type="checkbox" data-w="firstTime" data-u="b" class="cb"${W.firstTime ? ' checked' : ''}>A buyer is a first-time buyer</label></div></details></div></section>
  </div>
  <section class="card sticky" id="w-out" aria-live="polite"></section></div>
  <button type="button" class="minires" id="w-mini" data-jump="w-out"></button>
  ${upsell('Ready to look at real houses? The portal keeps these numbers, prices every house you add, and tracks your offer through closing.')}`;
}
function updateAfford() {
  const out = $('w-out'); if (!out) return;
  const d = $('w-debts'); if (d) d.textContent = money(wDebts());
  const sale = wSale(), eq = $('w-eq'), ss = $('w-sellsum'); if (ss) ss.innerHTML = sellSumHTML();
  if (eq) eq.innerHTML = sale ? `<div class="kv"><span>Sale price</span><b>${money(sale.salePrice)}</b></div><div class="kv"><span>Pay off your loan</span><b>−${money(sale.payoff)}</b></div><div class="kv"><span>Agent pay, transfer tax and other costs</span><b>−${money(sale.commission + sale.transferTax + sale.otherCosts)}</b></div><div class="kv tot"><span>You'd walk away with about</span><b>${money(sale.net)}</b></div>` : '';
  const c = wCash();
  const mini = $('w-mini'); if (mini) mini.classList.add('hidden');
  if (!W.income || !c.total) { out.innerHTML = `<div class="k">Comfortable price</div><div class="big" style="color:var(--mute)">$—</div><p style="color:var(--mute);margin:8px 0 0">Add your income in step 1 and the money you have in step 2 to see your range.</p>`; return; }
  const lo = wAfford([0.25, 0.36]), hi = wAfford([0.28, 0.43]), top = Math.max(hi.price, lo.price, 1);
  const why = { cash: 'the money you have for the down payment and closing costs', budget: 'your budget', lender: 'your income and debts', 'loan limit': 'this loan type\'s limit' };
  const closing = lo.price * n0(W.closing) / 100, left = Math.max(0, c.total - lo.down - closing);
  if (mini) { mini.classList.remove('hidden'); mini.innerHTML = `<span>Comfortable price</span><b>${money(lo.price)}</b><span aria-hidden="true">See why ↓</span>`; }
  out.innerHTML = `<div class="k">Comfortable price</div><div class="big">${money(lo.price)}</div>
  <p style="margin:6px 0 16px">About <b>${money(lo.monthly)}/month</b> all in. Limited by ${why[lo.limitedBy] || 'your numbers'}.</p>
  <div class="stack" style="gap:10px;margin-bottom:16px">
   <div><div class="row" style="justify-content:space-between;font-size:14px"><span>Comfortable</span><b>${money(lo.price)}</b></div><div class="bar"><div style="width:${lo.price / top * 100}%;background:var(--acc)"></div></div></div>
   <div><div class="row" style="justify-content:space-between;font-size:14px"><span>A lender may allow up to</span><b>${money(hi.price)}</b></div><div class="bar"><div style="width:${hi.price / top * 100}%;background:color-mix(in srgb,var(--acc) 40%,var(--line))"></div></div></div></div>
  <div class="k" style="margin-top:4px">Money toward buying</div>
  <div class="kv"><span>Checking, savings and investments</span><b>${money(c.accounts)}</b></div>
  ${c.retire ? `<div class="kv"><span>Retirement</span><b>${money(c.retire)}</b></div>` : ''}${c.gift ? `<div class="kv"><span>Gift</span><b>${money(c.gift)}</b></div>` : ''}
  ${c.equity ? `<div class="kv"><span>From selling your home</span><b>${money(c.equity)}</b></div>` : ''}
  <div class="kv"><span>Kept aside</span><b>−${money(n0(W.cushion))}</b></div>
  <div class="k" style="margin-top:14px">At the comfortable price</div>
  <div class="kv"><span>${T('downpayment', 'Down payment')}</span><b>${money(lo.down)} · ${pct(lo.downRate)}</b></div>
  <div class="kv"><span>${T('closingcosts', 'Closing costs')}, estimated</span><b>${money(closing)}</b></div>
  <div class="kv"><span>${T('dti', 'All debts')} with the new payment</span><b>${pct(lo.debtRatio)} of income</b></div>
  ${left > 1000 ? `<div class="kv"><span>Still in the bank after closing</span><b>${money(left)}</b></div>` : ''}
  <p class="k" style="margin:12px 0 0">"Comfortable" keeps housing near 25% and all debts near 36% of income. "May allow" uses common lender limits of 28% and 43%; some loans go higher, up to about 50% for all debts with strong credit. A ${T('preapproval', 'pre-approval')} gives you the real number.</p>
  <div id="w-flags"></div>
  <button type="button" class="btn" data-wpay="${Math.round(lo.price / 5000) * 5000}" style="width:100%;margin-top:14px">See the monthly payment at ${money(Math.round(lo.price / 5000) * 5000)}</button>
  <div class="findteaser"><b>See homes for sale that fit ${money(lo.monthly)}/month, all in</b><span>Taxes, insurance, mortgage insurance and HOA counted for every house, in the areas you choose.</span><button type="button" class="btn sm" data-findfrom="${Math.round(lo.monthly)}">${canPortal() && hasPass() ? 'Find homes that fit' : 'Included with a pass'}</button></div>`;
  drawFindings($('w-flags'), hi.findings.filter(f => f.id !== 'housing-guide' && f.id !== 'dti-guide'), 'w');
}

// ---------- Free tool 2: Monthly payment ----------
function paymentPage() {
  return `${H1('Monthly payment', 'What a house would really cost each month, plus the cash you\'d need to close.', ' ')}${freeNote}
  <div class="g2 tool-grid"><section class="card"><div class="stack">
   ${wStateField()}
   ${wf('price', 'Home price', '$', '', '400,000')}
   <div class="f"><div class="row" style="justify-content:space-between;align-items:center;gap:8px"><span style="font-weight:600;font-size:14px">Down payment</span>${wseg('downMode', [['pct', '%'], ['usd', '$']])}</div>
    ${W.downMode === 'usd' ? fieldN('data-w', 'downAmt', W.downAmt, '<span class="vh">Down payment in dollars</span>', '$', '', '40,000') : fieldN('data-w', 'downPct', W.downPct, '<span class="vh">Down payment as a percent of the price</span>', '%', '', '10')}
    <small id="p-downnote"><span id="p-downis">${wDownIs()}</span> <b>The down payment is only part of your cash to close.</b> Closing costs and prepaids usually add about 2% to 5% of the price; the total is under Cash to close.</small></div>
   ${wf('rate', 'Interest rate', '%', rateHint('w'), '7.25')}
   <div class="f"><span style="font-weight:600;font-size:14px">Loan length</span>${wseg('term', [[30, '30 years'], [15, '15 years']])}</div>
   ${progSelect()}
   <div class="grid2 tight">${wf('taxRate', 'Property tax per year', '%', 'Of price. Listings show the real tax bill.', '1.25')}${wf('insYear', 'Homeowners insurance per year', '$', 'Get quotes for real numbers', '1,800')}${wf('hoa', 'HOA or condo dues', 'mo', 'If any', '0')}${scoreSelect()}</div>
  </div></section>
  <section class="card sticky" id="p-out" aria-live="polite"></section></div>
  <button type="button" class="minires" id="p-mini" data-jump="p-out"></button>
  <section class="card upsell lockcard"><div><div class="k">In the portal</div><p style="margin:4px 0 0;font-size:16px">Save each house you're considering, see it at different prices and down payments, compare houses side by side and plan your offer, with seller credits checked against your loan's rules.</p></div><div class="row"><button type="button" class="btn pri" data-site="pricing">See the portal</button></div></section>`;
}
function updatePayment() {
  const out = $('p-out'); if (!out) return;
  if (!W.price) { out.innerHTML = '<div class="k">Monthly payment</div><div class="big" style="color:var(--mute)">$—</div><p style="color:var(--mute);margin:8px 0 0">Enter a price to see the payment.</p>'; return; }
  const r = wPayment(), m = r.monthly, parts = [['Principal and interest', m.principalInterest, 'var(--acc)'], ['Property tax', m.propertyTax, 'var(--brass)'], ['Homeowners insurance', m.insurance, 'color-mix(in srgb,var(--acc) 45%,var(--line))'], [W.program === 'fha' || W.program === 'usda' ? 'Mortgage insurance' : 'PMI', m.pmi, 'var(--warn)'], ['HOA dues', m.hoa, 'var(--mute)']].filter(p => p[1] > 0.5);
  const dn = $('p-downis'); if (dn) dn.textContent = wDownIs(r.down);
  const mini = $('p-mini'); if (mini) mini.innerHTML = `<span>Per month</span><b>${money(m.total)}</b><span aria-hidden="true">Details ↓</span>`;
  out.innerHTML = `<div class="k">Monthly payment, all in</div><div class="big">${money(m.total)}</div>
  <div class="stackbar" aria-hidden="true">${parts.map(p => `<span style="flex:${p[1]};background:${p[2]}"></span>`).join('')}</div>
  ${parts.map(p => `<div class="kv"><span><i class="dot" style="background:${p[2]}"></i>${p[0]}</span><b>${money(p[1])}</b></div>`).join('')}
  <div class="k" style="margin-top:14px">Cash to close</div>
  <div class="kv"><span>Down payment</span><b>${money(r.down)} · ${pct(r.downRate)}</b></div>
  <div class="kv"><span>${T('closingcosts', 'Closing costs')}</span><b>${money(r.closingCosts)}</b></div>
  <div class="kv"><span>${T('prepaids', 'Prepaids and escrow')}</span><b>${money(r.prepaids)}</b></div>
  <div class="kv tot"><span>Total cash to close</span><b>${money(r.cashToClose)}</b></div>
  <p class="k" style="margin:12px 0 0">Loan amount ${money(r.loan)}. ${m.pmi > 0.5 && W.program === 'conventional' ? 'PMI usually ends once you owe less than 80% of the original price. ' : ''}Closing costs use typical fees; your Loan Estimate shows the real ones.</p>
  <div id="p-flags"></div>`;
  drawFindings($('p-flags'), r.findings.filter(f => f.level !== 'info' && f.id !== 'housing-guide' && f.id !== 'dti-guide'), 'p');
}

// ---------- Free tool 3: Equity ----------
function sellSumHTML() {
  if (!W.homeValue) return '<small>Selling costs (agent pay, transfer tax, title and more) are filled in once you enter a sale price.</small>';
  const k = wSellCosts(W.homeValue);
  return `<span style="font-weight:600;font-size:14px">Selling costs: about ${money(k.total)} (${(k.total / n0(W.homeValue) * 100).toFixed(1)}% of the price)</span><small>${W.sellState ? 'Typical for ' + esc(stateName(W.sellState)) : 'National averages'}: agent pay ${(k.commissionRate * 100).toFixed(2)}%, transfer tax ${n0(W.transfer)}%, plus title, settlement and a cushion for repairs. <button type="button" class="term" data-site="equity">See and change each cost</button></small>`;
}
function wSellStateField() {
  return `<label class="f">Where is the home you're selling?<select data-wsell="1"><option value="">Choose a state</option>${Object.keys(STATE_DATA).map(c => `<option value="${c}"${c === W.sellState ? ' selected' : ''}>${esc(stateName(c))}</option>`).join('')}</select><small>${W.sellState ? 'Agent pay, transfer tax and attorney costs below are filled in with ' + esc(stateName(W.sellState)) + '\'s typical numbers. Change any of them.' : 'Agent pay, transfer tax and attorney costs change by state. Pick one to fill them in.'}</small></label>`;
}
function equityPage() {
  const sc = W.sellState, avg = COMMISSION_AVG[sc] || COMMISSION_NATIONAL, where = sc ? 'in ' + stateName(sc) : 'nationally';
  const att = ATTORNEY_STATES.includes(sc);
  return `${H1('Your home\'s equity', 'What you\'d walk away with if you sold the home you own now, with every selling cost explained.', ' ')}${freeNote}
  <div class="g2 tool-grid"><div class="stack">
  <section class="card"><div class="stepn">1</div><h2 class="tool-h">Your home</h2><div class="stack">
   ${wSellStateField()}
   <div class="grid2 tight">${wf('homeValue', 'What it would sell for', '$', 'Ask an agent for a price opinion, or check recent sales nearby', '350,000')}
   ${wf('homeBal', 'What you still owe', '$', 'Mortgage balance, plus any home equity loan or line', '180,000')}</div></div></section>

  <section class="card"><div class="stepn">2</div><h2 class="tool-h">Agent pay</h2>
   <p class="k" style="margin:0 0 12px">Usually the biggest selling cost, and it's negotiable. Your agent and the buyer's agent are paid under separate agreements, but most sellers still offer to pay the buyer's agent: in a late-2026 survey, 86% of agents said the seller typically does. It brings in more buyers, because many can't pay their agent out of pocket.</p>
   <label class="f chk" style="margin-bottom:12px"><input type="checkbox" data-w="payBuyer" data-u="b" data-wre="1" class="cb"${W.payBuyer ? ' checked' : ''}>I'll offer to pay the buyer's agent</label>
   <div class="grid2 tight">${wf('listPct', 'Your listing agent', '%', `Average ${where}: ${avg[0]}%. Most charge 2.5% to 3%; discount brokers can be 1% to 1.5%.`, String(avg[0]))}
   ${W.payBuyer ? wf('buyerPct', 'The buyer\'s agent', '%', `Average ${where}: ${avg[1]}%. You can offer less, or offer it as a credit the buyer may use.`, String(avg[1])) : '<div></div>'}</div>
</section>

  <section class="card"><div class="stepn">3</div><h2 class="tool-h">Transfer tax</h2>
   <p class="k" style="margin:0 0 12px">A tax charged when a home changes hands. Who pays depends on the state.</p>
   ${wf('transfer', 'Seller\'s share of transfer tax', '%', sellerTransferNote(sc, n0(W.homeValue) || 400000), '1')}</section>

  <section class="card"><div class="stepn">4</div><h2 class="tool-h">Other closing costs</h2>
   <p class="k" style="margin:0 0 12px">Together with transfer tax, these usually come to about 1% to 3% of the price. Here's what's in them.</p>
   <div class="f" style="margin-bottom:12px"><span style="font-weight:600;font-size:14px">Who pays for the buyer's owner's title insurance?</span>${wseg('titleWho', [['seller', 'I do'], ['buyer', 'The buyer'], ['unsure', 'Not sure']])}<small>Title insurance protects the buyer if an old claim on the home turns up. In some places the seller buys this policy (common in Texas, Florida and much of the West); in others the buyer does. ${W.titleWho === 'buyer' ? 'Not counted.' : 'Counted at about 0.5% of the price' + (W.titleWho === 'unsure' ? ' to be safe; ask your agent.' : '.')}</small></div>
   <div class="grid2 tight">${wf('settle', 'Settlement or escrow fee', '$', 'The title or escrow company\'s fee for running the closing. Usually $500 to $2,000; sometimes split with the buyer.', '1,000')}
   ${wf('attorney', 'Attorney', '$', sc ? (att ? `An attorney usually handles or reviews closings in ${esc(stateName(sc))}: often $500 to $1,500.` : `Usually not needed in ${esc(stateName(sc))}. Leave at $0 unless you hire one.`) : 'Some states use an attorney for closings: often $500 to $1,500.', '0')}
   ${wf('credits', 'Credits to the buyer', '%', 'Money back to the buyer for repairs found at inspection or their closing costs. 0% to 3% is common; 1% is a cushion.', '1')}
   ${wf('prep', 'Getting the home ready', '$', 'Small repairs, cleaning, touch-up paint, photos. Your best guess; $1,500 is a planning number.', '1,500')}
   ${wf('hoaFee', 'HOA transfer and resale papers', '$', 'Only if you have an HOA: often $100 to $500.', '0')}</div>
   <details style="margin-top:12px"><summary class="sum">What isn't counted here</summary><ul style="margin:8px 0 0;padding-left:20px;color:var(--mute);font-size:14px">
    <li><b>Property tax for the months you owned it.</b> It's split at closing, but it's a bill you'd owe anyway.</li>
    <li><b>Interest on your loan.</b> The payoff includes interest up to the closing day; your lender's payoff letter has the exact number.</li>
    <li><b>Capital gains tax.</b> Most homeowners who lived in the home 2 of the last 5 years owe none on up to $250,000 of profit ($500,000 if married). Ask a tax professional.</li>
    <li><b>Moving</b>, and any overlap if you buy before you sell.</li></ul></details></section>
  <p class="k" style="margin:0">Sources: ${SELL_SOURCES.map(s => `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join(' · ')}. Every number is an estimate; your agent, title company and lender give you the real ones.</p>
  </div>
  <section class="card sticky" id="e-out" aria-live="polite"></section></div>
  ${upsell('Buying and selling at the same time? The portal times both closings and shows how the sale funds your next home.')}`;
}
function updateEquity() {
  const out = $('e-out'); if (!out) return;
  if (!W.homeValue) { out.innerHTML = '<div class="k">You\'d walk away with</div><div class="big" style="color:var(--mute)">$—</div><p style="color:var(--mute);margin:8px 0 0">Enter what your home would sell for.</p>'; return; }
  const s = wSaleAt(W.homeValue), k = s.parts, row = (l, v) => v ? `<div class="kv"><span>${l}</span><b>−${money(v)}</b></div>` : '';
  const pct = k.total / s.salePrice * 100;
  out.innerHTML = `<div class="k">You'd walk away with about</div><div class="big">${money(s.net)}</div>
  <p style="margin:6px 0 14px;color:var(--mute)">Your equity today is ${money(s.equity)}. Selling costs take ${money(k.total)} of it, ${pct.toFixed(1)}% of the price. ${pct < 6 ? 'That\'s on the low side; most sellers spend 6% to 10%.' : pct > 10 ? 'That\'s on the high side; most sellers spend 6% to 10%.' : 'Most sellers spend 6% to 10%.'}</p>
  <div class="kv"><span>Sale price</span><b>${money(s.salePrice)}</b></div><div class="kv"><span>Pay off what you owe</span><b>−${money(s.payoff)}</b></div>
  ${row('Your listing agent (' + n0(W.listPct) + '%)', k.listing)}${row('Buyer\'s agent (' + n0(W.buyerPct) + '%)', k.buyerAgent)}${row('Transfer tax (' + n0(W.transfer) + '%)', k.transferTax)}
  ${row('Owner\'s title insurance', k.title)}${row('Settlement or escrow', k.settle)}${row('Attorney', k.attorney)}${row('Credits to the buyer', k.credits)}${row('Getting the home ready', k.prep)}${row('HOA papers', k.hoaFee)}
  <div class="kv tot"><span>Net from the sale</span><b>${money(s.net)}</b></div>
  ${s.net < 0 ? '<div class="fd warn"><span><b>You may owe money at closing</b>Selling for this price wouldn\'t cover what you owe plus selling costs. Talk with your lender and agent before listing.</span></div>' : ''}
  <button type="button" class="btn pri" data-useequity="1" style="width:100%;margin-top:14px">Use this in What can I afford?</button>`;
}

// ---------- Free guide: the six stages ----------
function guideSteps() {
  return `${H1('Guide', LINE_JOURNEY + ' Six stages from getting ready to getting your keys, in plain English. Free, no account needed.', ' ')}${subtabs('learn', 'roadmap')}
  <div class="stack">${STAGES.map((s, i) => `<details class="card stagecard"${i === 0 ? ' open' : ''}><summary><span class="hownum">${i + 1}</span><span><b>${esc(s.name)}</b><small>Typical time: ${esc((TIMES[s.id] || ['varies'])[0])}</small></span></summary>
   <p style="margin:12px 0 10px">${linkTerms(s.about)}</p><div class="note ${s.note.kind}"><b>${esc(s.note.title)}</b>${linkTerms(s.note.text)}</div>
   <div class="g2" style="margin-top:10px"><div><h3 style="font-size:17px;margin-bottom:6px">What you'll do</h3><ul class="plain">${s.tasks.map(t => `<li>${esc(t[1])}</li>`).join('')}</ul></div>
   <div><h3 style="font-size:17px;margin-bottom:6px">Learn more</h3>${s.topics.map(id => `<button type="button" class="linkrow" data-topic="${id}"><span><b>${esc(topicById(id).title)}</b><small>${esc(topicById(id).one)}</small></span><span aria-hidden="true">›</span></button>`).join('')}
   ${s.qs.map(([to, list]) => `<details class="qs"><summary>Questions for ${esc(to.charAt(0).toLowerCase() + to.slice(1))}</summary><ul>${list.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>`).join('')}</div></div></details>`).join('')}</div>
  ${upsell('In the portal, these steps become your checklist: ' + BRAND + ' tracks where you are, shows your next step and opens the right tool.')}`;
}

// ---------- Pricing ----------
const FREE_LIST = ['What can I afford? (income, debts, savings, retirement, equity)', 'Monthly payment estimator', 'Home equity and sale calculator', 'Home price trends for your county or state', 'Step-by-step guide to all six stages', '11 plain-English explainers and a glossary', 'Questions to ask your agent, lender and inspector'];
const PAID_LIST = ['Everything saved to your account, on any device', 'Unlimited houses, each with a full cost sheet and monthly mock-up', 'Homes for sale that fit your all-in monthly budget, in the areas you choose', 'Each house at different prices and down payments', 'Side-by-side house comparison and spreadsheet export', 'Tour packet: a Word document or PowerPoint of your houses for showings and drive-bys', 'Offer planner: counteroffers, seller credits, who pays what', 'Lending-rule checks, like seller-credit limits', 'Loan Estimate comparison across lenders', 'Contract deadline tracker', 'Upload PDFs: ' + BRAND + ' explains them and fills in your tools', 'Ask ' + BRAND + ' about your own purchase', 'Your team, documents, selling and first-year plans'];
const check = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style="flex:none;margin-top:3px"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="var(--acc)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function pricingPage() {
  const passCard = p => `<section class="card plan${p.best ? ' best' : ''}"><div class="row" style="justify-content:space-between"><div class="k">${p.label}</div>${p.best ? '<span class="pill brass">Most buyers</span>' : ''}</div>
   <div class="price">$${p.price}<small> one payment</small></div><p class="k" style="margin:2px 0 10px">${p.note} · ${p.credits.toLocaleString('en-US')} AI credits</p>
   <ul class="checks" style="margin:0 0 10px"><li>${check}<span>Unlimited houses</span></li><li>${check}<span>Everything saved until it ends</span></li></ul><p class="k" style="margin:0 0 14px;font-size:13px">About ${Math.floor(p.credits / AI_COST.document)} document reads, or ${Math.floor(p.credits / AI_COST.records)} records checks, or ${p.credits.toLocaleString('en-US')} questions, in any mix.</p>
   ${hasPass() ? '' : `<button type="button" class="btn${p.best ? ' pri' : ''}" data-unlock="${p.id}" style="width:100%;margin-top:auto">Choose ${p.label}</button>`}</section>`;
  return `${H1('Pricing', TAGLINE + ' Free while you figure it out. Try the portal free on one house. Choose a pass when you\'re really buying.', ' ')}
  <div class="plans four"><section class="card plan"><div class="k">Free</div><div class="price">$0</div><p class="k" style="margin:2px 0 14px">Calculators and guide need no account. A free account adds your first house.</p>
   <ul class="checks"><li>${check}<span>All calculators: afford, monthly payment, equity</span></li><li>${check}<span>The step-by-step guide, explainers and glossary</span></li><li>${check}<span><b>Free account:</b> one house in the portal with ${FREE_PLAN.records} public records check, ${FREE_PLAN.document} document reads and ${FREE_PLAN.question} questions</span></li></ul>
   <button type="button" class="btn" data-site="${canPortal() ? 'portal' : 'signin'}" style="width:100%;margin-top:auto">${canPortal() ? 'Open my portal' : 'Make a free account'}</button></section>
   ${PASSES.map(passCard).join('')}</div>
  <section class="card" style="margin-top:16px"><h2 style="font-size:19px;margin:0 0 8px">Every pass includes</h2><ul class="checks two">${PAID_LIST.map(x => `<li>${check}<span>${x}</span></li>`).join('')}</ul>
  <p class="k" style="margin:12px 0 0">Renewal is your choice at checkout and is off unless you turn it on. Either way, we email you a week before your pass ends. Calculations, cost sheets and exports never use AI credits, and anything you start always finishes.</p></section>
  <p class="k" style="margin:14px 0 0">Real estate agents: an edition for sharing ${BRAND} with your clients is on the way.</p>
  <h2 class="sec" style="margin-top:28px">Questions</h2>${faqHTML(FAQ)}`;
}

// ---------- Unlock, sign in and projects (payments are still simulated; sign-in is real on keystimate.app, see auth.js) ----------
function sdlg(html) {
  let d = $('sdlg'); if (!d) { d = document.createElement('dialog'); d.id = 'sdlg'; document.body.appendChild(d); }
  d.innerHTML = html; try { if (!d.open) d.showModal(); } catch (e) { d.setAttribute('open', ''); }
  setTimeout(() => { const f = d.querySelector('input,button.pri'); if (f) f.focus(); }, 30);
}
function sdlgClose() { const d = $('sdlg'); if (d) { try { d.close(); } catch (e) { d.removeAttribute('open'); } } }
const xBtn = '<button type="button" class="btn sm" data-sclose="1">Cancel</button>';
function unlockDlg(pick) {
  if (!payOpen()) { passesSoonDlg(); return; }
  const sel = passById(pick) || PASSES.find(p => p.best);
  sdlg(`<form id="pay-form"><h3 style="font-size:22px;margin:0 0 6px">Choose your pass</h3>
  <p style="margin:0 0 12px">One payment. Your free house and calculator numbers come with you.</p>
  <fieldset class="stack" style="gap:8px;border:0;padding:0;margin:0"><legend class="vh">Pass length</legend>${PASSES.map(p => `<label class="linkrow" style="cursor:pointer"><span><input type="radio" name="pass" value="${p.id}"${p.id === sel.id ? ' checked' : ''}> <b>${p.label} · $${p.price}</b><small>${p.note} · ${p.credits.toLocaleString('en-US')} AI credits</small></span></label>`).join('')}</fieldset>
  <div class="stack" style="margin-top:12px">${fieldT('id', 'pay-email', A.email, 'Email for your receipt', 'email', '', 'you@example.com')}
  <label class="row" style="gap:8px;align-items:flex-start"><input type="checkbox" id="pay-renew" style="margin-top:4px"><span><b>Renew automatically</b><small class="k" style="display:block">Off unless you check it. If on, we charge the same pass again when it ends; we email you a week before, and you can turn it off anytime in your account.</small></span></label>
  <div class="fd info"><span><b>Prototype</b>No card is charged here. On the real site this step opens a secure Stripe checkout.</span></div><p class="k" style="margin:0">By continuing you agree to our <button type="button" class="term" data-site="terms">terms of use</button>, including how renewals and refunds work.</p></div>
  <div class="row" style="justify-content:flex-end;margin-top:16px">${xBtn}<button type="submit" class="btn pri">Continue to payment</button></div></form>`);
}
function signInDlg(msg) {
  const real = SB.on;
  sdlg(`<form id="signin-form"><h3 style="font-size:22px;margin:0 0 6px">Sign in or make a free account</h3><p style="margin:0 0 14px">${msg || 'Free accounts save your work and include your first house in the portal.'}</p>
  ${real ? '<div id="gsi-btn" style="display:flex;justify-content:center;min-height:44px"></div>' : ''}
  <button type="button" class="btn${real ? ' hidden' : ''}" id="google-fallback" data-google="1" style="width:100%;justify-content:center;gap:8px"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 01-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0012 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 010-4.6V6.6H1.3a12 12 0 000 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 001.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>Continue with Google</button>
  <p class="k" style="text-align:center;margin:10px 0">or</p>
  ${fieldT('id', 'si-email', A.email, 'Email', 'email', real ? 'We\'ll email you a sign-in link. No password needed.' : '', 'you@example.com')}
  ${real ? `<label class="row" style="gap:8px;align-items:flex-start;margin-top:12px"><input type="checkbox" id="si-optin" style="margin-top:4px"><span><b>Email me ${BRAND} tips and news</b><small class="k" style="display:block">Optional. A few emails a month at most; unsubscribe anytime.</small></span></label>` : ''}
  <div class="row" style="justify-content:flex-end;margin-top:16px">${xBtn}<button type="submit" class="btn pri">${real ? 'Email me a sign-in link' : 'Continue with email'}</button></div>
  <p class="k" style="margin:12px 0 0">${real ? 'Your account and your project are saved securely, so you can pick up on any device.' : 'For now your account is kept in this browser.'} By continuing you agree to our <button type="button" class="term" data-site="terms">terms of use</button> and <button type="button" class="term" data-site="privacy">privacy page</button>.</p></form>`);
  if (real) mountGoogle();
}
function startAccount(email) {
  A.email = email || A.email || 'you@example.com'; A.signedIn = true;
  if (!A.projects.length) { newProject(''); if (hasFree()) applyFree(S); }
  else S = loadProject(A.active);
  saveAcct(); save(); sdlgClose(); go('home');
}
function newProject(name) {
  const id = uid('p'); A.projects.push({ id, name: name || 'My home purchase' }); A.active = id; saveAcct();
  S = normalize(null); OB.pname = name || ''; return id;
}
function completePayment(email, passId, autoRenew) {
  A.email = email || A.email; A.signedIn = true; A.paid = true; A.paidOn = todayISO();
  A.pass = { id: passById(passId) ? passId : 'm3', start: todayISO(), autoRenew: !!autoRenew };
  A.ai = { credits: 0, free: (A.ai && A.ai.free) || {} };
  if (!A.projects.length) { newProject(''); if (hasFree()) applyFree(S); }
  else S = loadProject(A.active);
  saveAcct(); save(); sdlgClose(); go('home');
}
function projectsDlg() {
  const cur = A.projects.find(p => p.id === A.active);
  sdlg(`<h3 style="font-size:22px;margin:0 0 4px">Your projects</h3><p class="k" style="margin:0 0 12px">Your account holds one purchase: its houses, numbers and dates.</p>
  <div class="stack" style="gap:8px">${A.projects.map(p => `<button type="button" class="linkrow proj-row${p.id === A.active ? ' on' : ''}" data-projopen="${p.id}"><span><b>${esc(p.name)}</b><small>${p.id === A.active ? 'Open now' : 'Switch to this project'}</small></span><span aria-hidden="true">${p.id === A.active ? '✓' : '›'}</span></button>`).join('')}</div>
  <form id="proj-rename" style="margin-top:14px">${fieldT('id', 'pr-name', cur ? cur.name : '', 'Rename this project', 'text')}<div class="row" style="justify-content:flex-end;margin-top:8px"><button type="submit" class="btn sm">Save name</button></div></form>
  ${A.projects.length < MAX_PROJECTS ? `<form id="proj-new" style="margin-top:6px;border-top:1px solid var(--line);padding-top:14px">${fieldT('id', 'pn-name', '', 'Start a new project', 'text', 'For example "Mom\'s condo" or "Beach house"', 'Project name')}<div class="row" style="justify-content:flex-end;margin-top:8px"><button type="submit" class="btn pri sm">Create project</button></div></form>` : `<p class="k" style="margin:14px 0 0">${MAX_PROJECTS === 1 ? 'Each account holds one purchase.' : `You're using all ${MAX_PROJECTS} projects on this pass.`}</p>`}
  <div class="row" style="justify-content:flex-end;margin-top:14px"><button type="button" class="btn sm" data-sclose="1">Close</button></div>`);
}
const projName = () => { const p = A.projects.find(x => x.id === A.active); return p ? p.name : 'My home purchase'; };
const passEnds = () => { const p = passActive(); return p ? fmtDate(p.end) : ''; };
function accountHTML() {
  const p = passActive();
  return `<section class="card" style="margin-top:4px"><h2 style="font-size:19px;margin-bottom:6px">Account</h2>
  <div class="kv"><span>Signed in as</span><b>${esc(A.email || 'you')}</b></div>
  <div class="kv"><span>Plan</span><b>${p ? `${p.label} pass, active until ${fmtDate(p.end)}` : 'Free: one house'}</b></div>
  ${p ? `<div class="kv"><span>Renews automatically</span><b>${p.autoRenew ? 'On' : 'Off'} <button type="button" class="term" data-renew="1">${p.autoRenew ? 'Turn off' : 'Turn on'}</button></b></div>` : ''}
  <div style="margin-top:10px">${aiMeterHTML()}</div>
  <div class="row" style="margin-top:12px">${p ? '<button type="button" class="btn" data-buycredits="1">Add AI credits</button>' : '<button type="button" class="btn pri" data-unlock="1">Get a pass</button>'}<button type="button" class="btn" data-proj="1">Rename this purchase</button><button type="button" class="btn" data-site="">Go to the website</button><button type="button" class="btn" data-signout="1">Sign out</button></div>
  <p class="k" style="margin:12px 0 0"><button type="button" class="linkbtn danger" data-deleteall="1">Delete my account and everything in it</button></p></section>`;
}

// ---------- Site events ----------
function siteClick(t, d) {
  if (d.site != null) { if (S.demo) { exitDemo(d.site); return true; } siteGo(d.site, { focus: true }); return true; }
  if (d.sclose) { sdlgClose(); return true; }
  if (d.jump) { const el = $(d.jump); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return true; }
  if (d.unlock) { if (S.demo) exitDemo('pricing'); unlockDlg(d.unlock); return true; }
  if (d.google) { if (SB.on) { const o = $('si-optin'); sbGoogle(!!(o && o.checked)); } else startAccount(A.email || 'google.user@gmail.com'); return true; }
  if (d.buycredits) { creditsDlg(); return true; }
  if (d.renew) { A.pass.autoRenew = !A.pass.autoRenew; saveAcct(); rerender(); return true; }
  if (trendClick(d)) return true;
  if (d.wset && d.wset.startsWith('downMode:')) { const to = d.wset.split(':')[1], p = n0(W.price); if (to !== W.downMode && p) { if (to === 'usd') W.downAmt = Math.round(p * n0(W.downPct) / 100); else W.downPct = Math.round(Math.min(n0(W.downAmt), p) / p * 1000) / 10; } W.downMode = to; saveW(); rerender(); return true; }
  if (d.wset) { const [k, v] = d.wset.split(':'); W[k] = isNaN(+v) || v === '' ? v : +v; saveW(); rerender(); return true; }
  if (d.wpay) { W.price = +d.wpay; saveW(); siteGo('payment'); return true; }
  if (d.useequity) { W.own = 'yes'; W.ownPlan = 'sell'; saveW(); siteGo('afford'); return true; }
  if (d.exitdemo) { exitDemo(''); return true; }
  if (d.proj) { projectsDlg(); return true; }
  if (d.projopen) { if (d.projopen !== A.active) { save(); A.active = d.projopen; saveAcct(); S = loadProject(A.active); applyTextSize(); } sdlgClose(); go('home'); return true; }
  if (d.deleteall) {
    if (A.cloud) { confirmDlg('Delete your account?', 'This deletes your sign-in and your saved project (houses, numbers, notes and document results) from our servers and this browser. It can\'t be undone.', 'Delete my account', () => { sbDelete(); }); return true; }
    confirmDlg('Delete everything?', 'This removes your houses, numbers, notes and document results from this browser and signs you out. It can\'t be undone.', 'Delete everything', () => {
      A.projects.forEach(p => { try { localStorage.removeItem(projKey(p.id)); } catch (e) {} });
      A = { email: '', paid: false, signedIn: false, paidOn: '', projects: [], active: '' }; saveAcct(); S = normalize(null); siteGo('');
    }); return true; }
  if (d.signout) { if (A.cloud) { sbSignOut(); return true; } save(); A.signedIn = false; saveAcct(); S = normalize(null); siteGo(''); return true; }
  if (mode === 'site') {
    if (d.topic != null) { siteGo(d.topic ? 'topic/' + d.topic : 'explainers', { focus: true }); return true; }
    if (d.go) { const map = { roadmap: 'guide', topics: 'explainers', words: 'glossary', money: 'afford', selling: 'equity' }; siteGo(map[d.go] || 'pricing', { focus: true }); return true; }
  }
  return false;
}
function siteSubmit(f) {
  if (f.id === 'credits-form') { if (!payOpen()) { sdlgClose(); passesSoonDlg(); return true; } const k = f.querySelector('input[name=pack]:checked'); buyCredits(k && k.value); return true; }
  if (f.id === 'trend-add') { trendAdd($('trend-q').value); return true; }
  if (f.id === 'pk-form') { makePacket(f); return true; }
  if (f.id === 'pay-form') { if (!payOpen()) { sdlgClose(); passesSoonDlg(); return true; } const pick = f.querySelector('input[name=pass]:checked'); completePayment($('pay-email').value.trim(), pick && pick.value, $('pay-renew').checked); return true; }
  if (f.id === 'signin-form') { const em = $('si-email').value.trim(); if (!em) { $('si-email').focus(); return true; } if (SB.on) { const o = $('si-optin'); sbEmail(em, !!(o && o.checked)); } else startAccount(em); return true; }
  if (f.id === 'proj-rename') { const p = A.projects.find(x => x.id === A.active), v = $('pr-name').value.trim(); if (p && v) { p.name = v; saveAcct(); save(); } sdlgClose(); render(); return true; }
  if (f.id === 'proj-new') { const v = $('pn-name').value.trim(); save(); newProject(v || 'My home purchase'); save(); sdlgClose(); go('home'); return true; }
  return false;
}
