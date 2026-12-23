// Runs one of the site's own API functions locally for the video recorder:
//   node marketing/api_call.js "/api/market?state=PA"
// Outside requests (FRED) are refused at once, so the function answers from the saved data in data/.
global.fetch = async () => { throw new Error('offline'); };
const u = new URL(process.argv[2], 'http://local');
const name = u.pathname.replace(/^\/api\//, '');
if (!/^(market|areas)$/.test(name)) { console.log(JSON.stringify({ status: 404, body: {} })); process.exit(0); }
const handler = require('../api/' + name + '.js');
const req = { query: Object.fromEntries(u.searchParams), method: 'GET', headers: {} };
let status = 200;
const res = { setHeader() { return res; }, status(s) { status = s; return res; }, json(b) { console.log(JSON.stringify({ status, body: b })); return res; }, end() { return res; } };
Promise.resolve(handler(req, res)).catch(e => console.log(JSON.stringify({ status: 500, body: { error: e.message } })));
