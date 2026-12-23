// ---------------- On Keystimate's own site (Vercel): stand-ins for the Claude artifact capabilities ----------------
// Inside a Claude artifact, window.claude already exists and none of this runs.
const ON_SITE = !window.claude;
let apiStatus = null;
const getApi = () => apiStatus || (apiStatus = fetch('/api/status').then(r => r.ok ? r.json() : {}).catch(() => ({})));
if (ON_SITE) {
  const toB64 = b => new Promise(res => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.readAsDataURL(b); });
  const ai = async (prompt, opts) => {
    opts = opts || {};
    const images = await Promise.all((opts.images || []).slice(0, 4).map(toB64));
    const r = await fetch('/api/ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt, images, tier: opts.modelTier === 'quick' ? 'quick' : 'standard' }), signal: opts.signal });
    if (!r.ok) { const e = new Error('ai'); e.code = r.status === 429 ? 'rate_limited' : 'unavailable'; throw e; }
    const j = await r.json(); if (opts.onText) opts.onText({ text: j.text }); return j.text;
  };
  ai.json = async (prompt, opts) => { const t = await ai(prompt + '\n\nReply with one JSON object only, no other text.', opts); const m = String(t).match(/\{[\s\S]*\}/); return JSON.parse(m ? m[0] : t); };
  ai.limits = async () => ({ images: true });
  const dl = { save: async ({ filename, data }) => { const blob = data instanceof Blob ? data : new Blob([data]); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return { status: 'saved' }; } };
  window.claude = { use: async n => n === 'sample' ? ((await getApi()).ai ? ai : null) : n === 'downloads' ? dl : null };
}
// Look up a house from a pasted link or typed address. The server reads the address from the link; it never visits Zillow.
async function lookupHouse(q) {
  const parsed = parseListingLink(q);
  if (!ON_SITE) return { address: parsed && parsed.full, demo: true, reason: 'artifact' };
  try {
    const r = await fetch('/api/lookup?q=' + encodeURIComponent(q));
    const j = await r.json();
    if (!r.ok) return { address: parsed && parsed.full, error: j.error || 'lookup_failed', message: j.message };
    return j;
  } catch (e) { return { address: parsed && parsed.full, error: 'offline' }; }
}
