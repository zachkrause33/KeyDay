// Tells the site which features are switched on, without revealing any keys.
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ ai: !!process.env.ANTHROPIC_API_KEY, lookup: !!process.env.RENTCAST_API_KEY });
};
