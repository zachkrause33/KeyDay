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
  if (L && L.days) { const ch = L.days.yearAgo != null ? Math.round(L.days.value - L.days.yearAgo) : null; out.push(['Time to sell', `Listings in ${lPlace} took a median ${Math.round(L.days.value)} days${ch ? `, ${Math.abs(ch)} days ${ch > 0 ? 'longer' : 'faster'} than a year earlier` : ''}.`, `Redfin, ${monthName(L.days.date)}`]); }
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
   ${read ? `<p style="margin:12px 0 0">${esc(read)}</p>` : ''}${vs}
   <p class="k" style="margin:10px 0 0;font-size:13px">Area trends describe many homes, not this one. Sources: FHFA House Price Index, via <a href="https://fred.stlouisfed.org" target="_blank" rel="noopener">FRED</a>, and listing data from <a href="https://www.redfin.com/news/data-center/" target="_blank" rel="noopener">Redfin</a>, a national real estate brokerage.</p></section>`;
}
// Free website page: the same read for any state.
function trendsPage() {
  const st = W.state, a = st ? (AREA[areaKey(st, '')] && typeof AREA[areaKey(st, '')] === 'object' ? AREA[areaKey(st, '')] : null) : null;
  if (st && AREA[areaKey(st, '')] === undefined) setTimeout(() => loadArea(st, ''), 0);
  const state = AREA[areaKey(st, '')];
  const body = !st ? '<p class="k">Choose a state to see how home prices and the pace of sales are moving.</p>'
    : a ? `${trendLines(a, stateName(st)).map(([t, d, s]) => `<div class="tline"><b>${t}</b><span>${esc(d)}</span><small>${esc(s)}</small></div>`).join('')}${a.prices && a.prices.state && a.prices.state.points ? `<div class="sparkbox" style="margin-top:10px"><small class="k">Home price index, ${esc(stateName(st))}</small>${sparkSVG(a.prices.state.points)}</div>` : ''}${trendRead(a) ? `<p style="margin:12px 0 0">${esc(trendRead(a))}</p>` : ''}`
    : state === 'loading' ? '<p class="k">Loading the latest numbers…</p>' : `<p class="k">Live trends aren't available ${ON_SITE ? 'right now' : 'in this preview'}. On the live site this shows the latest public numbers for ${esc(stateName(st))}.</p>`;
  return `${H1('Home price trends', 'How home values and the pace of sales are moving, from public data updated monthly. Add a house in the portal to see its county.', ' ')}
   <section class="card">${wStateField()}<div style="margin-top:14px">${body}</div>
   <p class="k" style="margin:14px 0 0;font-size:13px">Sources: FHFA House Price Index (U.S. Federal Housing Finance Agency), via <a href="https://fred.stlouisfed.org" target="_blank" rel="noopener">FRED</a>, and listing data from <a href="https://www.redfin.com/news/data-center/" target="_blank" rel="noopener">Redfin</a>, a national real estate brokerage. Area trends describe many homes, not any one house.</p></section>`;
}
