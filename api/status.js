// Tells the site which features are switched on, without revealing any keys, plus this month's RentCast count
// against the cap in _usage.js (reading the count costs no RentCast request).
const { readCount, period, CAP } = require('./_usage.js');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const out = { ai: !!process.env.ANTHROPIC_API_KEY, lookup: !!process.env.RENTCAST_API_KEY };
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try { const p = period(); out.rentcast = { period: p, used: (await readCount(p)).n, cap: CAP }; }
    catch (e) { out.rentcast = { error: 'unreadable' }; }
  }
  res.status(200).json(out);
};
