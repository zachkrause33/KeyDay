// ---------------- Public records research: tax, HOA, insurance, flood zone, location ----------------
// On the live site, /api/research has Claude search the web for this house and return each number with its source.
// Keystimate then cross-checks those numbers against the listing and the documents, and uses the safer one in the math.
const RS_BUSY = new Set();
async function researchHouse(h, o) {
  o = o || {};
  if (!ON_SITE || !h || !/\d/.test(h.address || '') || RS_BUSY.has(h.id)) return;
  if (o.quiet && h.research && h.research.date === todayISO()) return;
  const ok = aiCheck('records'); if (!ok.ok) { h.researchError = ok.msg; drawResearch(h); return; }
  RS_BUSY.add(h.id); drawResearch(h);
  try {
    const r = await fetch('/api/research', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ address: h.address, price: h.price, beds: h.beds, sqft: h.sqft, year: h.year, tax: h.taxSrc === 'listing' ? h.tax : 0, hoa: h.hoaSrc === 'listing' ? h.hoa : 0 }) });
    const j = await r.json();
    if (r.ok && j.research) { applyResearch(h, j.research); save(); aiSpend('records'); }
    else h.researchError = j.message || 'Research is not available right now.';
  } catch (e) { h.researchError = 'Research is not available right now.'; }
  RS_BUSY.delete(h.id);
  if (view === 'houses' && houseId === h.id) rerender(); else drawResearch(h);
}
const posN = x => { const n = Number(x); return isFinite(n) && n > 0 ? Math.round(n) : 0; };
// Fill gaps only; never overwrite a number the buyer typed or a document stated, except to use a higher,
// more realistic tax bill when the home will be reassessed on sale.
function applyResearch(h, R) {
  h.research = R; delete h.researchError;
  const t = R.tax || {}, hoa = R.hoa || {}, ins = R.insurance || {}, fl = R.flood || {};
  if (!h.tax && posN(t.annual)) { h.tax = posN(t.annual); h.taxSrc = 'records'; }
  if (t.reassessOnSale && posN(t.newOwnerEstimate) > (h.tax || 0) * 1.05) { h.taxSeller = h.tax || posN(t.annual); h.tax = posN(t.newOwnerEstimate); h.taxSrc = 'reassessed'; }
  if (!h.hoa && posN(hoa.monthly) && h.hoaSrc !== 'listing') { h.hoa = posN(hoa.monthly); h.hoaSrc = 'records'; }
  if ((h.ins == null || h.insSrc === 'records') && posN(ins.annualLow) && posN(ins.annualHigh)) { h.ins = Math.round((posN(ins.annualLow) + posN(ins.annualHigh)) / 2); h.insSrc = 'records'; }
  if (fl.zone && !(h.fema && h.fema.mapped)) h.floodZone = String(fl.zone).toUpperCase().slice(0, 6); // FEMA's own map wins over a web search
}
// Cross-checks: the same number from two places should agree. Each one says what to do.
function researchChecks(h) {
  const out = [], R = h.research || {}, t = R.tax || {}, ins = R.insurance || {}, price = priceUsed(h);
  const add = (level, title, what) => out.push({ level, title, what });
  const hi = houseIn(h);
  if (!h.tax) add('warn', 'Property tax is an estimate', `${BRAND} is using ${hi.st ? hi.st.name + '\'s average, ' + hi.st.taxRate + '% of the price' : 'your assumed rate'}. Towns vary a lot; find the latest bill on the county or town tax site.`);
  if (hi.st && hi.st.reset && h.tax && h.taxSrc !== 'reassessed' && !(R.tax && R.tax.reassessOnSale === false)) add('warn', 'Taxes may go up after you buy', `In ${hi.st.name}, the seller's tax bill can reflect a capped value or exemptions that end at the sale. ${hi.st.note || ''} Ask the county for the tax on a sale at your price.`.trim());
  const lt = h.taxSrc === 'listing' || h.taxSeller ? (h.taxSeller || h.tax) : 0, rt = posN(t.annual);
  if (lt && rt && Math.abs(lt - rt) / rt > 0.15) add('warn', 'The listing and the tax records disagree', `The listing says ${money(lt)} a year; the records show ${money(rt)}${t.year ? ' for ' + t.year : ''}. Ask your agent which is current.`);
  if (h.taxSrc === 'reassessed') add('warn', `Taxes likely rise to about ${money(h.tax)} a year after you buy`, (t.note || 'This area resets the tax value when a home sells.') + ' ' + BRAND + ' uses the higher number.');
  if (h.tax && price) { const r = h.tax / price; if (r < 0.002 || r > 0.03) add('info', 'Unusual tax for the price', `${money(h.tax)} a year is ${(r * 100).toFixed(2)}% of the price. Double-check it against the county bill.`); }
  const lo = posN(ins.annualLow), hiIns = posN(ins.annualHigh);
  if (h.ins != null && h.insSrc !== 'records' && lo && h.ins < lo * 0.8) add('warn', 'Your insurance guess looks low', `Homes like this usually run ${money(lo)} to ${money(hiIns)} a year. Get a real quote before you offer.`);
  if (h.floodZone && /^[AV]/.test(h.floodZone) && !(h.flood > 0)) add('stop', `Flood zone ${h.floodZone}: flood insurance required`, 'With a mortgage you must carry flood insurance here. Get a quote; it can add hundreds a month.');
  if (R.hoa && posN(R.hoa.monthly) && h.hoaSrc === 'listing' && Math.abs(posN(R.hoa.monthly) - (h.hoa || 0)) > 10) add('warn', 'HOA dues don\'t match', `The listing says ${money(h.hoa || 0)} a month; other sources show ${money(posN(R.hoa.monthly))}. Ask for the HOA's current budget.`);
  return out;
}
const SRC_NAME = { listing: 'from the listing', records: 'from public records', reassessed: 'estimated for a new owner', user: 'you entered' };
function researchCardHTML(h) {
  const R = h.research, busy = RS_BUSY.has(h.id), lv = { stop: 'stop', warn: 'warn', info: 'info' };
  const line = (label, val, src, url) => `<div class="kv"><span>${label}${src ? `<small class="k" style="display:block">${esc(src)}${url ? ` · <a href="${esc(safeUrl(url))}" target="_blank" rel="noopener">source</a>` : ''}</small>` : ''}</span><b>${val}</b></div>`;
  const t = (R && R.tax) || {}, ins = (R && R.insurance) || {}, hoa = (R && R.hoa) || {}, fl = (R && R.flood) || {};
  const hi = houseIn(h);
  const rows = line('Property tax', money(hi.tax) + '/yr', h.tax ? SRC_NAME[h.taxSrc] || 'you entered' : hi.st ? `estimate: ${hi.st.name} average ${hi.st.taxRate}%` : 'estimate from your assumed rate', h.taxSrc === 'records' || h.taxSrc === 'reassessed' ? t.url : '')
    + line('HOA dues', h.hoa ? money(h.hoa) + '/mo' : hoa.none ? 'None' : '—', h.hoa ? SRC_NAME[h.hoaSrc] || 'you entered' : hoa.none ? 'no association found' : '', h.hoaSrc === 'records' ? hoa.url : '')
    + line('Homeowners insurance', money(hi.insYear) + '/yr', h.insSrc === 'records' ? `middle of ${money(ins.annualLow)}–${money(ins.annualHigh)} for homes like this` : h.ins != null ? 'you entered' : hi.insSrc === 'state' ? `${hi.st.name} average; get a quote` : 'planning default', h.insSrc === 'records' ? ins.url : '')
    + line('Transfer tax you pay', hi.transferPct ? hi.transferPct + '% · ' + money(priceUsed(h) * hi.transferPct / 100) : 'None', hi.transferSrc === 'state' ? (hi.st.pay === 'seller' ? 'the seller usually pays here' : hi.st.pay === 'none' ? 'no state transfer tax' : 'usual buyer share') + (hi.st.note ? '. ' + hi.st.note : '') : 'you entered', '')
    + line('Flood zone', h.floodZone ? esc(h.floodZone) : '—', h.floodZone ? (/^[AV]/.test(h.floodZone) ? 'high-risk: insurance required' : 'not high-risk') : '', fl.url);
  const checks = researchChecks(h).map(c => `<div class="fd ${lv[c.level]}"><span><b>${esc(c.title)}</b>${esc(c.what)}</span></div>`).join('');
  const loc = R && (R.location || []).length ? `<details class="qs" style="margin-top:8px"><summary>About the location</summary><ul>${R.location.slice(0, 4).map(x => `<li><b>${esc(x.title || '')}</b> ${esc(x.what || '')}${x.url ? ` <a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">source</a>` : ''}</li>`).join('')}</ul></details>` : '';
  const status = busy ? 'Searching county records, HOA and insurance sources…'
    : h.researchError ? esc(h.researchError)
    : R ? `Checked ${nice(R.date)}${R.sample ? ' (sample data)' : ''}. Found by AI web search; confirm the tax bill and get a real insurance quote before you offer.`
    : ON_SITE ? '' + BRAND + ' checks these when you add a house.' : 'On the live site, ' + BRAND + ' searches county tax records, HOA sources, insurance averages and the FEMA flood map for every house you add.';
  return `<section class="card" id="h-rs"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="font-size:19px;margin-bottom:2px">Public records check</h2><p class="k" style="margin:0">The numbers your lender will use, with where each came from.</p></div>
   ${ON_SITE ? `<button type="button" class="btn sm" data-research="${h.id}"${busy ? ' disabled' : ''}>${R ? 'Check again' : 'Check now'}</button>` : ''}</div>
   <div class="card mini" style="margin-top:10px">${rows}</div>${checks}${loc}<p class="k" id="rs-status" aria-live="polite" style="margin:8px 0 0">${status}</p></section>`;
}
function drawResearch(h) { const el = $('h-rs'); if (el) el.outerHTML = researchCardHTML(h); }
