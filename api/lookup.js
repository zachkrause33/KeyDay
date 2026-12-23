// GET /api/lookup?q=<listing link or address>
// Reads the address from the link's own text (the site never visits Zillow or Redfin), then asks RentCast
// for the property record and the active sale listing at that address.
const { parseListingLink } = require('../lib/address.js');
const { allow } = require('./_util.js');
const { useRentcast } = require('./_usage.js');
const RC = 'https://api.rentcast.io/v1';
const num = x => (x == null || x === '' || isNaN(Number(x)) ? null : Number(x));
async function rc(path, key) {
  const r = await fetch(RC + path, { headers: { 'X-Api-Key': key, accept: 'application/json' } });
  if (r.status === 404) return [];
  if (!r.ok) throw new Error('rentcast_' + r.status);
  const j = await r.json(); return Array.isArray(j) ? j : [j];
}
// Listing history: price drops, how long it has really been for sale, and whether it was taken off and relisted
// (relisting resets the day count on most sites). RentCast keys history by date; each entry is one listing period.
function listingHistory(l) {
  const ev = Object.entries((l && l.history) || {}).map(([date, e]) => ({ date, price: num(e && e.price), listed: (e && e.listedDate || '').slice(0, 10) || null, removed: (e && e.removedDate || '').slice(0, 10) || null, dom: num(e && e.daysOnMarket) }))
    .filter(e => e.price).sort((a, b) => a.date.localeCompare(b.date));
  if (!ev.length) return null;
  const periods = new Set(ev.map(e => e.listed || e.date)).size;
  let cuts = 0, cutTotal = 0; for (let i = 1; i < ev.length; i++) if (ev[i].price < ev[i - 1].price) { cuts++; cutTotal += ev[i - 1].price - ev[i].price; }
  const first = ev[0], last = ev[ev.length - 1], yearAgo = Date.now() - 365 * 864e5;
  const recent = ev.filter(e => Date.parse(e.date) >= yearAgo);
  const relisted = periods > 1 && recent.length > 0 && ev.some(e => e.removed && Date.parse(e.removed) >= yearAgo - 180 * 864e5 && Date.parse(e.removed) < Date.parse(last.listed || last.date));
  const startDate = (recent.length ? recent[0] : last).listed || (recent.length ? recent[0] : last).date;
  const totalDays = startDate ? Math.max(0, Math.round((Date.now() - Date.parse(startDate)) / 864e5)) : null;
  return { events: ev.slice(-8), originalPrice: (recent[0] || first).price, cuts, cutTotal, relisted, periods, firstListed: startDate, totalDays };
}
module.exports = async (req, res) => {
  const q = String((req.query && req.query.q) || '').slice(0, 600);
  const parsed = parseListingLink(q);
  if (!parsed) return res.status(400).json({ error: 'no_address', message: 'Paste a Zillow, Redfin, Realtor.com or Trulia listing link, or type a street address.' });
  const key = process.env.RENTCAST_API_KEY;
  if (!key) return res.status(200).json({ address: parsed.full, demo: true, message: 'Address read from the link. The data lookup is not switched on yet.' });
  if (!allow(req, 'lookup', 10)) return res.status(429).json({ error: 'limit', message: 'Daily lookup limit reached. Try again tomorrow.' });
  const cap = await useRentcast(2);
  if (!cap.ok) return res.status(429).json({ error: 'monthly_cap', address: parsed.full, message: cap.message });
  try {
    const a = encodeURIComponent(parsed.full);
    const [props, lists] = await Promise.all([rc(`/properties?address=${a}`, key), rc(`/listings/sale?address=${a}&limit=1`, key)]);
    const p = props[0] || {}, l = lists[0] || {};
    const taxYears = Object.values(p.propertyTaxes || {}).sort((x, y) => (y.year || 0) - (x.year || 0));
    const out = {
      address: p.formattedAddress || l.formattedAddress || parsed.full,
      price: l.status === 'Active' ? num(l.price) : null, lastListPrice: l.status && l.status !== 'Active' ? num(l.price) : null, listingStatus: l.status || null, daysOnMarket: num(l.daysOnMarket), listedDate: l.listedDate || null,
      beds: num(p.bedrooms ?? l.bedrooms), baths: num(p.bathrooms ?? l.bathrooms), sqft: num(p.squareFootage ?? l.squareFootage), year: num(p.yearBuilt ?? l.yearBuilt),
      sqftListing: num(l.squareFootage), sqftRecords: num(p.squareFootage), lat: num(p.latitude ?? l.latitude), lng: num(p.longitude ?? l.longitude), zip: p.zipCode || l.zipCode || null, propertyType: p.propertyType || l.propertyType || null,
      lot: num(p.lotSize ?? l.lotSize), type: p.propertyType || l.propertyType || null,
      tax: taxYears.length ? num(taxYears[0].total) : null, taxYear: taxYears.length ? taxYears[0].year : null,
      hoa: num(p.hoa && p.hoa.fee) ?? num(l.hoa && l.hoa.fee),
      history: listingHistory(l), county: p.county || l.county || null,
      fips: (p.stateFips || l.stateFips) && (p.countyFips || l.countyFips) ? String(p.stateFips || l.stateFips).padStart(2, '0') + String(p.countyFips || l.countyFips).padStart(3, '0') : null,
      lastSale: p.lastSalePrice ? { price: num(p.lastSalePrice), date: p.lastSaleDate || null } : null,
      found: { record: !!props.length, listing: !!lists.length }, source: 'RentCast'
    };
    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400'); // same address within 6 hours: no new charge
    return res.status(200).json(out);
  } catch (e) {
    // detail is the data service's status code only (for example rentcast_401 = key not active), never the key
    return res.status(502).json({ address: parsed.full, error: 'lookup_failed', detail: String(e && e.message || '').slice(0, 40), message: 'The property data service did not answer. Add the price yourself for now.' });
  }
};

module.exports.listingHistory = listingHistory;
