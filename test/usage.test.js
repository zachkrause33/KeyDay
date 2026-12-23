// Monthly RentCast cap: billing periods start on the 17th; without the store the cap is skipped.
const assert = require('assert');
const { period, nextReset, useRentcast } = require('../api/_usage.js');
assert.strictEqual(period(new Date('2026-12-23T12:00:00Z')), '2026-12');
assert.strictEqual(period(new Date('2027-01-05T12:00:00Z')), '2026-12');
assert.strictEqual(period(new Date('2027-01-17T00:30:00Z')), '2027-01');
assert.strictEqual(period(new Date('2026-01-10T12:00:00Z')), '2025-12');
assert.strictEqual(nextReset(new Date('2026-12-23T12:00:00Z')), 'Jan 17');
assert.strictEqual(nextReset(new Date('2026-12-10T12:00:00Z')), 'Dec 17');
delete process.env.BLOB_READ_WRITE_TOKEN;
useRentcast(2).then(r => { assert.strictEqual(r.ok, true); assert.strictEqual(r.skipped, true); console.log('usage cap tests passed'); });
