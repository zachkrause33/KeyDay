// ---------------- Add a house from a link or an address ----------------
let lastLookup = null;
async function runLookup() {
  const q = ($('a-q') || {}).value || '', msg = $('a-qmsg'), btn = $('a-look'), say = (t, cls) => { if (msg) { msg.textContent = t; msg.className = cls || ''; } };
  if (!q.trim()) { say('Paste a link or type an address first.', 'warn-t'); return; }
  const parsed = parseListingLink(q);
  if (!parsed) { say('That doesn\'t look like a listing link or a street address. Try the full link, or "123 Main St, Town, PA".', 'warn-t'); return; }
  if (/^https?:|^(www\.)?(zillow|redfin|realtor|trulia|homes)\./i.test(q.trim())) { const z = $('a-zillow'); if (z && !z.value) z.value = /^https?:/i.test(q.trim()) ? q.trim() : 'https://' + q.trim(); }
  btn.disabled = true; btn.textContent = 'Looking…'; say('Reading the address and looking up the house…');
  const r = await lookupHouse(q);
  btn.disabled = false; btn.textContent = 'Look it up';
  lastLookup = r; const set = (id, v) => { const el = $(id); if (el && v != null && v !== '') el.value = typeof v === 'number' ? v.toLocaleString('en-US') : v; };
  set('a-address', r.address || parsed.full);
  if (r.demo) { say(r.reason === 'artifact' ? 'Address read from the link. On the live ' + BRAND + ' site the price, taxes and details fill in here automatically. For now, add the house and drop a screenshot or PDF of the listing; ' + BRAND + ' fills in the rest.' : 'Address read from the link. The automatic lookup isn\'t switched on yet. Add the house and drop the listing; ' + BRAND + ' fills in the rest.', 'ok-t'); return; }
  if (r.error) { say((r.message || 'Couldn\'t look that up.') + ' The address is filled in. Add the house and drop the listing; ' + BRAND + ' fills in the rest.', 'warn-t'); return; }
  set('a-price', r.price); set('a-tax', r.tax); set('a-hoa', r.hoa);
  const bits = [r.price ? `listed at ${money(r.price)}` : r.lastListPrice ? `not for sale right now (last listed at ${money(r.lastListPrice)}), so add the price` : 'no active listing found, so add the price', r.price && r.daysOnMarket != null ? `${r.daysOnMarket} days on market` : '', [r.beds && r.beds + ' bed', r.baths && r.baths + ' bath', r.sqft && Number(r.sqft).toLocaleString('en-US') + ' sq ft', r.year && 'built ' + r.year].filter(Boolean).join(', '), r.tax ? `taxes ${money(r.tax)}${r.taxYear ? ' (' + r.taxYear + ')' : ''}` : ''].filter(Boolean);
  say('Found it: ' + bits.join(' · ') + '. Check the numbers, then add the house.', 'ok-t');
}
