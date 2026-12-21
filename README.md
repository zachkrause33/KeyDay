# Keystimate

Every estimate between you and your keys. Free calculators and a guide for people starting out, and a paid portal that keeps a home purchase organized.

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | The whole site in one file, built from `prototype/` and `lib/` |
| `prototype/` | Source for the site: the shell, the payment engine and one file per feature |
| `lib/address.js` | Reads a street address out of a Zillow, Redfin, Realtor.com or Trulia link without visiting it |
| `api/lookup.js` | Link or address in, house facts out (RentCast) |
| `api/ai.js` | Claude for pros and cons, document reading and questions |
| `api/status.js` | Tells the site which features are switched on |
| `test/` | Checks for the address reader and the server functions |

## Switching features on

Add these in Vercel under Project > Settings > Environment Variables, then redeploy:

- `RENTCAST_API_KEY` turns on automatic price, tax and details lookup.
- `ANTHROPIC_API_KEY` turns on pros and cons, document reading and Ask.

Without them the site still works: links fill in the address only, and AI features say they're not on yet.

## Making changes

Edit files in `prototype/src/`, then `npm run build` and `npm test`. Vercel also runs the build on every push.

## Not built yet

Real accounts and saved projects (Supabase), payments (Stripe Checkout), file storage for uploaded documents, and the MLS feed through a partner brokerage. Accounts in this version are simulated and saved in the browser.

Every number Keystimate shows is an estimate. A lender sets the real rate, costs and approval.
