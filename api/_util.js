// Shared helpers for the server functions: a simple per-visitor daily cap (best effort, per server instance).
// For real traffic, swap this for a shared store such as Upstash Redis.
const hits = new Map();
function allow(req, bucket, perDay) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  const day = new Date().toISOString().slice(0, 10), key = `${bucket}:${ip}:${day}`;
  const n = (hits.get(key) || 0) + 1; hits.set(key, n);
  if (hits.size > 50000) hits.clear();
  return n <= perDay;
}
module.exports = { allow };
