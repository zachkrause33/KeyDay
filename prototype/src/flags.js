// ---------------- What to know about this house: red flags by severity, flood map, similar homes nearby ----------------
// Three plain levels, each with the number behind it. Facts about the house and the market only; never the neighborhood
// or the people in it (fair housing), and never a "fair price" or an offer recommendation.
const FLAG_LV = { major: ['Major issue', 'stop'], ask: ['Ask about this', 'warn'], know: ['Good to know', 'info'] };
const CHK_BUSY = new Set();
const CHECK_DAYS = 30; // re-check the flood map and similar listings after a month

// Flood map (FEMA, free) and similar homes listed nearby (RentCast, one request). Runs right after a house is added.
async function houseChecks(h, force) {
  if (!h || CHK_BUSY.has(h.id)) return;
  if (S.demo || S.sample) { sampleChecks(h); return; }
  if (!ON_SITE) return;
  const fresh = x => x && x.date && (Date.now() - Date.parse(x.date)) / 864e5 < CHECK_DAYS && !force;
  const jobs = [];
  if (h.lat != null && h.lng != null && !fresh(h.fema)) jobs.push(fetch(`/api/checks?kind=flood&lat=${h.lat}&lng=${h.lng}`).then(r => r.ok ? r.json() : Promise.reject()).then(j => {
    h.fema = { zone: j.zone, subtype: j.subtype, sfha: !!j.sfha, moderate: !!j.moderate, mapped: !!j.mapped, date: todayISO() }; delete h.femaErr;
    if (j.zone) h.floodZone = String(j.zone).toUpperCase().slice(0, 6);
  }).catch(() => { h.femaErr = true; }));
  if (/\d/.test(h.address || '') && !fresh(h.comps)) {
    const qs = new URLSearchParams({ kind: 'comps', address: h.address });
    if (h.beds) qs.set('beds', h.beds); if (h.baths) qs.set('baths', h.baths); if (h.sqft) qs.set('sqft', h.sqft); if (h.ptype) qs.set('type', h.ptype);
    jobs.push(fetch('/api/checks?' + qs).then(r => r.ok ? r.json() : Promise.reject()).then(j => {
      if (j.demo) return; h.comps = j.none ? { none: true, date: todayISO() } : { estimate: j.estimate, low: j.low, high: j.high, list: j.list || [], date: todayISO() }; delete h.compsErr;
    }).catch(() => { h.compsErr = true; }));
  }
  if (!jobs.length) return;
  CHK_BUSY.add(h.id); drawFlags(h);
  await Promise.all(jobs); CHK_BUSY.delete(h.id); save();
  if (view === 'houses' && houseId === h.id) rerender();
}
// The sample buyer gets clearly labeled sample results, made from the house's own numbers.
function sampleChecks(h) {
  if (h.comps && h.fema) return;
  const p = h.price || 350000, n = (h.id || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  h.fema = h.fema || { zone: n % 4 === 1 ? 'X' : 'X', subtype: n % 4 === 1 ? '0.2 PCT ANNUAL CHANCE FLOOD HAZARD' : 'AREA OF MINIMAL FLOOD HAZARD', sfha: false, moderate: n % 4 === 1, mapped: true, date: todayISO(), sample: true };
  const r = k => Math.round(p * k / 1000) * 1000;
  h.comps = h.comps || { estimate: r(0.97), low: r(0.91), high: r(1.02), sample: true, date: todayISO(), list: [
    { address: '18 Sample Court', beds: h.beds || 3, baths: h.baths || 2, sqft: h.sqft ? h.sqft - 80 : 1580, price: r(0.95), status: 'Inactive', removed: '2026-10-28', miles: 0.4 },
    { address: '402 Example Avenue', beds: h.beds || 3, baths: 2, sqft: h.sqft ? h.sqft + 120 : 1760, price: r(1.04), status: 'Active', listed: '2026-11-19', miles: 0.7 },
    { address: '9 Placeholder Lane', beds: (h.beds || 3) + 1, baths: 2.5, sqft: h.sqft ? h.sqft + 300 : 1950, price: r(1.09), status: 'Inactive', removed: '2026-09-30', miles: 1.1 }] };
}

function houseFlags(h) {
  const out = [], add = (lv, t, d, src) => out.push({ lv, t, d, src }), price = h.price || priceUsed(h); // the asking price, not the buyer's offer
  // Public records cross-checks (tax, insurance, HOA), mapped onto the three levels.
  for (const c of researchChecks(h)) if (!/^Flood zone/.test(c.title)) add(c.level === 'stop' ? 'major' : c.level === 'warn' ? 'ask' : 'know', c.title, c.what, h.research ? 'Public records check' : BRAND + ' check of this house\'s numbers');
  // Flood: FEMA's map when we have it, otherwise the records check.
  const fz = h.fema && h.fema.mapped ? h.fema : null, zone = (fz && fz.zone) || h.floodZone || '';
  if (/^[AV]/.test(zone)) add(h.flood > 0 ? 'know' : 'major', `Flood zone ${zone}: flood insurance required with a mortgage`, h.flood > 0 ? `Your flood insurance of ${money(h.flood)} a year is counted in the payment.` : 'Lenders require flood insurance here. Get a quote before you offer; it can add hundreds a month. Add it under Full costs once you have it.', fz ? 'FEMA flood map' : 'Public records check');
  else if (fz && fz.moderate) add('know', 'Moderate flood risk (zone X, shaded)', 'Flood insurance isn\'t required, but this spot is in the 0.2% yearly-chance area. A policy here is usually inexpensive; ask your insurance agent.', 'FEMA flood map');
  // Asking price compared with the automated estimate from similar homes listed nearby.
  const cp = h.comps;
  if (cp && cp.high && price > cp.high * 1.02) add('ask', `Asking price is above the estimate range`, `${money(price)} is ${Math.round((price / cp.high - 1) * 100)}% above the top of RentCast's automated range (${money(cp.low)} to ${money(cp.high)}). Ask your agent what recent sales of similar homes show.`, 'Similar homes listed nearby');
  else if (cp && cp.low && price && price < cp.low * 0.98) add('know', 'Asking price is below the estimate range', `${money(price)} is under the automated range of ${money(cp.low)} to ${money(cp.high)}. That can mean a good price, or something the estimate can't see, like condition.`, 'Similar homes listed nearby');
  // Square footage.
  if (h.sqftListing && h.sqftRecords && Math.abs(h.sqftListing - h.sqftRecords) / h.sqftRecords > 0.1) add('ask', 'The listing and the records give different sizes', `The listing says ${h.sqftListing.toLocaleString('en-US')} sq ft; county records say ${h.sqftRecords.toLocaleString('en-US')}. Ask which is right; an addition without permits or a finished basement can explain it.`, 'Listing and records');
  if (h.basementSqft > 0 && h.sqft) add('ask', `About ${Number(h.basementSqft).toLocaleString('en-US')} of the ${Number(h.sqft).toLocaleString('en-US')} sq ft is basement`, 'Appraisers usually count below-ground space separately, so the price per square foot of the main floors is higher than it looks.', 'Listing');
  // Taxes and HOA as a share of the price.
  const hoaYear = (h.hoa || 0) * 12;
  if (hoaYear && price && hoaYear / price >= 0.01) add('ask', `HOA dues are ${(hoaYear / price * 100).toFixed(1)}% of the price each year`, `${money(h.hoa)} a month, ${money(hoaYear)} a year. Ask for the HOA budget, its reserve study and any planned special assessments.`, 'Listing');
  else if (h.hoa >= 400) add('know', `HOA dues of ${money(h.hoa)} a month`, 'Ask what they cover and whether a special assessment is planned.', 'Listing');
  // The listing's own history.
  const ls = h.lastSale, yrs = ls && ls.date ? (Date.now() - Date.parse(ls.date)) / 31557600000 : null;
  if (ls && ls.price && yrs != null && yrs < 3 && price > ls.price * 1.25) add('ask', `Sold for ${money(ls.price)} ${yrs < 1.2 ? 'about a year ago' : 'in ' + String(ls.date).slice(0, 4)}`, `It's now listed ${Math.round((price / ls.price - 1) * 100)}% higher. Ask what was updated, and whether permits were pulled for the work.`, 'Public records');
  if (h.mkt && h.mkt.relisted) add('know', 'Taken off the market and relisted', `Relisting resets the day count on most sites. It has really been for sale about ${h.mkt.totalDays || '?'} days.`, 'Listing history');
  if (h.mkt && h.mkt.cut > 0) add('know', `Price cut by ${money(h.mkt.cut)}`, `First listed at ${money(h.mkt.originalPrice || price + h.mkt.cut)}.`, 'Listing history');
  if (h.listingStatus && h.listingStatus !== 'Active') add('ask', 'Not listed for sale right now', 'The listing service doesn\'t show it as active. Ask your agent whether it\'s still for sale.', 'Listing');
  if (h.year && h.year < 1978) add('know', `Built in ${h.year}, before 1978`, 'Lead paint rules apply: the seller must disclose known lead paint, and you can ask for a 10-day lead inspection window.', 'Year built');
  const order = { major: 0, ask: 1, know: 2 };
  return out.sort((a, b) => order[a.lv] - order[b.lv]);
}

function flagsCardHTML(h) {
  const f = houseFlags(h), n = lv => f.filter(x => x.lv === lv).length;
  const busy = CHK_BUSY.has(h.id) || (typeof RS_BUSY !== 'undefined' && RS_BUSY.has(h.id));
  const status = [h.fema ? 'flood map checked' : h.femaErr ? 'flood map unavailable right now' : h.lat == null && ON_SITE && !S.demo ? '' : CHK_BUSY.has(h.id) ? 'checking the flood map' : '',
    h.comps ? 'similar homes checked' : h.compsErr ? 'similar homes unavailable right now' : CHK_BUSY.has(h.id) ? 'checking similar homes' : '',
    typeof RS_BUSY !== 'undefined' && RS_BUSY.has(h.id) ? 'public records: checking (about a minute)' : h.research ? 'public records checked' : ''].filter(Boolean);
  const chips = ['major', 'ask', 'know'].filter(n).map(lv => `<span class="flagchip ${FLAG_LV[lv][1]}">${n(lv)} ${FLAG_LV[lv][0].toLowerCase()}</span>`).join('');
  const group = lv => { const items = f.filter(x => x.lv === lv); if (!items.length) return '';
    return `<div class="flaggroup"><div class="k" style="margin:12px 0 4px">${FLAG_LV[lv][0]}</div>${items.map(x => `<div class="fd ${FLAG_LV[lv][1]}"><span><b>${esc(x.t)}</b>${esc(x.d)}<small class="k" style="display:block;margin-top:2px">${esc(x.src)}${(h.comps && h.comps.sample && /Similar/.test(x.src)) || (h.fema && h.fema.sample && /FEMA/.test(x.src)) ? ' · sample' : ''}</small></span></div>`).join('')}</div>`; };
  return `<section class="card" id="h-flags-card"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px"><div><h2 style="font-size:19px;margin-bottom:2px">What to know about this house</h2>
    <p class="k" style="margin:0">Things worth asking your agent about, most serious first.</p></div>${chips ? `<div class="row" style="gap:6px;flex-wrap:wrap">${chips}</div>` : ''}</div>
    ${f.length ? group('major') + group('ask') + group('know') : `<p style="margin:12px 0 0">${busy ? 'Checking now…' : 'Nothing stands out from the numbers so far. Your inspection and your agent\'s read of recent sales are still the real test.'}</p>`}
    ${status.length ? `<p class="k" style="margin:10px 0 0;font-size:13px" aria-live="polite">${busy ? '<span class="spin" aria-hidden="true"></span> ' : ''}${esc(status.join(' · ').replace(/^./, c => c.toUpperCase()))}.${ON_SITE && !S.demo ? ` <button type="button" class="term" data-rechk="${h.id}">Check again</button>` : ''}</p>` : ''}</section>`;
}
function drawFlags(h) { const el = $('h-flags-card'); if (el && h && houseId === h.id) el.outerHTML = flagsCardHTML(h); }

// Similar homes listed nearby: the automated range and the listings behind it. Listed prices, not confirmed sales.
function compsSummary(h) { const c = h.comps; return c && c.low && c.high ? `Estimate range ${money(c.low)} to ${money(c.high)}` : c && c.none ? 'No similar listings found' : 'Not checked yet'; }
function compsCardHTML(h) {
  const c = h.comps, price = h.price || priceUsed(h);
  if (!c) return `<p class="k" style="margin:0">${ON_SITE && !S.demo ? (CHK_BUSY.has(h.id) ? 'Looking for similar homes listed nearby…' : `<button type="button" class="btn sm" data-rechk="${h.id}">Look for similar homes nearby</button>`) : 'On the live site this shows similar homes listed nearby.'}</p>`;
  if (c.none) return '<p class="k" style="margin:0">No similar listings were found nearby. Ask your agent for recent sales.</p>';
  const lo = c.low, hi = c.high, span = Math.max(hi - lo, 1), pos = Math.max(0, Math.min(100, (price - lo) / span * 100));
  const statusTxt = x => x.status === 'Active' ? `for sale${x.listed ? ' since ' + nice(x.listed) : ''}` : `off the market${x.removed ? ' ' + nice(x.removed) : ''}`;
  return `<p style="margin:0 0 8px">RentCast's automated estimate for a home like this: <b>${money(lo)} to ${money(hi)}</b>${c.sample ? ' (sample numbers)' : ''}.</p>
   ${price ? `<div class="rangebar" role="img" aria-label="Asking price compared with the estimate range"><span class="rb-in"></span><i style="left:${price < lo ? 0 : price > hi ? 100 : pos}%"></i></div><p class="k" style="margin:4px 0 10px;font-size:13px">Asking ${money(price)}${price > hi ? ', above the range' : price < lo ? ', below the range' : ', inside the range'}.</p>` : ''}
   ${(c.list || []).length ? `<div class="tablewrap"><table class="ctable"><thead><tr><th scope="col">Similar home</th><th scope="col">Listed at</th><th scope="col">Size</th><th scope="col">Status</th><th scope="col">Away</th></tr></thead><tbody>${c.list.map(x => `<tr><th scope="row">${esc(x.address.split(',')[0])}</th><td>${money(x.price)}</td><td>${[x.beds && x.beds + ' bd', x.baths && x.baths + ' ba', x.sqft && x.sqft.toLocaleString('en-US') + ' sq ft'].filter(Boolean).join(' · ')}</td><td>${statusTxt(x)}</td><td>${x.miles != null ? x.miles + ' mi' : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
   <p class="k" style="margin:8px 0 0;font-size:13px">These are listed prices from RentCast, not confirmed sale prices, and the range is an automated estimate, not an appraisal or a fair price. Ask your agent for recent sales of similar homes before you decide on an offer.</p>`;
}
function floodSummary(h) { const z = (h.fema && h.fema.zone) || h.floodZone; return z ? `Zone ${z}${/^[AV]/.test(z) ? ' · insurance required' : ''}` : h.fema && !h.fema.mapped ? 'No digital flood map here' : 'Not checked yet'; }
function floodCardHTML(h) {
  const f = h.fema, z = (f && f.zone) || h.floodZone;
  const what = !z ? (f && !f.mapped ? 'FEMA has no digital flood map for this spot. Ask your insurance agent or look up the address on FEMA\'s map.' : ON_SITE && !S.demo ? 'The flood map is checked when you add a house.' : 'On the live site this shows the FEMA flood zone for the house.')
    : /^[AV]/.test(z) ? `Zone ${z} is a high-risk flood area (a 1% or higher chance of flooding each year). With a mortgage, flood insurance is required.`
    : f && f.moderate ? 'Zone X (shaded): moderate risk, the 0.2% yearly-chance area. Flood insurance isn\'t required but is worth pricing.'
    : `Zone ${z}: minimal flood risk on FEMA's map. Flood insurance isn't required; it's still available and usually inexpensive.`;
  return `<p style="margin:0">${esc(what)}${f && f.sample ? ' (sample)' : ''}</p><p class="k" style="margin:8px 0 0;font-size:13px">From FEMA's National Flood Hazard Layer${f && f.date ? ', checked ' + nice(f.date) : ''}. Maps can be out of date; <a href="https://msc.fema.gov/portal/search" target="_blank" rel="noopener">look up the address on FEMA's map</a> to see it yourself.</p>`;
}
function trendsSum(h) { const a = areaFor(h); if (!a) return 'Public data, updated monthly'; const p = a.prices && (a.prices.county || a.prices.state); const L = a.listings;
  return [p && p.change1y != null ? `Values ${p.change1y >= 0 ? 'up' : 'down'} ${Math.abs(p.change1y)}% in a year` : '', L && L.days ? `median ${Math.round(L.days.value)} days to sell` : ''].filter(Boolean).join(' · ') || 'Public data, updated monthly'; }
