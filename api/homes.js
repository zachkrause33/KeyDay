// GET /api/homes?zip=19446&state=PA&min=250000&max=420000&beds=3&baths=2&type=Single%20Family
//  or /api/homes?city=Lansdale&state=PA&min=…&max=…
// Active for-sale listings in one area and price range, from RentCast's sale-listings search: one RentCast request
// per search, and the same search is answered from Vercel's cache for 24 hours at no new charge.
// Used by "Homes that fit my budget" (pass holders only; checked in the browser until accounts move to the server).
// Listing agents' and offices' names are never passed on.
const { allow } = require('./_util.js');
const { useRentcast } = require('./_usage.js');
const RC = 'https://api.rentcast.io/v1';
const TYPES = ['Single Family', 'Condo', 'Townhouse', 'Multi-Family', 'Manufactured'];
const num = x => (x == null || x === '' || isNaN(Number(x)) ? null : Number(x));

// Checks the browser's search and turns it into RentCast's query. Returns { path, area } or { error }.
function buildQuery(q) {
  q = q || {};
  const state = String(q.state || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(state)) return { error: 'Choose a state.' };
  const zip = String(q.zip || '').trim(), city = String(q.city || '').trim().replace(/\s+/g, ' ');
  if (!zip && !city) return { error: 'Type a zip code or a city.' };
  if (zip && !/^\d{5}$/.test(zip)) return { error: 'A zip code has 5 digits.' };
  if (!zip && !/^[A-Za-z][A-Za-z .'-]{1,39}$/.test(city)) return { error: 'Type the city name only, for example Lansdale.' };
  const min = Math.round(num(q.min) || 0), max = Math.round(num(q.max) || 0);
  if (!(max >= 10000 && max <= 20000000) || min < 0 || min >= max) return { error: 'The price range is not valid.' };
  const beds = num(q.beds), baths = num(q.baths), type = String(q.type || '');
  if (type && !TYPES.includes(type)) return { error: 'Unknown home type.' };
  const p = new URLSearchParams();
  if (zip) p.set('zipCode', zip); else p.set('city', city);
  p.set('state', state); p.set('status', 'Active'); p.set('price', `${min}:${max}`);
  if (beds > 0 && beds <= 10) p.set('bedrooms', `${Math.floor(beds)}:20`);
  if (baths > 0 && baths <= 10) p.set('bathrooms', `${baths}:20`);
  if (type) p.set('propertyType', type);
  p.set('limit', '100');
  return { path: '/listings/sale?' + p.toString(), area: zip ? `${zip}, ${state}` : `${city}, ${state}` };
}
// Only what the search shows; no agent or office names.
function trimListing(l) {
  const price = num(l && l.price), address = l && (l.formattedAddress || l.addressLine1);
  if (!price || !address || (l.status && l.status !== 'Active')) return null;
  return { id: String(l.id || address).slice(0, 120), address, city: l.city || '', state: l.state || '', zip: l.zipCode || '', county: l.county || '',
    price, beds: num(l.bedrooms), baths: num(l.bathrooms), sqft: num(l.squareFootage), lot: num(l.lotSize), year: num(l.yearBuilt), type: l.propertyType || '',
    hoa: num(l.hoa && l.hoa.fee), dom: num(l.daysOnMarket), listed: String(l.listedDate || '').slice(0, 10) || null };
}
module.exports = async (req, res) => {
  const b = buildQuery(req.query);
  if (b.error) return res.status(400).json({ error: 'bad_search', message: b.error });
  const key = process.env.RENTCAST_API_KEY;
  if (!key) return res.status(200).json({ area: b.area, demo: true, listings: [], message: 'The home search is not switched on yet.' });
  if (!allow(req, 'homes', 15)) return res.status(429).json({ error: 'limit', message: 'Daily search limit reached. Try again tomorrow.' });
  const cap = await useRentcast(1);
  if (!cap.ok) return res.status(429).json({ error: 'monthly_cap', area: b.area, listings: [], message: cap.message.replace('Type the price and taxes in by hand for now.', 'The rest of the portal works as usual.') });
  try {
    const r = await fetch(RC + b.path, { headers: { 'X-Api-Key': key, accept: 'application/json' } });
    if (r.status === 404) return res.status(200).json({ area: b.area, listings: [], source: 'RentCast' });
    if (!r.ok) throw new Error('rentcast_' + r.status);
    const j = await r.json();
    const listings = (Array.isArray(j) ? j : []).map(trimListing).filter(Boolean);
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=43200'); // the same search within a day: no new charge
    return res.status(200).json({ area: b.area, listings, source: 'RentCast', checked: new Date().toISOString().slice(0, 10) });
  } catch (e) {
    return res.status(502).json({ area: b.area, error: 'search_failed', detail: String(e && e.message || '').slice(0, 40), message: 'The home search did not answer. Try again in a few minutes.' });
  }
};
module.exports.buildQuery = buildQuery;
module.exports.trimListing = trimListing;
