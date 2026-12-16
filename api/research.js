// POST /api/research  { address, price, beds, baths, sqft, year, tax, hoa }  ->  { research }
// Claude searches the public web for the numbers a lender will use: the property tax bill, HOA dues,
// a homeowners insurance range, the FEMA flood zone, and physical facts about the location.
// Every number comes back with where it was found, so the portal can show its source and cross-check it.
const { allow } = require('./_util.js');
const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-5';
const TOOL = process.env.RESEARCH_SEARCH_TOOL || 'web_search_20250305';

const SHAPE = `{
 "tax": {"annual": 0, "year": 0, "source": "site name", "url": "", "municipality": "", "millageOrRate": "",
         "reassessOnSale": false, "newOwnerEstimate": 0, "note": "one sentence"},
 "hoa": {"monthly": 0, "none": false, "source": "", "url": "", "note": ""},
 "insurance": {"annualLow": 0, "annualHigh": 0, "basis": "what the range is based on", "url": ""},
 "flood": {"zone": "", "source": "", "url": "", "note": ""},
 "location": [{"title": "short", "what": "one factual sentence", "url": ""}],
 "confidence": "high|medium|low"
}`;

function prompt(b) {
  return `You are checking public records for a home buyer before they make an offer. The house: ${b.address}.` +
    (b.price ? ` Asking price $${b.price}.` : '') + (b.sqft ? ` ${b.sqft} sq ft.` : '') + (b.year ? ` Built ${b.year}.` : '') +
    (b.tax ? ` The listing says the yearly property tax is $${b.tax}.` : '') + (b.hoa ? ` The listing says HOA dues are $${b.hoa} a month.` : '') + `

Search the web and fill in this JSON. Reply with the JSON only, no other text:
${SHAPE}

Rules:
- tax: the most recent yearly property tax bill for this exact property, from the county or municipal tax records or a listing site that shows the tax history. Give the year. If the state or county reassesses a home when it sells (for example California, Florida, Michigan or Oklahoma) or the current bill reflects an exemption the buyer won't get (homestead, senior), set reassessOnSale true and estimate the buyer's first full-year bill in newOwnerEstimate from the asking price and the local tax rate, and say how in note.
- hoa: the dues for this property's association from the listing, the association's site, or recent listings in the same community. If the property has no association, set none true.
- insurance: a yearly homeowners insurance range for a house like this in this ZIP code, from published averages for the state or ZIP. Don't invent a quote.
- flood: the FEMA flood zone for this address if a public source states it. Zones starting with A or V require flood insurance with a mortgage.
- location: up to 4 physical facts a buyer should know, such as a nearby highway, rail line or airport, wildfire or storm risk, or a planned road project. Do not describe the people who live there, demographics, crime or school quality.
- Use 0 or empty when you can't find something. Never guess a number and present it as found. Every number needs a url.`;
}

function pickJson(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(text.slice(a, b + 1)); } catch (e) { return null; }
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'post_only' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(503).json({ error: 'ai_off', message: 'AI is not switched on yet.' });
  if (!allow(req, 'research', 30)) return res.status(429).json({ error: 'limit', message: 'Daily research limit reached.' });
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const address = String(b.address || '').slice(0, 200);
  if (!/\d/.test(address)) return res.status(400).json({ error: 'no_address' });
  const n = x => Number.isFinite(Number(x)) && Number(x) > 0 ? Math.round(Number(x)) : 0;
  const input = { address, price: n(b.price), sqft: n(b.sqft), year: n(b.year), tax: n(b.tax), hoa: n(b.hoa) };
  const messages = [{ role: 'user', content: prompt(input) }];
  const sources = new Map();
  try {
    let text = '';
    for (let turn = 0; turn < 3; turn++) {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: MODEL, max_tokens: 3000, messages,
          tools: [{ type: TOOL, name: 'web_search', max_uses: 8, user_location: { type: 'approximate', country: 'US' } }] })
      });
      const j = await r.json();
      if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: 'claude_error', message: (j.error && j.error.message) || 'The AI did not answer.' });
      for (const c of j.content || []) {
        if (c.type === 'web_search_tool_result' && Array.isArray(c.content)) c.content.forEach(x => x.url && sources.set(x.url, x.title || x.url));
        if (c.type === 'text') { text += c.text; (c.citations || []).forEach(x => x.url && sources.set(x.url, x.title || x.url)); }
      }
      if (j.stop_reason !== 'pause_turn') break;
      messages.push({ role: 'assistant', content: j.content }); // let a long search finish
    }
    const research = pickJson(text);
    if (!research) return res.status(502).json({ error: 'unreadable', message: 'The research came back in a form Keyday could not read.' });
    research.sources = [...sources].slice(0, 12).map(([url, title]) => ({ url, title }));
    research.date = new Date().toISOString().slice(0, 10);
    return res.status(200).json({ research });
  } catch (e) { return res.status(502).json({ error: 'claude_unreachable' }); }
};
