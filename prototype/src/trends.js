// ---------------- Home price trends ----------------
// How prices and the pace of sales are moving where the buyer is looking (api/market.js: FHFA via FRED, and Redfin).
// County when the lookup knows it, otherwise the state. The sample buyer uses clearly labeled sample numbers.
const AREA = {};   // key "PA:42091" or "PA:" -> data, 'loading' or 'fail'
const areaKey = (st, fips) => `${st}:${fips || ''}`;
const SAMPLE_AREA = { sample: true, state: 'PA', fips: '42091',
  prices: { county: { date: '2025-01-01', change1y: 4.6, change5y: 38.2, points: [['2016', 100], ['2017', 104], ['2018', 109], ['2019', 113], ['2020', 119], ['2021', 133], ['2022', 147], ['2023', 153], ['2024', 158], ['2025', 165]] }, state: { date: '2026-07-01', change1y: 4.1, change5y: 36.5 } },
  listings: { area: 'county', days: { date: '2026-11-01', value: 38, yearAgo: 33 }, price: { value: 449900, yearAgo: 435000 }, sale: { value: 420000, yearAgo: 405000 }, active: { value: 1180, yearAgo: 1040 }, cutShare: 18.4, cutShareYearAgo: 14.9 } };
function areaFor(h) {
  const st = houseState(h); if (!st) return null;
  if (S.demo || S.sample) return SAMPLE_AREA;
  const k = areaKey(st, h && h.fips), v = AREA[k];
  if (v === undefined) loadArea(st, h && h.fips, true, h && h.county);
  return v && typeof v === 'object' ? v : null;
}
async function loadArea(st, fips, redraw = true, county = '') {
  const k = areaKey(st, fips); if (AREA[k] !== undefined) return; AREA[k] = 'loading';
  if (!ON_SITE) { AREA[k] = 'fail'; return; }
  try { const r = await fetch(`/api/market?state=${st}${fips ? '&fips=' + fips : ''}${county ? '&county=' + encodeURIComponent(county) : ''}`); AREA[k] = r.ok ? await r.json() : 'fail'; } catch (e) { AREA[k] = 'fail'; }
  const busy = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (redraw && AREA[k] !== 'fail' && !busy && !document.querySelector('dialog[open]')) render();
}
const areaDays = h => { const a = areaFor(h); return a && a.listings && a.listings.days ? Math.round(a.listings.days.value) : null; };
const monthName = iso0 => { const d = parseD(iso0); return d ? d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : ''; };
const yearOf = iso0 => (iso0 || '').slice(0, 4);
const updown = (x, unit = '%') => x == null ? '' : x > 0 ? `up ${Math.abs(x)}${unit}` : x < 0 ? `down ${Math.abs(x)}${unit}` : 'flat';
function sparkSVG(points) {
  if (!points || points.length < 3) return '';
  const v = points.map(p => p[1]), lo = Math.min(...v), hi = Math.max(...v), W = 260, H = 64;
  const xy = v.map((y, i) => [Math.round(i / (v.length - 1) * (W - 8) + 4), Math.round(H - 6 - (y - lo) / ((hi - lo) || 1) * (H - 16))]);
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Home price index from ${points[0][0].slice(0, 4)} to ${points[points.length - 1][0].slice(0, 4)}"><polyline fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round" points="${xy.map(p => p.join(',')).join(' ')}"/><circle cx="${xy[xy.length - 1][0]}" cy="${xy[xy.length - 1][1]}" r="3.5" fill="var(--acc)"/><text x="4" y="${H - 1}" font-size="10" fill="var(--mute)">${points[0][0].slice(0, 4)}</text><text x="${W - 4}" y="${H - 1}" font-size="10" fill="var(--mute)" text-anchor="end">${points[points.length - 1][0].slice(0, 4)}</text></svg>`;
}
// Plain sentences about one area's prices and pace. place = "Montgomery County" or "Pennsylvania".
function trendLines(a, place) {
  const p = (a.prices && (a.prices.county || a.prices.state)) || null, pPlace = a.prices && a.prices.county ? place : stateName(a.state), L = a.listings, lPlace = L && L.area === 'county' ? place : stateName(a.state), out = [];
  if (p && p.change1y != null) out.push(['Home values', `${p.change1y >= 0 ? 'Rose' : 'Fell'} ${Math.abs(p.change1y)}% over the past year in ${pPlace}${p.change5y != null ? `, and ${p.change5y >= 0 ? 'rose' : 'fell'} ${Math.abs(p.change5y)}% over five years` : ''}.`, `FHFA House Price Index, ${a.prices.county ? yearOf(p.date) : monthName(p.date)}`]);
  if (L && L.days) { const ch = L.days.yearAgo != null ? Math.round(L.days.value - L.days.yearAgo) : null; out.push(['Time to sell', `Listings in ${lPlace} took a median ${Math.round(L.days.value)} days${ch ? `, ${Math.abs(ch)} ${Math.abs(ch) === 1 ? 'day' : 'days'} ${ch > 0 ? 'longer' : 'faster'} than a year earlier` : ''}.`, `Redfin, ${monthName(L.days.date)}`]); }
  if (L && L.cutShare != null) out.push(['Price cuts', `About ${Math.round(L.cutShare)}% of listings cut their price that month${L.cutShareYearAgo != null ? `, compared with ${Math.round(L.cutShareYearAgo)}% a year earlier` : ''}.`, 'Redfin']);
  if (L && L.price && L.price.value) out.push(['Asking prices', `New listings asked a median ${money(L.price.value)}${L.price.yearAgo ? `, ${updown(Math.round((L.price.value / L.price.yearAgo - 1) * 1000) / 10)} from a year earlier` : ''}.`, 'Redfin']);
  if (L && L.sale && L.sale.value) out.push(['Sale prices', `Homes sold for a median ${money(L.sale.value)}${L.sale.yearAgo ? `, ${updown(Math.round((L.sale.value / L.sale.yearAgo - 1) * 1000) / 10)} from a year earlier` : ''}.`, 'Redfin']);
  return out;
}
// One plain-language read of the market. Describes the market only; never the neighborhood or the people in it.
function trendRead(a) {
  const L = a.listings; if (!L || !L.days || L.days.yearAgo == null) return '';
  const slower = L.days.value > L.days.yearAgo * 1.1, faster = L.days.value < L.days.yearAgo * 0.9, moreCuts = L.cutShare != null && L.cutShareYearAgo != null && L.cutShare > L.cutShareYearAgo + 1;
  if (slower && moreCuts) return 'Homes are taking longer to sell and more sellers are cutting prices than a year ago, so buyers may have a little more room to negotiate. Ask your agent what recent sales show for the houses you like.';
  if (faster) return 'Homes are selling faster than a year ago, so well-priced houses may get several offers. Have your pre-approval and offer plan ready before you tour.';
  return 'The pace of sales is similar to a year ago. Recent sales of similar houses, from your agent, are the best guide to any one house.';
}
function trendsCardHTML(h) {
  const st = houseState(h); if (!st) return '';
  const a = areaFor(h), place = h.county || (a && a.fips === '42091' && a.sample ? 'Montgomery County' : 'this county');
  if (!a) return `<section class="card" id="h-trends"><h2 style="font-size:19px;margin-bottom:2px">Home prices near this house</h2><p class="k" style="margin:0">${AREA[areaKey(st, h.fips)] === 'loading' ? 'Loading the latest numbers…' : `Price trends for ${esc(stateName(st))} show here on the live site, from public data updated monthly.`}</p></section>`;
  const lines = trendLines(a, place), m = mktOf(h), read = trendRead(a), p = a.prices && (a.prices.county || a.prices.state);
  const vs = m.area && m.total != null ? `<div class="fd ${m.total >= m.area * 1.2 ? 'info' : 'ok'}" style="margin-top:12px"><span><b>This house: ${m.total} days on the market</b>Typical nearby is about ${m.area}. ${m.total >= m.area * 1.5 ? 'It\'s been sitting longer than most, which can mean room to negotiate, or a problem worth asking about.' : m.total <= m.area * 0.5 ? 'It\'s newer than most listings, so the seller may wait for offers.' : 'About normal for the area.'}</span></div>` : '';
  return `<section class="card" id="h-trends"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px"><div><h2 style="font-size:19px;margin-bottom:2px">Home prices near this house</h2><p class="k" style="margin:0">${esc(place)}${a.sample ? ' · sample numbers for the demo' : ''}</p></div></div>
   <div class="trend-grid"><div>${lines.map(([t, d, s]) => `<div class="tline"><b>${t}</b><span>${esc(d)}</span><small>${esc(s)}</small></div>`).join('')}</div>${p && p.points ? `<div class="sparkbox"><small class="k">Home price index</small>${sparkSVG(p.points)}</div>` : ''}</div>
   ${read ? `<p style="margin:12px 0 0">${esc(read)}</p>` : ''}${vs}${houseZipHTML(h)}
   <p class="k" style="margin:10px 0 0;font-size:13px">Area trends describe many homes, not this one. Sources: FHFA House Price Index, via <a href="https://fred.stlouisfed.org" target="_blank" rel="noopener">FRED</a>, and listing data from <a href="https://www.redfin.com/news/data-center/" target="_blank" rel="noopener">Redfin</a>, a national real estate brokerage.</p></section>`;
}
// ---- Zip codes, towns and counties (api/areas.js) ----
// Market numbers only: prices, time to sell, price cuts, sales. Never anything about who lives there (fair housing).
const TA = {}; // 'c:PA' -> county list; 'q:PA:18964,souderton' -> comparison; each data, 'loading' or 'fail'
const TREND_MAX = 4;
function taLoad(key, url) {
  if (TA[key] !== undefined) return; TA[key] = 'loading';
  fetch(url).then(r => r.ok ? r.json() : Promise.reject()).then(j => { TA[key] = j; }).catch(() => { TA[key] = 'fail'; })
    .finally(() => { const busy = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName); if (!busy && !document.querySelector('dialog[open]')) render(); });
}
const taCounties = st => { const k = 'c:' + st; if (st && TA[k] === undefined) setTimeout(() => taLoad(k, `/api/areas?state=${st}`), 0); return TA[k]; };
const taCompare = (st, list) => { if (!st || !list.length) return null; const k = 'q:' + st + ':' + list.map(x => x.toLowerCase()).join(','); if (TA[k] === undefined) setTimeout(() => taLoad(k, `/api/areas?state=${st}&q=${encodeURIComponent(list.join(','))}`), 0); return TA[k]; };
// Sample numbers for the demo portal, clearly labeled.
const SAMPLE_ZIP = { q: '19446', type: 'zip', name: '19446', end: '2026-11-30', sale: 445000, saleYoY: 3.8, list: 459900, days: 24, daysYoY: 3, drops: 16.2, dropsYoY: 2.1, sold: 162, forSale: 88, sample: true };
const periodText = a => a.type === 'county' ? monthName(a.end) : `90 days ending ${(parseD(a.end) || new Date()).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`;
const pctWord = (x, unit = '%') => x == null ? '' : x === 0 ? 'no change from a year ago' : `${x > 0 ? 'up' : 'down'} ${Math.abs(x)}${unit} from a year ago`;
function areaCardHTML(a, removable) {
  const label = a.type === 'zip' ? 'Zip code ' + esc(a.name || a.q) : a.type === 'county' ? esc(a.name) : esc(a.name || a.q);
  const rm = removable ? `<button type="button" class="linkbtn" data-trdel="${esc(a.q)}" aria-label="Remove ${label}">Remove</button>` : '';
  if (a.missing) return `<div class="card area-card"><div class="row" style="justify-content:space-between"><b>${esc(a.q)}</b>${rm}</div><p class="k" style="margin:6px 0 0">${a.noFile && a.type === 'zip' ? 'Zip code and town numbers arrive with the next monthly data update. Counties work now.' : a.noFile ? 'Town numbers arrive with the next monthly data update. Try the county name, like "Montgomery County".' : `No recent sales data for "${esc(a.q)}" in this state. Check the spelling, or try the zip code or county.`}</p></div>`;
  const rows = [
    a.sale ? ['Median sale price', money(a.sale), pctWord(a.saleYoY)] : null,
    a.days != null ? ['Time to sell', `${Math.round(a.days)} days (median)`, Math.round(a.daysYoY) ? `${Math.abs(Math.round(a.daysYoY))} day${Math.abs(Math.round(a.daysYoY)) === 1 ? '' : 's'} ${a.daysYoY > 0 ? 'longer' : 'faster'} than a year ago` : a.daysYoY != null ? 'about the same as a year ago' : ''] : null,
    a.drops != null ? ['Listings with a price cut', `${Math.round(a.drops)}%`, a.dropsYoY != null ? `${a.dropsYoY === 0 ? 'same as' : Math.abs(Math.round(a.dropsYoY)) + (Math.abs(Math.round(a.dropsYoY)) === 1 ? ' point ' : ' points ') + (a.dropsYoY > 0 ? 'more than' : 'fewer than')} a year ago` : ''] : null,
    a.sold != null ? ['Homes sold', Math.round(a.sold).toLocaleString('en-US'), a.type === 'county' ? 'that month' : 'in those 90 days'] : null,
    a.forSale != null ? ['For sale', Math.round(a.forSale).toLocaleString('en-US'), 'at the end of the period'] : null].filter(Boolean);
  return `<div class="card area-card"><div class="row" style="justify-content:space-between;align-items:baseline"><b>${label}</b>${rm}</div><small class="k">${periodText(a)}${a.sample ? ' · sample numbers' : ''}</small>
   ${a.thin ? `<div class="fd info" style="margin:8px 0 0"><span>Only ${Math.round(a.sold)} sale${a.sold === 1 ? '' : 's'} in this period, so these numbers can swing a lot.</span></div>` : ''}
   <div style="margin-top:8px">${rows.map(([t, v, n]) => `<div class="kv"><span>${t}${n ? `<small style="display:block;color:var(--mute)">${esc(n)}</small>` : ''}</span><b>${v}</b></div>`).join('')}</div></div>`;
}
function trendCompareHTML(st) {
  const list = (W.trendSt === st && W.trendQ) || [];
  const cmp = taCompare(st, list);
  const cards = !list.length ? '' : cmp && typeof cmp === 'object' ? cmp.results.map(a => areaCardHTML(a, true)).join('') : cmp === 'fail' ? `<p class="k">Couldn't load those ${ON_SITE ? 'right now. Try again in a minute.' : 'in this preview.'}</p>` : '<p class="k">Loading…</p>';
  return `<section class="card" id="trend-cmp"><h2 style="font-size:20px;margin-bottom:4px">Compare zip codes and towns</h2>
   <p class="k" style="margin:0 0 12px">Add up to ${TREND_MAX} places in ${esc(stateName(st))} you're thinking about: zip codes, towns or counties.</p>
   ${list.length < TREND_MAX ? `<form id="trend-add" class="row" style="gap:8px;flex-wrap:nowrap"><label class="vh" for="trend-q">Zip code, town or county</label><span class="in" style="flex:1"><input id="trend-q" type="text" maxlength="40" placeholder="19446, Lansdale or Montgomery County" autocomplete="off"></span><button type="submit" class="btn pri">Add</button></form>` : ''}
   <p id="trend-msg" class="k" style="margin:6px 0 0" aria-live="polite"></p>
   ${list.length ? `<div class="area-grid">${cards}</div>` : ''}</section>`;
}
function countyTableHTML(st) {
  const c = taCounties(st);
  if (!c || c === 'loading') return '<p class="k">Loading counties…</p>';
  if (c === 'fail' || !c.counties.length) return `<p class="k">County numbers aren't available ${ON_SITE ? 'right now' : 'in this preview'}.</p>`;
  const list = (W.trendSt === st && W.trendQ) || [], full = list.length >= TREND_MAX;
  return `<div class="tablewrap"><table class="ctable"><thead><tr><th scope="col">County</th><th scope="col">Median sale price</th><th scope="col">vs. a year ago</th><th scope="col">Days to sell</th><th scope="col">Price cuts</th><th scope="col"><span class="vh">Compare</span></th></tr></thead><tbody>
   ${c.counties.map(a => `<tr><th scope="row">${esc(a.name)}</th><td>${a.sale ? money(a.sale) : '—'}</td><td>${a.saleYoY == null ? '—' : (a.saleYoY > 0 ? '+' : '') + a.saleYoY + '%'}</td><td>${a.days == null ? '—' : Math.round(a.days)}</td><td>${a.drops == null ? '—' : Math.round(a.drops) + '%'}</td><td>${list.some(x => x.toLowerCase() === a.name.toLowerCase()) ? '<small class="k">Added</small>' : full ? '' : `<button type="button" class="btn sm" data-tradd="${esc(a.name)}">Compare</button>`}</td></tr>`).join('')}
   </tbody></table></div><p class="k" style="margin:8px 0 0;font-size:13px">${esc(monthName((c.counties[0] || {}).end))}, from Redfin. Listed A to Z.</p>`;
}
function trendAdd(q) {
  const st = W.state, v = String(q || '').trim().replace(/\s+/g, ' '), msg = $('trend-msg');
  if (!st) return;
  if (!/^(\d{5}|[A-Za-z][A-Za-z .'-]{1,39})$/.test(v)) { if (msg) msg.textContent = 'Type a 5-digit zip code or a town or county name.'; return; }
  if (W.trendSt !== st) { W.trendSt = st; W.trendQ = []; }
  if (W.trendQ.some(x => x.toLowerCase() === v.toLowerCase())) { if (msg) msg.textContent = 'That one is already in the list.'; return; }
  if (W.trendQ.length >= TREND_MAX) return;
  W.trendQ = [...W.trendQ, v]; saveW(); render();
  setTimeout(() => { const i = $('trend-q'); if (i) i.focus(); }, 0);
}
function trendClick(d) {
  if (d.trdel != null) { W.trendQ = (W.trendQ || []).filter(x => x !== d.trdel); saveW(); render(); return true; }
  if (d.tradd != null) { trendAdd(d.tradd); const el = $('trend-cmp'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return true; }
  return false;
}
// The zip code line on a house's Summary: the house's own zip, the last 90 days.
const houseZip = h => (String(h.zip || '').match(/^\d{5}$/) || String(h.address || '').match(/\b(\d{5})(?:-\d{4})?\s*$/) || [])[1] || (String(h.zip || '').match(/^\d{5}$/) || [])[0] || '';
function houseZipHTML(h) {
  const z = houseZip(h), st = houseState(h); if (!z || !st) return '';
  let a = null;
  if (S.demo || S.sample) a = { ...SAMPLE_ZIP, q: z, name: z };
  else { const r = taCompare(st, [z]); a = r && typeof r === 'object' ? r.results[0] : null; }
  if (!a || a.missing || !a.sale) return '';
  return `<div class="fd ${a.thin ? 'info' : 'ok'}" style="margin-top:12px"><span><b>In zip code ${esc(z)}${a.sample ? ' (sample numbers)' : ''}</b>Homes sold for a median ${money(a.sale)}${a.saleYoY != null ? ', ' + pctWord(a.saleYoY) : ''}, and took a median ${Math.round(a.days)} days to sell, over the ${periodText(a)}.${a.thin ? ' Few sales, so treat this loosely.' : ''}</span></div>`;
}

// Free website page: the state, then counties, zip codes and towns.
function trendsPage() {
  const st = W.state, a = st ? (AREA[areaKey(st, '')] && typeof AREA[areaKey(st, '')] === 'object' ? AREA[areaKey(st, '')] : null) : null;
  if (st && AREA[areaKey(st, '')] === undefined) setTimeout(() => loadArea(st, ''), 0);
  const state = AREA[areaKey(st, '')];
  const body = !st ? '<p class="k">Choose a state to start. Then compare zip codes, towns and counties.</p>'
    : a ? `${trendLines(a, stateName(st)).map(([t, d, s]) => `<div class="tline"><b>${t}</b><span>${esc(d)}</span><small>${esc(s)}</small></div>`).join('')}${a.prices && a.prices.state && a.prices.state.points ? `<div class="sparkbox" style="margin-top:10px"><small class="k">Home price index, ${esc(stateName(st))}</small>${sparkSVG(a.prices.state.points)}</div>` : ''}${trendRead(a) ? `<p style="margin:12px 0 0">${esc(trendRead(a))}</p>` : ''}`
    : state === 'loading' ? '<p class="k">Loading the latest numbers…</p>' : `<p class="k">Live trends aren't available ${ON_SITE ? 'right now' : 'in this preview'}. On the live site this shows the latest public numbers for ${esc(stateName(st))}.</p>`;
  return `${H1('Home price trends', 'How prices and the pace of sales are moving: your state, then the counties, zip codes and towns you\'re looking at. Public data, updated monthly.', ' ')}
   <div class="stack">
   <section class="card">${wStateField()}<h2 style="font-size:20px;margin:16px 0 4px">${st ? esc(stateName(st)) + ' overall' : 'Your state'}</h2><div>${body}</div></section>
   ${st ? trendCompareHTML(st) : ''}
   ${st ? `<section class="card"><details${(W.trendQ || []).length ? '' : ' open'}><summary class="sum" style="font-size:18px;font-weight:600">Every county in ${esc(stateName(st))}</summary><div style="margin-top:10px">${countyTableHTML(st)}</div></details></section>` : ''}
   <p class="k" style="margin:0;font-size:13px">Sources: FHFA House Price Index (U.S. Federal Housing Finance Agency), via <a href="https://fred.stlouisfed.org" target="_blank" rel="noopener">FRED</a>, and sales and listing data from <a href="https://www.redfin.com/news/data-center/" target="_blank" rel="noopener">Redfin</a>, a national real estate brokerage. Area numbers describe many homes, not any one house, and say nothing about who lives there.</p></div>`;
}
