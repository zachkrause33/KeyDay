// Tells the site which features are switched on, without revealing any keys, plus this month's RentCast count
// against the cap in _usage.js (reading the count costs no RentCast request).
const { readCount, period, CAP } = require('./_usage.js');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const out = { ai: !!process.env.ANTHROPIC_API_KEY, lookup: !!process.env.RENTCAST_API_KEY };
  // Sign-in: the project address and its public ("anon") key are made to be used in the browser; row-level security
  // in the database keeps each person to their own rows. The service key never leaves the server.
  const sbUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const sbAnon = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  if (sbUrl && sbAnon && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)) out.auth = { url: sbUrl, anonKey: sbAnon };
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try { const p = period(); out.rentcast = { period: p, used: (await readCount(p)).n, cap: CAP }; }
    catch (e) { out.rentcast = { error: 'unreadable' }; }
  }
  res.status(200).json(out);
};
