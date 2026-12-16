const assert = require('assert');
const { parseListingLink: p } = require('../lib/address.js');
const cases = [
  ['https://www.zillow.com/homedetails/123-Main-St-Souderton-PA-18964/9876543_zpid/', '123 Main St, Souderton, PA 18964'],
  ['zillow.com/homedetails/45-W-Broad-St-Apt-2-Telford-PA-18969/111_zpid/', '45 W Broad St Apt 2, Telford, PA 18969'],
  ['https://www.zillow.com/homedetails/801-Lower-State-Rd-North-Wales-PA-19454/222_zpid/', '801 Lower State Rd, North Wales, PA 19454'],
  ['https://www.redfin.com/PA/Harleysville/12-Oak-Dr-19438/home/39999999', '12 Oak Dr, Harleysville, PA 19438'],
  ['https://www.realtor.com/realestateandhomes-detail/300-Cherry-Ln_Lansdale_PA_19446_M12345-67890', '300 Cherry Ln, Lansdale, PA 19446'],
  ['https://www.trulia.com/home/77-maple-ave-souderton-pa-18964--2093456789', '77 Maple Ave, Souderton, PA 18964'],
  ['123 Main St, Souderton, PA 18964', '123 Main St, Souderton, PA 18964'],
];
for (const [inp, want] of cases) { const r = p(inp); assert.ok(r, 'no parse: ' + inp); assert.strictEqual(r.full, want, inp); }
assert.strictEqual(p('https://www.zillow.com/homes/for_sale/'), null);
assert.strictEqual(p('hello'), null);
console.log('address parser: all', cases.length + 2, 'checks pass');
