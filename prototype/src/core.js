const C = window.KeystoneCalc;
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = x => (x < 0 ? '−$' : '$') + Math.round(Math.abs(x || 0)).toLocaleString('en-US');
const pct = x => (Math.round((x || 0) * 1000) / 10) + '%';
const num = v => { const t = String(v == null ? '' : v).replace(/[$,%\s]/g, ''); if (t === '') return null; const n = Number(t); return isFinite(n) ? n : null; };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const KEY = 'keystone-proto-v1';
const CALC_URL = 'https://claude.ai/artifact/RXUuSmAnQhU3GaeiK9fKQP';
const L = {
  ncsha: 'https://www.ncsha.org/?p=1229',
  counselor: 'https://www.consumerfinance.gov/find-a-housing-counselor/',
  le: 'https://www.consumerfinance.gov/owning-a-home/loan-estimate/',
  leCompare: 'https://www.consumerfinance.gov/owning-a-home/process/compare/compare-loan-estimates/',
  trid: 'https://consumerfinance.gov/compliance/compliance-resources/mortgage-resources/tila-respa-integrated-disclosures/tila-respa-integrated-disclosure-faqs/',
  kbyo: 'https://www.consumerfinance.gov/KnowBeforeYouOwe',
  pmi: 'https://www.consumerfinance.gov/ask-cfpb/when-can-i-remove-private-mortgage-insurance-pmi-from-my-loan-en-202/',
  nar: 'https://www.nar.realtor/the-facts/written-buyer-agreements-101',
  ipc: 'https://selling-guide.fanniemae.com/sel/b3-4.1-02/interested-party-contributions-ipcs',
  f97: 'https://singlefamily.fanniemae.com/originating-underwriting/mortgage-products/97-loan-value-options',
  hud: 'https://www.hud.gov/HUD-partners/single-family-handbook-4000-1',
  va: 'https://benefits.va.gov/WARMS/pam26_7.asp',
  usda: 'https://www.rd.usda.gov/programs-services/single-family-housing-guaranteed-loan-program',
  ic3: 'https://www.ic3.gov',
  redfin: 'https://www.redfin.com/blog/how-often-do-contingent-offers-fall-through/',
  credit: 'https://www.annualcreditreport.com'
};
const ext = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener" style="color:var(--acc)">${esc(label)}</a>`;

// ---------------- Glossary ----------------
const G = {
  apr: ['APR', 'The yearly cost of the loan including some fees, so it\'s usually a bit higher than the interest rate. Use it to compare lenders.'],
  appraisal: ['Appraisal', 'An independent estimate of the home\'s value, ordered by the lender. The loan is based on the lower of the price and the appraisal.'],
  appraisalgap: ['Appraisal gap', 'When the appraisal comes in below your price. You cover the difference in cash, renegotiate, or walk away if your contract lets you.'],
  agreement: ['Buyer agreement', 'A written contract with your agent that says what they\'ll do and how they\'re paid. Agents who use the MLS need one signed before touring with you.'],
  bridge: ['Bridge loan', 'A short-term loan against your current home that helps you buy the next one before the first one sells. It\'s costly, so compare it with a HELOC or a contingent offer.'],
  cashtoclose: ['Cash to close', 'The total you bring to closing: down payment, closing costs and prepaids, minus any credits and your earnest money.'],
  closingcosts: ['Closing costs', 'Fees to get the loan and transfer the home: lender fees, appraisal, title, recording and transfer taxes. Often 2–5% of the price, and some are negotiable.'],
  cd: ['Closing Disclosure', 'The final version of your loan terms and costs. You must receive it at least three business days before closing. Compare it line by line with your Loan Estimate.'],
  contingency: ['Contingency', 'A condition in your contract that lets you back out without losing your earnest money, such as an inspection, appraisal, financing or home-sale contingency.'],
  contingent: ['Contingent offer', 'An offer that depends on you selling your current home first. It protects you, but sellers often prefer offers without it.'],
  conventional: ['Conventional loan', 'A mortgage not backed by the government. Usually needs 3–5% down at least; mortgage insurance applies under 20% down.'],
  dti: ['Debt-to-income (DTI)', 'Your monthly debt payments, including the new mortgage, divided by your monthly income before taxes. Lenders cap it.'],
  downpayment: ['Down payment', 'The part of the price you pay in cash. You don\'t need 20%: many loans allow 3–5%, and VA and USDA loans can allow 0%.'],
  earnest: ['Earnest money', 'A deposit you make when your offer is accepted, held by a third party. It goes toward your costs at closing, but you can lose it if you back out without a contingency.'],
  escrow: ['Escrow account', 'An account your lender uses to pay your property taxes and insurance. Part of your monthly payment goes into it, and the amount is reviewed each year.'],
  holdback: ['Escrow holdback', 'Money set aside at closing to pay for a repair after closing. Your lender has to approve it.'],
  fha: ['FHA loan', 'A government-insured loan. 3.5% down with a 580+ credit score. It charges mortgage insurance on every loan.'],
  fiveyears: ['"In 5 years"', 'A line on page 3 of every Loan Estimate: what you\'d pay in the first five years and how much of the loan you\'d have paid off. The difference is a fair way to compare lenders.'],
  heloc: ['HELOC', 'A home equity line of credit: borrowing against the equity in a home you own. Some move-up buyers use one on their current home for the next down payment.'],
  homestead: ['Homestead exemption', 'A property tax break some states and counties give on your main home. You usually have to apply after you move in.'],
  insurance: ['Homeowners insurance', 'Covers damage to the home. Your lender requires it. Prices have risen fast, so get quotes early, especially for older roofs.'],
  hoa: ['HOA', 'A homeowners association. It charges dues and sets rules. Ask for its budget, rules and any planned special assessments.'],
  inspection: ['Home inspection', 'A visual check of the home\'s condition by a professional you hire. It\'s your best chance to find big problems before you commit.'],
  lendercredit: ['Lender credit', 'Money from the lender toward your closing costs, usually in exchange for a higher rate. Listed in Section J of the Loan Estimate.'],
  lock: ['Rate lock', 'A lender\'s promise to hold your interest rate for a set number of days. Ask how long it lasts and what an extension costs.'],
  le: ['Loan Estimate', 'A standard three-page form every lender must give you within three business days of applying. Use it to compare lenders side by side.'],
  ltv: ['Loan-to-value (LTV)', 'Your loan divided by the home\'s value. 95% LTV means 5% down.'],
  origination: ['Origination charges', 'The lender\'s own fees for making the loan (application, underwriting, points). Section A of the Loan Estimate. It\'s the total that matters, and it\'s negotiable.'],
  pmi: ['Mortgage insurance', 'Protects the lender when you put less than 20% down. On conventional loans you can ask to cancel it at 80% of the original value, and it ends automatically at 78%.'],
  points: ['Points', 'Fees you pay upfront to lower your interest rate. One point costs 1% of the loan.'],
  preapproval: ['Pre-approval', 'A lender\'s conditional OK of how much it would lend, after checking your income, assets and credit. Sellers expect one with your offer.'],
  prepaids: ['Prepaids', 'Costs paid ahead at closing: the first year of insurance, a few months of taxes for your escrow account, and interest until your first payment.'],
  pi: ['Principal and interest', 'The part of your payment that repays the loan and pays interest. Taxes, insurance and mortgage insurance are added on top.'],
  tax: ['Property tax', 'A yearly tax set by your town, county and school district. Look up the actual bill for each house; it varies a lot.'],
  credit: ['Seller credit', 'Money the seller agrees to put toward your closing costs. Each loan type caps it, and it can\'t pay your down payment.'],
  title: ['Title insurance', 'Protects against problems with the home\'s ownership history. The lender requires a policy for itself; an owner\'s policy protects you.'],
  transfer: ['Transfer tax', 'A tax on the sale charged by the state or town. Who pays it, and how much, depends on where you buy.'],
  va: ['VA loan', 'A loan for eligible veterans and service members, often with no down payment and no monthly mortgage insurance. It has a funding fee instead.'],
  usda: ['USDA loan', 'A government loan for eligible rural areas and incomes, with no down payment required.'],
  walkthrough: ['Final walkthrough', 'Your last look at the home, usually a day before closing, to check it\'s empty, clean and that agreed repairs were done.'],
  wire: ['Wire fraud', 'Scammers pose as your title company or agent and send fake wiring instructions. Always confirm by phone using a number you found yourself.']
};
// Tap-to-explain everywhere: the first mention of each term on a page becomes a glossary link, so no one has to
// guess what "escrow" or "APR" means. Runs after every redraw (main.js); terms already linked by hand are left alone.
const AUTO_TERMS = [['private mortgage insurance', 'pmi'], ['mortgage insurance', 'pmi'], ['PMI', 'pmi', 1], ['escrow', 'escrow'], ['prepaids', 'prepaids'],
  ['debt-to-income', 'dti'], ['DTI', 'dti', 1], ['loan-to-value', 'ltv'], ['APR', 'apr', 1], ['contingencies', 'contingency'], ['contingency', 'contingency'], ['contingent', 'contingent'],
  ['earnest money', 'earnest'], ['appraisal gap', 'appraisalgap'], ['rate lock', 'lock'], ['Loan Estimate', 'le'], ['Closing Disclosure', 'cd'], ['homestead', 'homestead'],
  ['HELOC', 'heloc', 1], ['bridge loan', 'bridge'], ['title insurance', 'title'], ['transfer tax', 'transfer'], ['seller credit', 'credit'], ['cash to close', 'cashtoclose'],
  ['principal and interest', 'pi'], ['origination', 'origination'], ['pre-approval', 'preapproval'], ['closing costs', 'closingcosts'], ['final walkthrough', 'walkthrough'],
  ['buyer agreement', 'agreement'], ['HOA', 'hoa', 1], ['FHA', 'fha', 1], ['USDA', 'usda', 1], ['VA loan', 'va', 1], ['appraisal', 'appraisal'], ['home inspection', 'inspection']];
const AUTO_SKIP = 'button,a,select,option,textarea,input,summary,h1,h2,h3,script,style,svg,label,[data-term],.seg,.track,.minibar,.stepper,nav,.kicker,.pill,.big,.noterms,dialog,table';
let AUTO_RE = null;
function autoTerms(root) {
  if (!root || typeof G === 'undefined') return;
  AUTO_RE = AUTO_RE || AUTO_TERMS.filter(t => G[t[1]]).map(([w, k, cs]) => [new RegExp('\\b' + w.replace(/-/g, '[- ]') + '\\b', cs ? '' : 'i'), k]);
  const linked = new Set([...root.querySelectorAll('[data-term]')].map(e => e.dataset.term));
  const todo = AUTO_RE.filter(([, k]) => !linked.has(k)); if (!todo.length) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim().length > 2 && !(n.parentElement && n.parentElement.closest(AUTO_SKIP)) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    for (const [re, k] of todo) {
      if (linked.has(k)) continue;
      const m = node.nodeValue.match(re); if (!m) continue;
      const after = node.splitText(m.index); after.nodeValue = after.nodeValue.slice(m[0].length);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'term'; b.dataset.term = k; b.textContent = m[0];
      after.parentNode.insertBefore(b, after); linked.add(k);
      break; // one term per text piece; the rest of the sentence is picked up on the next pass
    }
  }
}
const T = (k, label) => `<button type="button" class="term" data-term="${k}">${esc(label || G[k][0])}</button>`;
const linkTerms = s => esc(s).replace(/\[\[(\w+)\|([^\]]+)\]\]/g, (_, k, l) => G[k] ? T(k, l) : l);

// ---------------- Stages ----------------
const STAGES = [
  { id: 'ready', name: 'Get ready', who: ['You', 'A HUD-approved housing counselor (free or low cost)'],
    about: 'Work out what you can comfortably spend, how much cash you have, and whether your credit is ready. Nothing here commits you to anything.',
    note: { kind: 'info', title: 'You probably don\'t need 20% down', text: 'Many [[conventional|conventional loans]] allow 3–5% down, [[fha|FHA]] allows 3.5%, and [[va|VA]] and [[usda|USDA]] loans can allow 0%. Look up down payment assistance in your state too.' },
    topics: ['afford', 'downpayment', 'loantypes'],
    tasks: [['ready-range', 'See your price range', 'money'], ['ready-cash', 'List the cash you can use and what you\'ll keep in reserve', 'money'], ['ready-credit', 'Check your credit reports for free at AnnualCreditReport.com'], ['ready-dpa', 'Look up down payment assistance in your state', 'topic:downpayment'], ['ready-must', 'Write down your must-haves and deal-breakers']],
    qs: [['Yourself', ['What monthly payment still lets us save every month?', 'How much cash do we want left after closing?', 'How long do we plan to live there?']], ['A housing counselor', ['Do we qualify for any first-time or local assistance?', 'What should we fix on our credit first?']]] },
  { id: 'preapproval', name: 'Get pre-approved', who: ['Lenders or a mortgage broker'],
    about: 'A lender checks your income, debts and credit and says how much it would lend, and sends a [[le|Loan Estimate]] within three business days of your application. One lender is enough to move ahead; if you want to compare, apply with a second in the same week.',
    note: { kind: 'info', title: 'Shopping lenders pays', text: 'One in three buyers gets only one quote, but Freddie Mac found one extra quote saves about $1,500 over the life of a loan on average.' },
    topics: ['loanestimate', 'loantypes'],
    tasks: [['pre-docs', 'Gather pay stubs, W-2s or tax returns and bank statements for your lenders (not for ' + BRAND + ')'], ['pre-apply', 'Apply with a lender and get pre-approved (a second quote is optional and often saves money)'], ['pre-compare', 'Add your Loan Estimate or pre-approval letter: just drop the PDF', 'lenders'], ['pre-pick', 'Choose a lender, loan type and down payment', 'money'], ['pre-team', 'Save your loan officer\'s contact details', 'team']],
    qs: [['Lenders', ['What rate and points are you quoting, and when can I lock it?', 'What are your origination charges (Section A of the Loan Estimate)?', 'How much is mortgage insurance, and when does it end?', 'Can you match another lender\'s offer?', 'Do you offer lender credits or assistance programs?']]] },
  { id: 'search', name: 'Search with an agent', who: ['Your buyer\'s agent', 'Listing agents at showings'],
    about: 'Choose an agent and sign a [[agreement|buyer agreement]] before touring with them. Then tour, take notes and add the houses you like here to see their true cost.',
    note: { kind: 'info', title: 'Read the buyer agreement before you sign', text: 'Since August 2024, agents who use the MLS must have a written agreement with you before touring. It has to spell out exactly how they\'re paid, and commissions are negotiable.' },
    topics: ['agreement', 'selling'],
    tasks: [['s-agent', 'Talk to 2–3 agents and pick one', 'team'], ['s-agree', 'Check the buyer agreement before you sign', 'topic:agreement'], ['s-add', 'Add houses you like and rate them', 'houses'], ['s-compare', 'Compare your top picks side by side', 'compare']],
    qs: [['An agent you\'re interviewing', ['How are you paid, and what happens if the seller doesn\'t cover it?', 'How long does this agreement last, and can I end it early?', 'What have similar homes here actually sold for?']], ['At a showing', ['How old are the roof, furnace, air conditioning and water heater?', 'Has the basement ever had water?', 'What are the yearly property taxes and any HOA dues?', 'Why are the sellers moving, and how long has it been listed?']]] },
  { id: 'offer', name: 'Offer and negotiate', who: ['Your agent', 'The seller and their agent'],
    about: 'Your agent writes the offer. You decide the price, your [[earnest|earnest money]], any [[credit|seller credit]] and which [[contingency|contingencies]] to keep, such as inspection, appraisal, financing and selling your current home.',
    note: { kind: 'warn', title: 'Think twice before giving up protections', text: 'Waiving an inspection or appraisal contingency can win a bidding war but leaves you nowhere to go if problems show up later.' },
    topics: ['offer', 'appraisal', 'selling'],
    tasks: [['o-plan', 'Fill in an offer plan for the house', 'houses'], ['o-cont', 'Review the protections (contingencies) in your offer with your agent', 'topic:offer'], ['o-walk', 'Set your walk-away price before you negotiate', 'houses'], ['o-credit', 'If asking for a seller credit, check your loan\'s limit', 'houses'], ['o-track', 'Log each counteroffer until you agree', 'houses']],
    qs: [['Your agent', ['What did similar homes sell for in the last few months?', 'Has the price been cut, and how long has it been listed?', 'How much earnest money is normal here, and when could I lose it?', 'What would make our offer stronger without giving up protections?']]] },
  { id: 'contract', name: 'Under contract', who: ['Home inspector', 'Appraiser (hired by the lender)', 'Insurance agent', 'Your lender'],
    about: 'Deadlines start the day the contract is signed. The [[inspection|inspection]], [[appraisal|appraisal]] and final loan approval all happen now, and this is where most canceled deals fall apart. Track every date.',
    note: { kind: 'warn', title: 'Most deals that fall apart do it here', text: 'Agents blame inspection or repair issues for about 70% of canceled home purchases, and financing for about 28%.' },
    topics: ['inspection', 'appraisal'],
    tasks: [['c-dates', 'Enter your contract dates', 'deadlines'], ['c-inspect', 'Book the inspection right away', 'team'], ['c-report', 'Sort the inspection report: safety, big-ticket, minor', 'ask'], ['c-decide', 'Decide: ask for repairs, a credit, or walk away', 'houses'], ['c-ins', 'Get homeowners insurance quotes', 'team'], ['c-lock', 'Lock your rate if you haven\'t', 'lenders']],
    qs: [['Your inspector', ['What would you fix first?', 'What\'s near the end of its life?', 'What needs a specialist, like a roofer or electrician?']], ['Your insurance agent', ['Does the roof\'s age or condition change my price?', 'What would the price be after repairs?']]] },
  { id: 'close', name: 'Close and move in', who: ['Title or settlement company', 'Your lender', 'Your agent'],
    about: 'You\'ll get a [[cd|Closing Disclosure]] at least three business days before closing. Compare it with your Loan Estimate, send your funds safely, do a [[walkthrough|final walkthrough]], sign and get your keys.',
    note: { kind: 'stop', title: 'Before you wire any money', text: 'Never trust wiring instructions from email or text alone. Call your title company at a number you found yourself, not one in the message. If money went to the wrong place, call your bank immediately and report it at ic3.gov. Real estate fraud cost victims $275 million in 2025.' },
    topics: ['closing', 'firstyear'],
    tasks: [['cl-cd', 'Compare the Closing Disclosure with your Loan Estimate', 'topic:closing'], ['cl-wire', 'Confirm wiring instructions by phone before sending', 'team'], ['cl-walk', 'Do the final walkthrough', 'deadlines'], ['cl-docs', 'Save your closing documents', 'docs'], ['cl-util', 'Set up utilities, insurance and mail forwarding'], ['cl-after', 'Plan your first year in the home', 'firstyear']],
    qs: [['Your title company', ['Can you confirm your wiring instructions by phone?', 'What time is closing, and what should I bring?']], ['Your lender', ['Why does any number differ from my Loan Estimate?', 'When is my first payment due, and where do I send it?']]] }
];
const stageIdx = id => Math.max(0, STAGES.findIndex(s => s.id === id));

// ---------------- State ----------------
const DEFAULT_NUMS = { income: null, debts: null, cash: null, program: 'conventional', firstTime: true, score: 0, takeHome: null, spending: null, rate: 7.25, taxRate: 1.25, insMo: 150, closing: 3, autoAssume: true, buffer: 5000, saleNet: null, downPct: null };
const TEAM_ROLES = [['agent', 'Buyer\'s agent'], ['lender', 'Loan officer'], ['inspector', 'Home inspector'], ['title', 'Title or settlement company'], ['insurance', 'Homeowners insurance agent'], ['attorney', 'Real estate attorney (if used in your state)'], ['counselor', 'Housing counselor']];
const fresh = () => ({ v: 2, onboarded: false, sample: false, profile: { firstTime: true, selling: false, cobuyer: false, state: '', names: ['You', 'Co-buyer'] }, stage: 'ready', viewStage: null, done: {}, nums: { ...DEFAULT_NUMS },
  houses: [], chat: [], lenders: [], team: {}, docs: {}, contract: { houseId: '', signed: '', closing: '', items: null }, sale: { value: null, balance: null, pi: null, rate: 4, months: 3, commission: 5.5, transfer: 1, other: 3000, monthlyNow: null }, agreeCheck: {}, firstyear: {}, lastLearn: 'roadmap', lastOrg: 'money' });
function normalize(s) {
  const f = fresh();
  if (!s || (s.v !== 1 && s.v !== 2)) return f;
  const out = { ...f, ...s, v: 2 };
  out.profile = { ...f.profile, ...(s.profile || {}) };
  out.nums = { ...f.nums, ...(s.nums || {}) };
  out.contract = { ...f.contract, ...(s.contract || {}) };
  out.sale = { ...f.sale, ...(s.sale || {}) };
  out.houses = (s.houses || []).map(h => ({ status: 'considering', ratings: [0, 0], offer: {}, repairs: [], showing: {}, ...h }));
  return out;
}
const SAMPLE = () => normalize({ ...fresh(), v: 2, onboarded: true, sample: true, profile: { firstTime: true, selling: false, cobuyer: true, state: 'PA', names: ['Jordan', 'Sam'] }, stage: 'offer',
  done: { 'ready-range': 1, 'ready-cash': 1, 'ready-credit': 1, 'ready-dpa': 1, 'ready-must': 1, 'pre-docs': 1, 'pre-apply': 1, 'pre-compare': 1, 'pre-pick': 1, 'pre-team': 1, 's-agent': 1, 's-agree': 1, 's-add': 1, 's-compare': 1, 'o-plan': 1, 'o-walk': 1 },
  nums: { ...DEFAULT_NUMS, income: 138000, debts: 450, cash: 62000, score: 740, takeHome: 8200, spending: 3500, approved: 420000, downPct: 10 },
  costBasis: 'l2',
  scorePrefs: { top: ['space', 'condition', 'location'], musts: [{ id: 'm1', label: 'Main-floor laundry' }, { id: 'm2', label: 'Fenced yard for the dog' }, { id: 'm3', label: 'Under 30 minutes to work' }] },
  houses: [
    { id: 'h1', address: '12 Sample Lane', price: 365000, tax: 5400, taxSrc: 'listing', ins: 1500, floodZone: 'X', dom: 24, mkt: { comp: 'normal' }, sqftListing: 1650, sqftRecords: 1430, basementSqft: 220, lastSale: { price: 262000, date: '2024-08-16' },
      research: { sample: true, date: '2026-12-06', tax: { annual: 5650, year: 2026, source: 'County tax records', url: '' }, insurance: { annualLow: 1400, annualHigh: 2100, basis: 'State averages for similar homes' }, flood: { zone: 'X' }, hoa: { none: true }, location: [{ title: 'Rail line', what: 'A freight line runs about a quarter mile north; ask how often trains pass at night.' }, { title: 'Park', what: 'A town park with a playground is a five-minute walk away.' }] },
      hoa: 0, credit: 0, transfer: 1, notes: 'Bright kitchen. Roof looked newer. Small yard but fenced. Basement smelled a little musty.', status: 'offer', ratings: [4, 5], tour: '2026-12-06',
      score: { space: 4, layout: 5, condition: 4, kitchen: 5, storage: 3, outdoor: 3, location: 5, street: 4, gut: 5 }, musts: { m1: true, m2: true, m3: true },
      offer: { price: 355000, walkAway: 368000, earnest: 5000, credit: 6000, cont: { inspection: true, appraisal: true, financing: true }, closeDate: '2027-02-12' },
      rounds: [{ who: 'you', status: 'sent', date: '2026-12-12', price: 355000, credit: 6000 }, { who: 'seller', status: 'counter', date: '2026-12-13', price: 362000, credit: 4000, notes: 'Seller wants to close by Feb 15.' }],
      repairs: [], showing: { roof: 'ok', ceilings: 'ok', basement: 'concern', hvac: 'ok', light: 'ok' },
      ai: { date: '2026-12-09', pros: ['Kitchen and roof are both recent, so fewer big costs in the first years', 'Inside your pre-approval with room for a counteroffer'], cons: ['Past basement water: budget for a dehumidifier and keep an eye on the sump pump', 'Smaller yard than your other favorite'], ask: ['Has the sump pump ever failed during a storm?', 'How old is the water heater?', 'Any offers already on the table?'] },
      beds: 3, baths: 2, sqft: 1650, year: 1988, highlights: ['Updated kitchen with new appliances', 'Fenced backyard', 'Walk to the park'],
      docs: [{ id: 'f1', kind: 'listing', name: 'Listing screenshot.png', date: '2026-12-04', summary: 'A 3-bedroom, 2-bath colonial with an updated kitchen and a fenced yard.', items: [] },
        { id: 'f2', kind: 'disclosure', name: 'Seller disclosure.pdf', date: '2026-12-08', summary: 'The seller reports water in the basement after heavy rain in 2019 and a sump pump added in 2020. Roof replaced in 2017.', items: [{ level: 'big', title: 'Past basement water', what: 'Water came in during heavy rain in 2019; a sump pump was added. Ask the inspector to check for moisture.' }, { level: 'info', title: 'Roof replaced in 2017', what: 'A newer roof should have years of life left.' }] },
        { id: 'f5', kind: 'other', name: 'Insurance quote.pdf', date: '2026-12-10', summary: 'A homeowners quote of $1,500 a year with a $1,000 deductible and $380,000 of dwelling coverage.', items: [] }] },
    { id: 'h2', address: '48 Example Court', price: 410000, tax: 7200, ins: 1700, hoa: 45, floodZone: 'X', year: 1962, credit: 0, transfer: 1, dom: 63, mkt: { cut: 10000, comp: 'slow' }, notes: 'Bigger yard, older furnace. HOA covers snow removal. Laundry is in the basement.', status: 'toured', ratings: [4, 3], tour: '2026-12-07',
      research: { sample: true, date: '2026-12-07', tax: { annual: 7200, year: 2026, source: 'County tax records', url: '' }, insurance: { annualLow: 1500, annualHigh: 2300, basis: 'State averages for similar homes' }, flood: { zone: 'X' }, hoa: { monthly: 45, what: 'Snow removal and common areas' }, location: [{ title: 'Busy road', what: 'The corner lot faces a road that carries school traffic in the morning.' }] },
      score: { space: 5, layout: 3, condition: 2, kitchen: 3, storage: 5, outdoor: 5, location: 3, street: 2, gut: 3 }, musts: { m1: false, m2: true, m3: true },
      offer: {}, repairs: [], showing: { roof: 'ok', ceilings: 'ok', basement: 'ok', hvac: 'concern', light: 'ok' }, beds: 4, baths: 2.5, sqft: 2100, year: 1964, highlights: ['Large corner lot', 'Finished basement', 'Price reduced $10,000'],
      docs: [{ id: 'f3', kind: 'listing', name: 'Listing.pdf', date: '2026-12-05', summary: 'A 4-bedroom split-level on a corner lot with a finished basement. The price was cut by $10,000 after 45 days.', items: [{ level: 'big', title: 'Original furnace', what: 'The listing says the furnace is original to a 1994 update; budget for a replacement.' }] }] },
    { id: 'h3', address: '7 Demo Road', price: 389000, tax: 6100, taxSrc: 'listing', hoa: 0, credit: 0, transfer: 1, dom: 3, mkt: { comp: 'hot' }, notes: 'Just listed. Open house Saturday; agent expects several offers.', status: 'considering', ratings: [0, 0],
      research: { sample: true, date: '2026-12-15', tax: { annual: 6100, year: 2026, source: 'Listing', url: '' }, insurance: { annualLow: 1450, annualHigh: 2150, basis: 'State averages for similar homes' }, flood: { zone: 'AE' }, hoa: { none: true }, location: [{ title: 'Flood zone', what: 'The back of the lot is in a high-risk flood zone, so a lender will require flood insurance.' }] },
      floodZone: 'AE', flood: 1100, score: { space: 4, kitchen: 4, location: 4 }, musts: { m1: true },
      offer: {}, repairs: [], beds: 3, baths: 2.5, sqft: 1820, year: 2004, highlights: ['Main-floor laundry', 'Two-car garage', 'Backs onto a creek'],
      docs: [{ id: 'f4', kind: 'listing', name: 'Listing link', date: '2026-12-15', summary: 'A 3-bedroom townhouse-style single with a two-car garage, listed three days ago.', items: [{ level: 'big', title: 'High-risk flood zone', what: 'Part of the lot is in flood zone AE. Flood insurance will be required; get a quote before you offer.' }] }] },
    { id: 'h4', address: '230 Placeholder Ave', price: 349000, tax: 5900, hoa: 0, credit: 0, transfer: 1, notes: 'Backs onto a four-lane road; too loud in the yard. Passed.', status: 'passed', ratings: [2, 2], tour: '2026-11-30', score: { street: 1, gut: 2 }, offer: {}, repairs: [], beds: 3, baths: 1.5, sqft: 1400, year: 1972, docs: [] }],
  lenders: [
    { id: 'l1', name: 'Sample Bank', program: 'conventional', rate: 6.875, apr: 7.02, origination: 1850, lenderCredit: 0, cashToClose: 49400, monthly: 2840, five: 178900, fivePrincipal: 21800, lock: '', notes: 'Quoted with no points.' },
    { id: 'l2', name: 'Example Credit Union', program: 'conventional', rate: 6.75, apr: 6.98, origination: 3100, lenderCredit: 0, cashToClose: 50650, monthly: 2810, five: 177200, fivePrincipal: 22300, lock: '', notes: '0.5 point included in Section A. Will lock for 45 days at no cost.' }],
  team: { agent: { name: 'Pat Example', company: 'Sample Realty', phone: '', email: '' }, lender: { name: 'Riley Sample', company: 'Example Credit Union', phone: '', email: '' }, inspector: { name: 'Casey Demo', company: 'Demo Home Inspections', phone: '', email: '' }, insurance: { name: 'Morgan Sample', company: 'Sample Insurance Agency', phone: '', email: '' } },
  chat: [{ role: 'user', content: 'The seller countered at $362,000 with a $4,000 credit. What does that do to our monthly payment and cash?' },
    { role: 'assistant', content: 'Compared with your offer of $355,000 with a $6,000 credit, their counter adds about $45 a month and about $2,700 to your cash to close, since the price is higher and the credit is smaller. It is still inside your $420,000 pre-approval and under your $368,000 walk-away price. Before you answer, ask your agent what similar homes have sold for, and whether the seller would trade a little price for the closing date they want.' },
    { role: 'user', content: 'Is the flood zone at 7 Demo Road a big deal?' },
    { role: 'assistant', content: 'It changes the cost. Zone AE is high-risk, so your lender will require flood insurance; ' + BRAND + ' is using a $1,100 a year planning number, about $92 a month on top of the payment. A real quote could be higher or lower, so get one before you offer, and ask the seller for any elevation certificate or past flood claims.' }],
  docs: { preapproval: 'have', le: 'have', agreement: 'have' } });

// The sample buyer at any of the six steps, so visitors can see what each step looks like. Dates are relative to today.
function sampleAt(stage) {
  const s = SAMPLE(), d = n => addDays(todayISO(), n), at = stageIdx(stage);
  s.stage = stage;
  if (stage === 'offer') return s;
  s.done = Object.fromEntries(STAGES.slice(0, at).flatMap(x => x.tasks.map(t => [t[0], 1])));
  if (stage === 'ready') { Object.assign(s, { houses: [], lenders: [], costBasis: '', chat: [], docs: {}, team: {} }); s.nums.approved = null; s.done = { 'ready-range': 1 }; return s; }
  if (stage === 'preapproval') { Object.assign(s, { houses: [], chat: [], docs: { preapproval: 'have' } }); s.team = { lender: s.team.lender }; s.done['pre-docs'] = 1; s.done['pre-apply'] = 1; return s; }
  if (stage === 'search') { s.houses.forEach(h => { h.rounds = []; h.offer = {}; if (h.status === 'offer') h.status = 'favorite'; }); s.chat = s.chat.slice(2); s.done['s-agent'] = 1; s.done['s-agree'] = 1; s.done['s-add'] = 1; return s; }
  // Under contract, and closing: 12 Sample Lane was accepted at $360,000 with a $5,000 credit.
  const h = s.houses[0], close = stage === 'close', signed = d(close ? -40 : -12);
  h.rounds = [{ who: 'you', status: 'sent', date: addDays(signed, -4), price: 355000, credit: 6000 }, { who: 'seller', status: 'counter', date: addDays(signed, -3), price: 362000, credit: 4000, notes: 'Seller wants to close by Feb 15.' },
    { who: 'you', status: 'sent', date: addDays(signed, -2), price: 360000, credit: 5000 }, { who: 'seller', status: 'accepted', date: addDays(signed, -1), price: 360000, credit: 5000 }];
  h.status = 'contract';
  h.offer = { ...h.offer, price: 360000, credit: 8500, closeDate: d(close ? 6 : 30) };
  h.repairs = [{ id: 'r1', title: 'Sump pump near the end of its life', level: 'big', cost: 900, decision: 'credit' }, { id: 'r2', title: 'No GFCI outlets in the kitchen and baths', level: 'safety', cost: 450, decision: 'credit' },
    { id: 'r3', title: 'Water heater is 14 years old', level: 'big', cost: 1800, decision: 'credit' }, { id: 'r4', title: 'Loose railing on the deck stairs', level: 'safety', cost: 350, decision: 'repair' }, { id: 'r5', title: 'Gutters need cleaning', level: 'minor', cost: 200, decision: 'accept' }];
  h.deal = { signed, closing: h.offer.closeDate, conts: [{ id: 'earnest', days: 3 }, { id: 'inspection', days: 10 }, { id: 'appraisal', days: 21 }, { id: 'financing', days: 30 }, { id: 'title', days: 0 }],
    st: { earnest: { s: 'ok', date: addDays(signed, 2) }, inspection: { s: 'resolved', date: addDays(signed, 8) }, ...(close ? { appraisal: { s: 'ok', value: 362000, date: addDays(signed, 18) }, financing: { s: 'ok', date: addDays(signed, 27) } } : {}) },
    asks: [{ kind: 'credit', amount: 4000, status: 'counter', counter: 3500, date: addDays(signed, 7) }] };
  h.deal.asks[0].status = 'agreed';
  h.docs = h.docs.concat([{ id: 'f6', kind: 'inspection', name: 'Home inspection report.pdf', date: addDays(signed, 6), summary: 'A full inspection of 12 Sample Lane. Two safety items, two bigger repairs coming up, and routine upkeep.', items: [{ level: 'safety', title: 'No GFCI outlets in the kitchen and baths', what: 'Outlets near water should have ground-fault protection. An electrician can add them for a few hundred dollars.' }, { level: 'big', title: 'Water heater is 14 years old', what: 'Most last 10 to 15 years. Budget for a replacement soon.' }] }]);
  s.houses[2].status = 'passed'; s.houses[2].notes = 'Went with 12 Sample Lane instead.';
  s.contract = { houseId: 'h1', signed, closing: h.offer.closeDate, items: null };
  s.docs = { ...s.docs, contract: 'have', inspection: 'have', ...(close ? { commitment: 'have', insurance: 'have', cd: 'have' } : {}) };
  s.chat = [{ role: 'user', content: 'The inspection found about $3,700 of issues. Should we ask for a credit or for repairs?' },
    { role: 'assistant', content: 'Either can work. A credit lowers your cash to close and lets you pick your own contractors after closing; your loan lets the seller pay up to about $21,600 toward your costs here, so a $4,000 credit fits. Repairs keep your cash the same but you rely on the seller\'s contractor, so ask for receipts and check the work at the final walkthrough. The safety items (the outlets and the railing) are the strongest to ask about. Your agent can tell you what sellers nearby usually agree to.' }];
  h.projects = [{ id: 'sp1', title: 'Replace the water heater (from the inspection)', when: 'before', cost: 1400, done: close, added: addDays(signed, 9) },
    { id: 'sp2', title: 'Paint the two smaller bedrooms', when: 'before', cost: 900, done: false, added: addDays(signed, 10) },
    { id: 'sp3', title: 'Seal the basement walls (musty smell)', when: 'first', cost: 2500, done: false, added: addDays(signed, 10) },
    { id: 'sp4', title: 'Fence the back yard', when: 'later', cost: 6000, done: false, added: addDays(signed, 12) }];
  Object.assign(s.done, { 'c-dates': 1, 'c-inspect': 1, 'c-report': 1, 'c-decide': 1 });
  return s;
}
// Turn the sample's contract into a deadline list once S is the sample.
function finishSample() {
  if (S.contract && S.contract.houseId && !S.contract.items) { S.contract.items = contractTemplate(); S.contract.items.forEach(it => { const w = itemDate(it); if (w && w < todayISO()) it.done = true; }); }
}

// ---------------- Account and projects ----------------
// A copy of the account and project lives in this browser. On keystimate.app a signed-in account (A.cloud) also saves
// to the server: see auth.js. Without the server (artifact, tests) the browser copy is the account.
const ACCT = 'keyday-account-v1';
const projKey = id => KEY + ':' + id;
let A;
try { A = JSON.parse(localStorage.getItem(ACCT)); } catch (e) { A = null; }
A = { email: '', paid: false, signedIn: false, paidOn: '', projects: [], active: '', ...(A || {}) };
const saveAcct = () => { try { localStorage.setItem(ACCT, JSON.stringify(A)); } catch (e) {} };
// Accounts saved before passes existed used paid/paidOn: carry them over as a 3-month pass.
if (A.paid && !A.pass) { A.pass = { id: 'm3', start: A.paidOn || new Date().toISOString().slice(0, 10), autoRenew: false }; A.ai = A.ai || { credits: 0, free: {} }; saveAcct(); }
if (A.pass && PASS_RENAMED[A.pass.id]) { A.pass.id = PASS_RENAMED[A.pass.id]; saveAcct(); }
const canPortal = () => !!A.signedIn; // a free account opens the portal; plans.js limits what it can do
// Earlier prototype versions kept one plan under KEY. Keep it as the first project.
if (!A.projects.length) {
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch (e) { old = null; }
  if (old && old.onboarded && !old.sample) { A.projects = [{ id: 'p1', name: 'My home purchase' }]; A.active = 'p1'; try { localStorage.setItem(projKey('p1'), JSON.stringify(old)); } catch (e) {} saveAcct(); }
}
const loadProject = id => { let s = null; try { s = JSON.parse(localStorage.getItem(projKey(id))); } catch (e) { s = null; } return normalize(s); };
let S = A.active ? loadProject(A.active) : normalize(null);
const save = () => { if (S.demo || !A.active) return; try { localStorage.setItem(projKey(A.active), JSON.stringify(S)); } catch (e) {} if (A.cloud) cloudQueue(); };
const names = () => S.profile.cobuyer ? S.profile.names : [S.profile.names[0] || 'You'];

// ---------------- Calculations ----------------
const usableCash = () => (S.nums.cash || 0) + (S.profile.selling ? S.nums.saleNet || 0 : 0);
function afford(limits) {
  const N = S.nums;
  return C.affordability({ program: N.program, firstTime: !!N.firstTime, score: N.score || 0, rate: (N.rate || 0) / 100, termYears: 30,
    propertyTaxRate: (N.taxRate || 0) / 100, insuranceMonthly: N.insMo || 0, hoaMonthly: 0, vaSubsequent: !!N.vaSubsequent, vaExempt: !!N.vaExempt,
    closingCostRate: (N.closing || 0) / 100, movingBuffer: N.buffer || 0, cashForPurchase: usableCash(),
    grossMonthlyIncome: (N.income || 0) / 12, housingRatioLimit: limits[0], debtRatioLimit: limits[1], monthlyDebts: N.debts || 0,
    takeHomeMonthly: N.takeHome || 1e9, monthlySpending: N.takeHome ? N.spending || 0 : 0, monthlyCushion: 0 });
}
const priceUsed = h => (h.offer && h.offer.price) || h.price || 0;
const DEFAULT_FEES = [
  { id: 'lender', label: 'Lender fees (origination, underwriting, processing)', amount: 2000 },
  { id: 'appraisal', label: 'Appraisal', amount: 650 },
  { id: 'title', label: 'Title search and settlement services', amount: 2600 },
  { id: 'lendertitle', label: 'Lender\'s title insurance', amount: 1200 },
  { id: 'recording', label: 'Recording and government fees', amount: 300 },
  { id: 'other', label: 'Other (credit report, flood check, tax service)', amount: 750 }];
const PLAN = { ownerTitle: 0.0013, insPre: 12, insEsc: 2, taxEsc: 3, perDiem: 15 };
const basisLender = () => S.lenders.find(l => l.id === S.costBasis) || null;
const rateUsed = () => { const l = basisLender(); return l && l.rate ? l.rate : S.nums.rate || 0; };
function feeList() {
  const l = basisLender();
  const fees = (S.fees || DEFAULT_FEES).map(f => ({ ...f }));
  if (l) {
    const lf = fees.find(f => f.id === 'lender');
    if (lf && l.origination != null) { lf.amount = l.origination; lf.label = `Lender fees, from ${l.name || 'your lender'}`; lf.fromLe = true; }
    if (l.lenderCredit) fees.push({ id: 'lcredit', label: `Lender credits, from ${l.name || 'your lender'}`, amount: -Math.abs(l.lenderCredit), fromLe: true });
  }
  return fees;
}
// Your own agent's pay, from your buyer agreement. Most sellers still cover it; if this seller won't, you pay it at closing.
// Seller-paid buyer-agent pay doesn't count against the loan's seller-credit limit, so it isn't added to concessions.
function agentFee(h) {
  const pct = Number(S.nums.agentPct) || 0, sp = (h.offer || {}).sellerPays || {};
  if (!pct || sp.agent !== false) return [];
  return [{ id: 'agent', label: `Your agent's pay, not covered by the seller (${pct}% of price, from your buyer agreement)`, amount: priceUsed(h) * pct / 100 }];
}
// Everything the seller agrees to pay toward the buyer's costs: the credit plus specific costs the seller covers.
function concessions(h) {
  const o = h.offer || {}, sp = o.sellerPays || {}, price = priceUsed(h), tr = houseIn(h).transferPct;
  const credit = Number(o.credit != null && o.credit !== '' ? o.credit : h.credit) || 0;
  const parts = [['Seller credit', credit]];
  if (sp.transfer) parts.push(['Your share of transfer tax', price * tr / 100]);
  if (sp.ownerTitle) parts.push(['Owner\'s title insurance', price * PLAN.ownerTitle]);
  if (sp.hoa) parts.push(['HOA dues', Number(sp.hoa) || 0]);
  if (sp.other) parts.push(['Other closing costs', Number(sp.other) || 0]);
  return { parts: parts.filter(p => p[1] > 0), total: parts.reduce((s, p) => s + (p[1] || 0), 0) };
}
function houseCost(h) { return houseCostAt(h, {}); }
function houseCostAt(h, o) {
  const hh = o.price != null || o.credit != null ? { ...h, offer: { ...(h.offer || {}), ...(o.price != null ? { price: o.price } : {}), ...(o.credit != null ? { credit: o.credit } : {}) } } : h;
  const avail = Math.max(0, usableCash() - (S.nums.buffer || 0));
  const d = o.downPct != null ? o.downPct : S.nums.downPct;
  let r = houseCost1(hh, avail);
  if (o.downPct === -1) return r;
  if (d == null || d === '' || (d <= 0 && o.downPct == null)) return r;
  // Find the least cash that reaches the planned down payment. Down payment rises with cash, but the seller-credit
  // limit steps up at 10% and 25% down, so a straight formula can land on the wrong side of a step; halving is safe.
  const goal = d / 100;
  if (r.downRate <= goal + 1e-6) { r.short = r.downRate < goal - 0.002; return r; }
  let lo = 0, hi = avail;
  for (let i = 0; i < 40 && hi - lo > 1; i++) { const mid = (lo + hi) / 2; if (houseCost1(hh, mid).downRate >= goal + 1e-9) hi = mid; else lo = mid; }
  r = houseCost1(hh, hi); r.short = false;
  return r;
}
// Every per-house input, with where it came from. A number the buyer typed or a document stated always wins;
// then the house's state averages (while the Money assumptions are on automatic); then the Money assumptions.
function houseIn(h) {
  const N = S.nums, price = priceUsed(h), code = houseState(h), st = stateCosts(code, price), auto = N.autoAssume !== false;
  const tax = h.tax ? [h.tax, h.taxSrc || 'user', false] : st && auto ? [price * st.taxRate / 100, 'state', true] : [price * (N.taxRate || 0) / 100, 'assumed', true];
  const ins = h.ins != null ? [h.ins, h.insSrc || 'user'] : st && auto ? [st.insYear, 'state'] : [(N.insMo || 0) * 12, 'assumed'];
  return { code, st, tax: tax[0], taxSrc: tax[1], taxEst: tax[2], insYear: ins[0], insSrc: ins[1],
    transferPct: h.transfer != null ? h.transfer : st ? st.transferPct : 1, transferSrc: h.transfer != null ? 'user' : st ? 'state' : 'assumed', loanTaxPct: st ? st.loanTaxPct : 0 };
}
function houseCost1(h, cash) {
  const N = S.nums, hi = houseIn(h);
  return C.houseCost({ price: priceUsed(h), annualTax: hi.tax, insuranceYear: hi.insYear, hoaMonthly: h.hoa || 0, sellerCredit: concessions(h).total,
      floodYear: h.flood || 0, floodZone: h.floodZone || '', appraisedValue: h.appraised || null },
    { program: N.program, firstTime: !!N.firstTime, score: N.score || 0, cash, vaSubsequent: !!N.vaSubsequent, vaExempt: !!N.vaExempt, rate: rateUsed() / 100, pointsRate: 0, termYears: 30,
      fixedFees: feeList().concat(agentFee(h)), ownerTitleRate: PLAN.ownerTitle, buyerTransferTaxRate: hi.transferPct / 100, loanTaxRate: hi.loanTaxPct / 100,
      insurancePrepaidMonths: PLAN.insPre, taxDueMonths: 0, insuranceEscrowMonths: PLAN.insEsc, taxEscrowMonths: PLAN.taxEsc, aggregateAdjustmentMonths: 0, perDiemDays: PLAN.perDiem, daysPerYear: 360,
      cashCovers: 'down payment + closing costs', grossMonthlyIncome: (N.income || 0) / 12, monthlyDebts: N.debts || 0, housingRatioLimit: 0.28, debtRatioLimit: 0.43 });
}

// ---------------- Dates ----------------
const todayISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const parseD = s => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return y ? new Date(y, m - 1, d) : null; };
const iso = d => d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10) : '';
const addDays = (s, n) => { const d = parseD(s); if (!d) return ''; d.setDate(d.getDate() + n); return iso(d); };
// For the Closing Disclosure waiting period, business days are every day except Sundays and federal holidays.
function minusTridDays(s, n) { const d = parseD(s); if (!d) return ''; let k = 0; while (k < n) { d.setDate(d.getDate() - 1); if (d.getDay() !== 0) k++; } return iso(d); }
const nice = s => { const d = parseD(s); return d ? d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : '—'; };
const daysFrom = s => { const d = parseD(s), t = parseD(todayISO()); return d ? Math.round((d - t) / 86400000) : null; };
const rel = n => n == null ? '' : n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? `in ${n} days` : `${-n} days ago`;

// ---------------- Rule findings + dialogs ----------------
const LV = { stop: 'Not allowed', warn: 'Check with your lender', info: 'Good to know' };
const shown = {}, SEEN = new Set();
let lastFind = [];
function drawFindings(el, list, where) {
  if (!el) return; shown[where] = list;
  el.innerHTML = list.length ? '<div style="margin-top:12px">' + list.map((f, i) => `<div class="fd ${f.level}"><span><b>${esc(f.title)}</b>${esc(f.change || '')}</span><button type="button" data-why="${where}:${i}">Why?</button></div>`).join('') + '</div>' : '';
  lastFind = list.map(f => ({ ...f, where }));
}
function openDlg(label, title, msg, change, src) {
  $('dlg-l').textContent = label; $('dlg-t').textContent = title; $('dlg-m').textContent = msg; $('dlg-c').textContent = change || '';
  $('dlg-s').innerHTML = src || '';
  const d = $('dlg'); try { if (!d.open) d.showModal(); } catch (e) { d.setAttribute('open', ''); }
}
function openRule(f) {
  openDlg(LV[f.level], f.title, f.message, f.change, !f.source ? 'This is a comfort guideline, not a lender rule.' : f.source.url ? `Source: <a href="${esc(f.source.url)}" target="_blank" rel="noopener">${esc(f.source.label)}</a>` : esc(f.source.label));
}
function autoPop() {
  const fresh = lastFind.find(f => f.level !== 'info' && !SEEN.has(f.where + f.id));
  lastFind.forEach(f => { if (f.level !== 'info') SEEN.add(f.where + f.id); });
  if (fresh) openRule(fresh);
}
async function copyText(text, what) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { ok = false; }
  if (ok) { openDlg('Copied', what + ' copied', 'Paste it into a text, email or note.', '', ''); return; }
  openDlg('Copy', what, 'Select the text below and copy it.', '', '');
  const ta = document.createElement('textarea'); ta.value = text; ta.readOnly = true; ta.style.minHeight = '180px'; $('dlg-s').appendChild(ta); setTimeout(() => ta.select(), 50);
}

// ---------------- Shared UI pieces ----------------
const H1 = (t, sub, tag) => `<div class="row" style="justify-content:space-between;margin-bottom:6px"><h1 style="font-size:clamp(28px,4vw,38px)">${t}</h1>${tag || (S.sample ? '<span class="sample-tag">Sample buyer</span>' : '')}</div>${sub ? `<p style="margin:0 0 18px;color:var(--mute)">${sub}</p>` : ''}`;
const nextCard = (text, route, label) => `<section class="card nextup"><div class="k">What happens next</div><p style="margin:4px 0 12px;font-size:16px">${text}</p>${route ? `<button type="button" class="btn pri" data-go="${route}">${label}</button>` : ''}</section>`;
const fieldN = (attr, key, value, label, unit, hint, ph) => {
  const shownV = value == null || value === '' ? '' : unit === '$' ? Number(value).toLocaleString('en-US') : value;
  return `<label class="f"><span>${label}</span><span class="in">${unit === '$' ? '<i>$</i>' : ''}<input type="text" inputmode="decimal" ${attr}="${key}" data-u="${unit}" value="${esc(shownV)}" placeholder="${esc(ph || '')}">${unit === '%' ? '<i>%</i>' : unit === 'mo' ? '<i>/mo</i>' : ''}</span>${hint ? `<small>${hint}</small>` : ''}</label>`;
};
const fieldT = (attr, key, value, label, type, hint, ph) => `<label class="f"><span>${label}</span><span class="in"><input type="${type || 'text'}" ${attr}="${key}" value="${esc(value || '')}" placeholder="${esc(ph || '')}"${type === 'tel' ? ' inputmode="tel"' : ''}></span>${hint ? `<small>${hint}</small>` : ''}</label>`;
const STATES = ['AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'];
