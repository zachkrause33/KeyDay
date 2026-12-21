// ---------------- What changes from state to state ----------------
// tax:  effective property tax rate, % of home value (Tax Foundation, 2024 Census ACS data; DC from Tax Foundation 2026 facts).
// ins:  average yearly homeowners insurance for $300,000 of dwelling coverage (Insurance.com, 2026).
// tt:   typical total transfer tax, % of price, state plus common local add-ons; pay: who customarily pays it.
// mt:   mortgage recording or intangible tax the buyer pays, % of the loan.
// reset: the state caps yearly assessment increases and the cap resets when a home sells,
//        so the seller's tax bill can be far below what a buyer will pay.
// note: what the state average can't capture. Every number is a planning estimate; the town, county and lender set the real ones.
const STATE_AS_OF = 'December 2026';
const STATE_SOURCES = {
  tax: { label: 'Tax Foundation effective property tax rates (2024 Census data), via Rocket Mortgage', url: 'https://www.rocketmortgage.com/learn/property-taxes-by-state' },
  ins: { label: 'Insurance.com average homeowners premiums by state, 2026', url: 'https://www.insurance.com/home-and-renters-insurance/home-insurance-basics/average-homeowners-insurance-rates-by-state.aspx' },
  tt: { label: 'Clever Real Estate, transfer taxes by state, with state and local notes', url: 'https://www.listwithclever.com/transfer-taxes/' },
  mt: { label: 'SmartAsset and state revenue departments, mortgage recording taxes', url: 'https://smartasset.com/mortgage/mortgage-taxes' },
  reset: { label: 'Lincoln Institute of Land Policy, assessment limits', url: 'https://www.lincolninst.edu/publications/land-lines-magazine/articles/assessment-limits-create-tax-disparities-that-obstruct-homeownership/' }
};
const STATE_DATA = {
  AL: { n: 'Alabama', tax: 0.37, ins: 3716, tt: 0.10, pay: 'buyer', mt: 0.15 },
  AK: { n: 'Alaska', tax: 0.94, ins: 1492, tt: 0, pay: 'none' },
  AZ: { n: 'Arizona', tax: 0.48, ins: 2397, tt: 0, pay: 'none', note: 'Only a small flat recording fee, no percentage tax.' },
  AR: { n: 'Arkansas', tax: 0.56, ins: 3195, tt: 0.33, pay: 'seller', reset: true },
  CA: { n: 'California', tax: 0.70, buyerTax: 1.10, ins: 1653, tt: 0.11, pay: 'seller', reset: true, note: 'Your tax resets to about 1% of the price plus local bonds and fees (Prop 13). Some cities add their own transfer tax.' },
  CO: { n: 'Colorado', tax: 0.50, ins: 5511, tt: 0.01, pay: 'buyer', note: 'A few mountain towns add a transfer tax of 1% or more.' },
  CT: { n: 'Connecticut', tax: 1.54, ins: 2132, tt: 1.00, pay: 'seller' },
  DE: { n: 'Delaware', tax: 0.54, ins: 1461, tt: 4.00, pay: 'split', note: 'Usually split 50/50. First-time buyers can get a break on the state share.' },
  DC: { n: 'Washington, DC', tax: 0.60, ins: 1558, tt: 1.10, pay: 'buyer', dc: true, note: 'The buyer customarily pays the recordation tax: 1.1%, or 1.45% at $400,000 and up. The seller pays the transfer tax.' },
  FL: { n: 'Florida', tax: 0.78, ins: 8471, tt: 0.70, pay: 'seller', mt: 0.55, reset: true, note: 'The seller\'s Save Our Homes cap and homestead exemption end at sale. Insurance varies hugely by distance from the coast.' },
  GA: { n: 'Georgia', tax: 0.79, ins: 2301, tt: 0.10, pay: 'seller', mt: 0.30, reset: true, note: 'The intangible recording tax on the loan is usually passed to the buyer.' },
  HI: { n: 'Hawaii', tax: 0.29, ins: 738, tt: 0.20, pay: 'seller' },
  ID: { n: 'Idaho', tax: 0.50, ins: 2412, tt: 0, pay: 'none' },
  IL: { n: 'Illinois', tax: 1.88, ins: 2802, tt: 0.15, pay: 'seller', note: 'Chicago adds a city tax that the buyer pays (0.75%).' },
  IN: { n: 'Indiana', tax: 0.76, ins: 2869, tt: 0, pay: 'none' },
  IA: { n: 'Iowa', tax: 1.33, ins: 3148, tt: 0.16, pay: 'buyer' },
  KS: { n: 'Kansas', tax: 1.21, ins: 5289, tt: 0, pay: 'none' },
  KY: { n: 'Kentucky', tax: 0.74, ins: 4471, tt: 0.10, pay: 'seller' },
  LA: { n: 'Louisiana', tax: 0.55, ins: 5185, tt: 0, pay: 'none', note: 'New Orleans charges a small transfer fee.' },
  ME: { n: 'Maine', tax: 0.98, ins: 1299, tt: 0.44, pay: 'split' },
  MD: { n: 'Maryland', tax: 0.92, ins: 2242, tt: 1.50, pay: 'split', reset: true, note: '0.5% state transfer tax plus county transfer and recordation taxes, which vary a lot by county. First-time buyers pay less of the state share.' },
  MA: { n: 'Massachusetts', tax: 1.00, ins: 2112, tt: 0.46, pay: 'seller' },
  MI: { n: 'Michigan', tax: 1.19, ins: 3071, tt: 0.86, pay: 'seller', reset: true, note: 'Taxable value "uncaps" the year after a sale, so taxes often jump.' },
  MN: { n: 'Minnesota', tax: 1.00, ins: 3333, tt: 0.33, pay: 'seller', mt: 0.24 },
  MS: { n: 'Mississippi', tax: 0.58, ins: 2602, tt: 0, pay: 'none' },
  MO: { n: 'Missouri', tax: 0.89, ins: 3783, tt: 0, pay: 'none' },
  MT: { n: 'Montana', tax: 0.61, ins: 3221, tt: 0, pay: 'none' },
  NE: { n: 'Nebraska', tax: 1.44, ins: 5513, tt: 0.23, pay: 'seller' },
  NV: { n: 'Nevada', tax: 0.50, ins: 1876, tt: 0.39, pay: 'seller', note: 'Clark County (Las Vegas) is higher, about 0.51%.' },
  NH: { n: 'New Hampshire', tax: 1.50, ins: 1324, tt: 1.50, pay: 'split' },
  NJ: { n: 'New Jersey', tax: 1.88, ins: 1449, tt: 0.80, pay: 'seller', note: 'Homes over $1 million carry an extra transfer charge; check who pays it.' },
  NM: { n: 'New Mexico', tax: 0.63, ins: 3497, tt: 0, pay: 'none', reset: true },
  NY: { n: 'New York', tax: 1.30, ins: 1844, tt: 0.40, pay: 'seller', mt: 1.05, ny: true, note: 'The buyer pays a mortgage recording tax of about 0.75% to 1.3% of the loan by county (1.8% to 1.925% in New York City) and a 1% "mansion tax" at $1 million and up.' },
  NC: { n: 'North Carolina', tax: 0.66, ins: 3799, tt: 0.20, pay: 'seller' },
  ND: { n: 'North Dakota', tax: 0.92, ins: 2846, tt: 0, pay: 'none' },
  OH: { n: 'Ohio', tax: 1.36, ins: 2109, tt: 0.10, pay: 'seller', note: 'Counties can charge up to 0.4%.' },
  OK: { n: 'Oklahoma', tax: 0.79, ins: 5378, tt: 0.15, pay: 'seller', mt: 0.10, reset: true },
  OR: { n: 'Oregon', tax: 0.81, ins: 1647, tt: 0, pay: 'none', note: 'Only Washington County charges a transfer tax (0.1%).' },
  PA: { n: 'Pennsylvania', tax: 1.26, ins: 1434, tt: 2.00, pay: 'split', note: '1% state plus usually 1% local, split between buyer and seller. Philadelphia and some townships charge more.' },
  RI: { n: 'Rhode Island', tax: 1.12, ins: 2379, tt: 0.46, pay: 'seller' },
  SC: { n: 'South Carolina', tax: 0.49, ins: 2870, tt: 0.37, pay: 'seller', reset: true },
  SD: { n: 'South Dakota', tax: 1.00, ins: 3740, tt: 0.10, pay: 'seller' },
  TN: { n: 'Tennessee', tax: 0.52, ins: 3198, tt: 0.37, pay: 'buyer', mt: 0.115 },
  TX: { n: 'Texas', tax: 1.40, ins: 4582, tt: 0, pay: 'none', reset: true, note: 'The seller\'s homestead cap and exemptions end at sale. Many areas add MUD or PID taxes.' },
  UT: { n: 'Utah', tax: 0.48, ins: 1771, tt: 0, pay: 'none' },
  VT: { n: 'Vermont', tax: 1.51, ins: 1017, tt: 1.20, pay: 'buyer', vt: true, note: 'Main home: 0.5% on the first $100,000 and 1.25% above, plus a 0.2% clean water surcharge.' },
  VA: { n: 'Virginia', tax: 0.78, ins: 1939, tt: 0.25, pay: 'buyer', mt: 0.25, note: 'The buyer pays recordation taxes on the deed and the loan, plus a local share; the seller pays a smaller grantor tax.' },
  WA: { n: 'Washington', tax: 0.75, ins: 1766, tt: 1.10, pay: 'seller', note: 'Graduated: higher above about $525,000, plus a local share.' },
  WV: { n: 'West Virginia', tax: 0.51, ins: 1961, tt: 0.22, pay: 'seller' },
  WI: { n: 'Wisconsin', tax: 1.32, ins: 1836, tt: 0.30, pay: 'seller' },
  WY: { n: 'Wyoming', tax: 0.53, ins: 2075, tt: 0, pay: 'none' }
};
const stateName = c => (STATE_DATA[c] || {}).n || c || '';
// The buyer's share of transfer tax, as a % of price.
function buyerTransferPct(st, price) {
  if (!st) return null;
  if (st.vt) return price > 0 ? (0.005 * Math.min(price, 100000) + 0.0125 * Math.max(0, price - 100000) + 0.002 * price) / price * 100 : 1.2;
  if (st.dc) return price >= 400000 ? 1.45 : 1.1;
  let p = st.pay === 'buyer' ? st.tt : st.pay === 'split' ? st.tt / 2 : 0;
  if (st.ny && price >= 1000000) p += 1;
  return Math.round(p * 1000) / 1000;
}
function stateCosts(code, price) {
  const st = STATE_DATA[code]; if (!st) return null;
  return { code, name: st.n, taxRate: st.buyerTax || st.tax, avgTaxRate: st.tax, insYear: st.ins, transferPct: buyerTransferPct(st, price || 0), loanTaxPct: st.mt || 0, reset: !!st.reset, note: st.note || '', pay: st.pay, tt: st.tt };
}
// ---- Selling a home: what the seller usually pays ----
// Average agent pay by state, [listing agent %, buyer's agent %] (Clever Real Estate agent survey, page updated Dec 1, 2026).
const COMMISSION_AVG = { AL: [2.81, 2.78], AK: [2.67, 2.55], AZ: [2.88, 2.83], AR: [2.81, 2.78], CA: [2.57, 2.51], CO: [2.78, 2.69], CT: [2.59, 2.44], DE: [2.81, 2.78], FL: [2.64, 2.64], GA: [2.89, 2.85], HI: [2.67, 2.55], ID: [2.78, 2.69], IL: [2.41, 2.49], IN: [2.85, 2.72], IA: [2.87, 2.74], KS: [2.87, 2.74], KY: [2.81, 2.78], LA: [2.81, 2.78], ME: [2.59, 2.44], MD: [2.94, 2.75], MA: [2.59, 2.44], MI: [2.82, 3.09], MN: [3.03, 2.7], MS: [2.81, 2.78], MO: [2.87, 2.74], MT: [2.78, 2.69], NE: [2.87, 2.74], NV: [2.78, 2.69], NH: [2.59, 2.44], NJ: [2.61, 2.46], NM: [2.77, 2.85], NY: [2.41, 2.21], NC: [2.79, 2.81], ND: [2.87, 2.74], OH: [3.0, 2.65], OK: [2.77, 2.85], OR: [2.67, 2.55], PA: [2.88, 2.83], RI: [2.59, 2.44], SC: [2.81, 2.78], SD: [2.87, 2.74], TN: [2.81, 2.78], TX: [2.75, 2.87], UT: [2.78, 2.69], VT: [2.59, 2.44], VA: [3.08, 2.92], WA: [2.67, 2.55], DC: [2.72, 2.63], WV: [2.81, 2.78], WI: [2.87, 2.74], WY: [2.78, 2.69] };
const COMMISSION_NATIONAL = [2.76, 2.70];
// States where an attorney usually handles or reviews the closing, so the seller often pays one.
const ATTORNEY_STATES = ['CT', 'DE', 'GA', 'IL', 'MA', 'NC', 'NJ', 'NY', 'SC', 'WV'];
const SELL_SOURCES = [
  { label: 'Clever Real Estate, average commission by state (Dec 2026)', url: 'https://listwithclever.com/research/average-real-estate-commission-rates/' },
  { label: 'Real Estate News on the FastExpert agent survey: most sellers still pay the buyer\'s agent (Nov 2026)', url: 'https://www.realestatenews.com/2026/11/30/nearly-9-in-10-sellers-still-paying-buyer-agent-commissions' },
  { label: 'Redfin, closing costs for sellers', url: 'https://www.redfin.com/blog/closing-costs/' },
  { label: STATE_SOURCES.tt.label, url: STATE_SOURCES.tt.url }
];
// The seller's share of transfer tax, as a % of price.
function sellerTransferPct(code, price) {
  const st = STATE_DATA[code]; if (!st) return null;
  if (st.dc) return price >= 400000 ? 1.45 : 1.1; // DC: the seller pays the transfer tax, the buyer the recordation tax
  if (code === 'VA') return 0.1; // Virginia's grantor tax
  return Math.round((st.pay === 'seller' ? st.tt : st.pay === 'split' ? st.tt / 2 : 0) * 1000) / 1000;
}
// Plain words on who pays transfer tax in a state, for the seller.
function sellerTransferNote(code, price) {
  const st = STATE_DATA[code]; if (!st) return 'Pick the state your home is in to fill this in. It ranges from 0% to about 2% of the price.';
  const p = sellerTransferPct(code, price);
  const who = st.dc ? 'The seller pays DC\'s transfer tax.' : code === 'VA' ? 'The seller pays a small grantor tax; the buyer pays most of Virginia\'s taxes.' : st.pay === 'none' ? `${st.n} has no percentage transfer tax.` : st.pay === 'buyer' ? `In ${st.n} the buyer customarily pays the transfer tax.` : st.pay === 'split' ? `In ${st.n} it's customarily split: about ${st.tt}% in all, so about ${p}% for the seller.` : `In ${st.n} the seller customarily pays it: about ${st.tt}% of the price.`;
  return who + (st.note ? ' ' + st.note : '') + ' Local add-ons vary, so check with your agent or title company.';
}
function sellDefaults(code, price) {
  const c = COMMISSION_AVG[code] || COMMISSION_NATIONAL;
  return { listPct: c[0], buyerPct: c[1], transfer: sellerTransferPct(code, price) ?? 1, attorney: ATTORNEY_STATES.includes(code) ? 1000 : 0 };
}

// The states this buyer is looking in: the first is the main one.
function buyStates() { const p = S.profile || {}; return [...new Set([p.state, ...(p.states || [])].filter(c => STATE_DATA[c]))]; }
// A house's state: from its address, else the buyer's only state, else unknown (so Keystimate asks).
function houseState(h) {
  if (h.state && STATE_DATA[h.state]) return h.state;
  const m = String(h.address || '').toUpperCase().match(/(?:,|\s)\s*([A-Z]{2})\.?(?:\s+\d{5}(?:-\d{4})?)?\s*$/);
  if (m && STATE_DATA[m[1]]) return m[1];
  const bs = buyStates(); return bs.length === 1 ? bs[0] : '';
}

// ---- State UI ----
function statesBlock() {
  const bs = buyStates(), N = S.nums, st = bs.length ? stateCosts(bs[0], 400000) : null;
  return `<div class="f" id="st-block"><span>Where you're buying</span><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:4px">${bs.map(c => `<span class="pill">${esc(stateName(c))}<button type="button" class="linkbtn" data-rmstate="${c}" aria-label="Remove ${esc(stateName(c))}" style="margin-left:6px">✕</button></span>`).join('')}
   <select data-addstate="1" aria-label="${bs.length ? 'Add another state' : 'Choose a state'}" style="max-width:220px"><option value="">${bs.length ? '+ Add another state' : 'Choose a state'}</option>${Object.keys(STATE_DATA).filter(c => !bs.includes(c)).map(c => `<option value="${c}">${esc(stateName(c))}</option>`).join('')}</select></div>
   <small>${!bs.length ? 'Property tax, insurance and closing costs change a lot from state to state. Pick one so the numbers fit.' : N.autoAssume === false ? 'You\'ve set your own tax, insurance and closing cost assumptions. <button type="button" class="term" data-autoassume="1">Use state averages again</button>' : `Using ${esc(st.name)} averages: property tax ${st.taxRate}% of price, insurance about ${money(st.insYear)} a year. Each house uses its own state's numbers.`}</small></div>`;
}
function houseStateSelect(h) {
  const c = houseState(h), bs = buyStates();
  const opts = [...new Set([c, ...bs, ...Object.keys(STATE_DATA)].filter(Boolean))];
  return `<label class="pill" style="display:inline-flex;align-items:center;gap:4px">State<select data-hstate="${h.id}" aria-label="State for this house" style="border:0;background:transparent;font:inherit;padding:0 2px;min-height:0;height:auto;width:auto">${c ? '' : '<option value="">Choose</option>'}${opts.map(x => `<option value="${x}"${x === c ? ' selected' : ''}>${esc(stateName(x))}</option>`).join('')}</select></label>`;
}
function applyStateAssumptions() {
  const N = S.nums; if (N.autoAssume === false) return;
  const st = stateCosts(buyStates()[0], 400000); if (!st) return;
  N.taxRate = st.taxRate; N.insMo = Math.round(st.insYear / 12);
  N.closing = Math.round((2 + st.transferPct + st.loanTaxPct * 0.9) * 10) / 10; // fees and title about 2%, plus this state's buyer taxes
}
function addBuyState(c) {
  if (!STATE_DATA[c]) return; const p = S.profile;
  if (!p.state) p.state = c; else p.states = [...new Set([...(p.states || []), c])].filter(x => x !== p.state);
  applyStateAssumptions();
}
function removeBuyState(c) {
  const p = S.profile, rest = buyStates().filter(x => x !== c);
  p.state = rest[0] || ''; p.states = rest.slice(1); applyStateAssumptions();
}
