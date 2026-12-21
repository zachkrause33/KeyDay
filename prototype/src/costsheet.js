// ---------------- Full cost sheet, scenarios and monthly budget for one house ----------------
function sheetLines(h, c) {
  const hi = houseIn(h), price = priceUsed(h), insYear = hi.insYear, tax = hi.tax, rate = rateUsed() / 100, tr = Math.round(hi.transferPct * 1000) / 1000, where = hi.st ? hi.st.name : '';
  const closing = feeList().concat(agentFee(h)).map(f => ({ label: f.label, amount: Number(f.amount) || 0, le: f.fromLe }))
    .concat([{ label: 'Owner\'s title insurance (planning guess: 0.13% of price)', amount: price * PLAN.ownerTitle }, { label: tr ? `Transfer tax you pay (${tr}% of price${hi.transferSrc === 'state' ? ', usual buyer share in ' + where : ''})` : `Transfer tax you pay (none${hi.transferSrc === 'state' ? ': the seller usually pays in ' + where : ''})`, amount: price * tr / 100 }]
      .concat(hi.loanTaxPct ? [{ label: `Mortgage recording tax (${hi.loanTaxPct}% of the loan in ${where})`, amount: c.loan * hi.loanTaxPct / 100 }] : []));
  const prepaids = [{ label: 'Homeowners insurance, first year' + (hi.insSrc === 'state' ? ` (${where} average)` : hi.insSrc === 'assumed' ? ' (planning guess)' : ''), amount: insYear }, { label: `Insurance escrow (${PLAN.insEsc} months)`, amount: insYear / 12 * PLAN.insEsc }, { label: `Property tax escrow (${PLAN.taxEsc} months)`, amount: tax / 12 * PLAN.taxEsc }, { label: `Prepaid interest (${PLAN.perDiem} days)`, amount: Math.round(c.loan * rate / 360 * 100) / 100 * PLAN.perDiem }];
  return { closing, prepaids };
}
const row = (label, value, cls) => `<div class="kv${cls ? ' ' + cls : ''}"><span>${label}</span><b>${value}</b></div>`;
function monthHTML(h, c) {
  const N = S.nums;
  if (!N.takeHome) return `<p class="k" style="margin:6px 0 10px">Add your take-home pay and everyday spending in Money to see what's left each month in this house.</p><button type="button" class="btn sm" data-go="money">Add them in Money</button>`;
  const upkeep = priceUsed(h) * 0.01 / 12, left = N.takeHome - c.monthly.total - (N.debts || 0) - (N.spending || 0) - upkeep;
  return row('Take-home pay', money(N.takeHome)) + row('Housing payment', '−' + money(c.monthly.total)) + row('Other debt payments', '−' + money(N.debts || 0)) + row('Everyday spending', '−' + money(N.spending || 0)) + row('Upkeep savings (1% of price a year)', '−' + money(upkeep))
    + `<div class="kv total"><span>Left over each month</span><b class="${left < 0 ? 'late' : 'best'}">${money(left)}</b></div>`
    + (left < 0 ? '<div class="fd stop"><span><b>This house costs more than your monthly budget</b>Look at a lower price, more down, or cutting other spending.</span></div>' : left < N.takeHome * 0.05 ? '<div class="fd warn"><span><b>Very little room left over</b>Less than 5% of your take-home pay is left for savings and surprises.</span></div>' : '');
}
function costSheetHTML(h) {
  const c = houseCost(h), { closing, prepaids } = sheetLines(h, c), m = c.monthly, hi = houseIn(h);
  const taxLbl = T('tax', 'Property tax') + (hi.taxEst ? ` <span class="pill">estimate${hi.st ? ': ' + esc(hi.st.name) + ' average ' + hi.st.taxRate + '%' : ''}</span>` : '');
  const cTot = closing.reduce((s, x) => s + x.amount, 0), pTot = prepaids.reduce((s, x) => s + x.amount, 0);
  const lefto = usableCash() - c.cashToClose, l = basisLender();
  const fees = S.fees || DEFAULT_FEES;
  return `<section class="card sheet"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="font-size:22px">Full cost sheet</h2><p class="k" style="margin:2px 0 0">Every number behind this house, like a loan worksheet. All estimates.</p></div><button type="button" class="btn sm" data-csv="house:${h.id}">Download as a spreadsheet</button></div>
  <label class="f" style="margin:14px 0 4px;max-width:420px">Rate and lender fees from<select data-basis="1"><option value="">${BRAND}'s planning guesses (${S.nums.rate}% rate)</option>${S.lenders.map(x => `<option value="${x.id}"${S.costBasis === x.id ? ' selected' : ''}>${esc(x.name || 'Lender')}'s Loan Estimate${x.rate ? ' (' + x.rate + '%)' : ''}</option>`).join('')}</select><small>${S.lenders.length ? 'Pick a Loan Estimate to use its rate, lender fees and credits.' : 'Add a Loan Estimate in Lenders to use real numbers.'}</small></label>
  <div class="sheet-grid">
   <div><h3>The loan</h3>${row(h.offer && h.offer.price ? 'Your offer price' : 'List price', money(priceUsed(h)))}${row(T('downpayment', 'Down payment'), money(c.down) + ' · ' + pct(c.downRate))}${row('Loan amount', money(c.loan))}${row('Loan type', ({ conventional: 'Conventional', fha: 'FHA', va: 'VA', usda: 'USDA' })[S.nums.program])}${row('Interest rate', rateUsed() + '%' + (l ? '' : ' (assumed)'))}${row('Term', '30 years, fixed')}${c.monthly.pmi > 0.5 ? row(T('pmi', 'Mortgage insurance'), money(c.monthly.pmi) + '/mo') : ''}
    <h3 style="margin-top:18px">Every month</h3>${row(T('pi', 'Principal and interest'), money(m.principalInterest))}${row(taxLbl, money(m.propertyTax))}${row(T('insurance', 'Homeowners insurance'), money(m.insurance))}${m.pmi > 0.5 ? row(T('pmi', 'Mortgage insurance'), money(m.pmi)) : ''}${m.hoa ? row('HOA dues', money(m.hoa)) : ''}<div class="kv total"><span>Total monthly payment</span><b>${money(m.total)}</b></div></div>
   <div><h3>${T('closingcosts', 'Closing costs')}</h3>${closing.map(x => row(esc(x.label) + (x.le ? ' <span class="pill s-favorite">Loan Estimate</span>' : ''), (x.amount < 0 ? '−' : '') + money(Math.abs(x.amount)))).join('')}<div class="kv sub"><span>Closing costs</span><b>${money(c.closingCosts)}</b></div>
    <h3 style="margin-top:18px">${T('prepaids', 'Prepaids and escrow')}</h3>${prepaids.map(x => row(x.label, money(x.amount))).join('')}<div class="kv sub"><span>Prepaids and escrow</span><b>${money(c.prepaids)}</b></div></div>
   <div><h3>${T('cashtoclose', 'Cash to close')}</h3>${row('Down payment', money(c.down))}${row('Closing costs', money(c.closingCosts))}${row('Prepaids and escrow', money(c.prepaids))}${c.sellerCredit ? row(T('credit', 'Seller credit'), '−' + money(c.sellerCredit)) : ''}<div class="kv total"><span>Cash to close</span><b>${money(c.cashToClose)}</b></div>
    ${row('Cash you have for buying', money(usableCash()))}${row('Left after closing', `<span class="${lefto < 0 ? 'late' : ''}">${money(lefto)}</span>`)}
    <p class="k" style="margin:6px 0 0">${(S.profile.selling && S.nums.saleNet) ? 'Includes the net from selling your home. ' : ''}Earnest money you pay earlier counts toward this.</p>
    <h3 style="margin-top:18px">Your month in this house</h3>${monthHTML(h, c)}</div>
  </div>
  ${Math.abs(cTot - c.closingCosts) > 2 || Math.abs(pTot - c.prepaids) > 2 ? '<p class="k">Line items are rounded.</p>' : ''}
  <details style="margin-top:14px"><summary class="sum">Edit planning fees (used for every house)</summary><p class="k" style="margin:6px 0 10px">Replace these with the numbers from your Loan Estimate, Sections A and B, when you have them.${l ? ` While ${esc(l.name || 'a lender')}'s Loan Estimate is selected above, its lender fees replace the first line.` : ''}</p><div class="grid2 tight">${fees.map(f => fieldN('data-fee', f.id, f.amount, esc(f.label), '$')).join('')}</div><button type="button" class="btn sm" data-feereset="1" style="margin-top:10px">Reset to planning guesses</button></details></section>`;
}
function minDownPct() { const p = S.nums.program; return p === 'va' || p === 'usda' ? 0 : p === 'fha' ? 3.5 : S.nums.firstTime ? 3 : 5; }
function scenariosHTML(h) {
  const list = h.price || 0, off = h.offer && h.offer.price;
  const prices = [...new Set([list, Math.round(list * 0.97 / 1000) * 1000, Math.round(list * 0.95 / 1000) * 1000, off].filter(Boolean))].sort((a, b) => b - a);
  const flags = c => c.findings.filter(f => f.level === 'stop').length;
  const pr = prices.map(p => ({ p, c: houseCostAt(h, { price: p }) }));
  const downs = [...new Set([minDownPct(), 5, 10, 20])].sort((a, b) => a - b);
  const dr = downs.map(d => ({ d, c: houseCostAt(h, { downPct: d }) })).concat([{ d: null, c: houseCostAt(h, { downPct: -1 }) }]);
  return `<section class="card" style="margin-top:18px"><h2 style="font-size:22px">What if?</h2><p class="k" style="margin:2px 0 14px">The same house at different prices and down payments.</p>
  <div class="g2 even"><div><h3 class="h3s">At different prices</h3><div class="tblwrap"><table class="tbl sm"><thead><tr><th>Price</th><th>Down</th><th>Monthly</th><th>Cash to close</th></tr></thead><tbody>${pr.map(({ p, c }) => `<tr${p === priceUsed(h) ? ' class="cur"' : ''}><td>${money(p)}${p === list ? ' <small>list</small>' : p === off ? ' <small>your offer</small>' : ' <small>' + Math.round((1 - p / list) * 100) + '% under</small>'}</td><td>${pct(c.downRate)}</td><td>${money(c.monthly.total)}</td><td>${money(c.cashToClose)}${flags(c) ? ' <span class="late">!</span>' : ''}</td></tr>`).join('')}</tbody></table></div></div>
  <div><h3 class="h3s">With different down payments</h3><div class="tblwrap"><table class="tbl sm"><thead><tr><th>Down</th><th>Monthly</th><th>Cash to close</th></tr></thead><tbody>${dr.map(({ d, c }) => `<tr><td>${d == null ? 'All your cash <small>' + pct(c.downRate) + '</small>' : d + '%'}${d === minDownPct() && d !== 5 && d !== 10 && d !== 20 ? ' <small>minimum</small>' : ''}</td><td>${c.short ? '<span class="k">Not enough cash</span>' : money(c.monthly.total) + (c.monthly.pmi > 0.5 ? ' <small>incl. ' + money(c.monthly.pmi) + ' MI</small>' : '')}</td><td>${c.short ? '—' : money(c.cashToClose)}</td></tr>`).join('')}</tbody></table></div></div></div>
  ${S.nums.program === 'va' ? '<p class="k" style="margin:10px 0 0">VA loans add a funding fee, not shown here. Ask your lender for it.</p>' : S.nums.program === 'usda' ? '<p class="k" style="margin:10px 0 0">USDA loans add guarantee fees, not shown here. Ask your lender for them.</p>' : ''}</section>`;
}
// ---------------- Spreadsheet download ----------------
const csvCell = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csvOf = rows => rows.map(r => r.map(csvCell).join(',')).join('\n');
const r2 = x => Math.round((x || 0) * 100) / 100;
function houseCSV(h) {
  const c = houseCost(h), { closing, prepaids } = sheetLines(h, c), m = c.monthly, hi = houseIn(h);
  const taxLbl = T('tax', 'Property tax') + (hi.taxEst ? ` <span class="pill">estimate${hi.st ? ': ' + esc(hi.st.name) + ' average ' + hi.st.taxRate + '%' : ''}</span>` : '');
  const rows = [[BRAND + ' cost sheet (estimates only)', ''], ['House', h.address], ['Prepared', todayISO()], [], ['THE LOAN', ''], ['Price', r2(priceUsed(h))], ['List price', r2(h.price)], ['Down payment', r2(c.down)], ['Down payment %', r2(c.downRate * 100)], ['Loan amount', r2(c.loan)], ['Loan type', S.nums.program], ['Interest rate %', rateUsed()], ['Term (years)', 30], [], ['CLOSING COSTS', '']];
  closing.forEach(x => rows.push([x.label, r2(x.amount)])); rows.push(['Total closing costs', r2(c.closingCosts)], [], ['PREPAIDS AND ESCROW', '']);
  prepaids.forEach(x => rows.push([x.label, r2(x.amount)])); rows.push(['Total prepaids and escrow', r2(c.prepaids)], [], ['CASH TO CLOSE', ''], ['Down payment', r2(c.down)], ['Closing costs', r2(c.closingCosts)], ['Prepaids and escrow', r2(c.prepaids)], ['Seller credit', r2(-c.sellerCredit)], ['Cash to close', r2(c.cashToClose)], [], ['EVERY MONTH', ''], ['Principal and interest', r2(m.principalInterest)], ['Property tax', r2(m.propertyTax)], ['Homeowners insurance', r2(m.insurance)], ['Mortgage insurance', r2(m.pmi)], ['HOA', r2(m.hoa)], ['Total monthly payment', r2(m.total)], ['First year (12 payments + 1% upkeep)', r2(m.total * 12 + priceUsed(h) * 0.01)]);
  return csvOf(rows);
}
function allCSV() {
  const head = ['House', 'Status', 'List price', 'Price used', 'Down payment', 'Down %', 'Loan', 'Rate %', 'Principal and interest', 'Property tax', 'Insurance', 'Mortgage insurance', 'HOA', 'Monthly total', 'Closing costs', 'Prepaids', 'Seller credit', 'Cash to close', 'First year', 'Showing concerns', 'Notes'];
  return csvOf([head].concat(S.houses.map(h => { const c = houseCost(h), m = c.monthly; return [h.address, statusName(h.status), r2(h.price), r2(priceUsed(h)), r2(c.down), r2(c.downRate * 100), r2(c.loan), rateUsed(), r2(m.principalInterest), r2(m.propertyTax), r2(m.insurance), r2(m.pmi), r2(m.hoa), r2(m.total), r2(c.closingCosts), r2(c.prepaids), r2(c.sellerCredit), r2(c.cashToClose), r2(m.total * 12 + priceUsed(h) * 0.01), concerns(h), h.notes || '']; })));
}
async function downloadCSV(name, data) {
  let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dl = null; }
  if (dl) { try { await dl.save({ filename: name, data }); return; } catch (e) { if (e && e.code === 'declined') return; } }
  copyText(data, 'Spreadsheet text (paste into Excel or Google Sheets)');
}
const fileSafe = s => String(s || 'house').replace(/[^A-Za-z0-9 ._-]/g, '').trim().replace(/\s+/g, ' ') || 'house';
