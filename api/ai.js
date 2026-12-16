// POST /api/ai  { prompt, images: [dataURL], tier: 'quick' | 'standard' }  ->  { text }
// The only place the Claude API key is used. Each visitor gets a daily cap.
const { allow } = require('./_util.js');
const MODELS = { quick: process.env.CLAUDE_MODEL_QUICK || 'claude-haiku-5-5', standard: process.env.CLAUDE_MODEL || 'claude-sonnet-5-5' };
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'post_only' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(503).json({ error: 'ai_off', message: 'AI is not switched on yet.' });
  if (!allow(req, 'ai', 80)) return res.status(429).json({ error: 'limit', message: 'Daily AI limit reached.' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const prompt = String(body.prompt || '').slice(0, 120000);
  if (!prompt) return res.status(400).json({ error: 'no_prompt' });
  const content = [];
  for (const d of (Array.isArray(body.images) ? body.images : []).slice(0, 4)) {
    const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(String(d));
    if (m && m[2].length < 4_000_000) content.push({ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } });
  }
  content.push({ type: 'text', text: prompt });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODELS[body.tier === 'quick' ? 'quick' : 'standard'], max_tokens: 2500, messages: [{ role: 'user', content }] })
    });
    const j = await r.json();
    if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: 'claude_error', message: (j.error && j.error.message) || 'The AI did not answer.' });
    const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    return res.status(200).json({ text });
  } catch (e) { return res.status(502).json({ error: 'claude_unreachable' }); }
};
