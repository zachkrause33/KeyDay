// Reads a street address out of a listing link's own text (Zillow, Redfin, Realtor.com, Trulia, Homes.com),
// or tidies a typed address. It never fetches the link. Shared by the browser and the /api/lookup function.
const ST_SUFFIX = new Set(['st','street','ave','avenue','av','rd','road','dr','drive','ln','lane','ct','court','way','blvd','boulevard','pl','place','cir','circle','ter','terrace','pike','hwy','highway','pkwy','parkway','trl','trail','sq','square','loop','run','xing','path','aly','alley','row','walk','pass','plz','plaza','cv','cove','pt','point','rdg','ridge','hl','hill','holw','hollow','mdw','mdws','grn','green','vw','view','trce','trace','byp','tpke','turnpike','crk','creek','xrd','crst','crest','gln','glen','bnd','bend','hts','heights','est','ests','estates','mnr','manor','spg','spgs','sta','station']);
const ST_UNIT = new Set(['apt','unit','ste','suite','fl','floor','bldg','lot']);
const US_ST = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY PR'.split(' '));
const addrCap = w => /^\d/.test(w) ? w.toUpperCase() : w.length <= 2 && /^(n|s|e|w|ne|nw|se|sw)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
const addrWords = s => s.split(/[-_+\s]+/).filter(Boolean);
function fromTokens(t) {
  // t: tokens like ['123','Main','St','Souderton','PA','18964']
  let zip = '', state = '', i = t.length - 1;
  if (i >= 0 && /^\d{5}$/.test(t[i])) { zip = t[i]; i--; }
  if (i >= 0 && US_ST.has(t[i].toUpperCase())) { state = t[i].toUpperCase(); i--; }
  const rest = t.slice(0, i + 1);
  if (!rest.length || !state) return null;
  // The street ends at the last street-type word (plus any unit); the rest is the town.
  let end = -1;
  rest.forEach((w, k) => { if (k > 0 && ST_SUFFIX.has(w.toLowerCase())) end = k; });
  if (end >= 0) { while (end + 2 < rest.length && ST_UNIT.has(rest[end + 1].toLowerCase())) end += 2; }
  if (end < 0) end = Math.max(0, rest.length - 2); // no street type: guess the last word is the town
  const street = rest.slice(0, end + 1).map(addrCap).join(' '), city = rest.slice(end + 1).map(addrCap).join(' ');
  if (!/^\d/.test(street)) return null;
  return { street, city, state, zip, full: `${street}${city ? ', ' + city : ''}, ${state}${zip ? ' ' + zip : ''}` };
}
function parseListingLink(input) {
  const s = String(input || '').trim();
  if (!s) return null;
  let u = null; try { u = new URL(/^https?:\/\//i.test(s) ? s : (/^(www\.)?(zillow|redfin|realtor|trulia|homes)\./i.test(s) ? 'https://' + s : 'x:')); } catch (e) { u = null; }
  if (u && /^https?:$/.test(u.protocol)) {
    const host = u.hostname.replace(/^www\./, ''), seg = decodeURIComponent(u.pathname).split('/').filter(Boolean);
    let res = null;
    if (/zillow\.com$/.test(host)) { const i = seg.indexOf('homedetails'); if (i >= 0 && seg[i + 1]) res = fromTokens(addrWords(seg[i + 1])); }
    else if (/redfin\.com$/.test(host)) { // /PA/Souderton/123-Main-St-18964/home/123
      if (seg.length >= 3 && US_ST.has(seg[0].toUpperCase())) { const t = addrWords(seg[2]), zip = /^\d{5}$/.test(t[t.length - 1]) ? t.pop() : ''; const street = t.map(addrCap).join(' '), city = addrWords(seg[1]).map(addrCap).join(' '), state = seg[0].toUpperCase(); res = /^\d/.test(street) ? { street, city, state, zip, full: `${street}, ${city}, ${state}${zip ? ' ' + zip : ''}` } : null; } }
    else if (/realtor\.com$/.test(host)) { const p = seg.find(x => x.includes('_')); if (p) { const parts = p.split('_'), M = parts.findIndex(x => /^M\d/.test(x)); const core = M > 0 ? parts.slice(0, M) : parts; if (core.length >= 3) { const zip = /^\d{5}$/.test(core[core.length - 1]) ? core.pop() : ''; const state = (core.pop() || '').toUpperCase(), city = addrWords(core.pop() || '').map(addrCap).join(' '), street = addrWords(core.join(' ')).map(addrCap).join(' '); res = US_ST.has(state) && /^\d/.test(street) ? { street, city, state, zip, full: `${street}, ${city}, ${state}${zip ? ' ' + zip : ''}` } : null; } } }
    else if (/trulia\.com$/.test(host) || /homes\.com$/.test(host)) { const p = seg.find(x => /^\d+-/.test(x)); if (p) res = fromTokens(addrWords(p.split('--')[0])); }
    return res ? { ...res, source: host } : null;
  }
  // A typed address: keep it as written, tidied.
  if (/^\d+\s+\S+/.test(s)) return { full: s.replace(/\s+/g, ' '), source: 'typed' };
  return null;
}
if (typeof module !== 'undefined') module.exports = { parseListingLink };
