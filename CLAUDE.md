# Keyday (working name)

A home-buying website for buyers: free calculators and a guide anyone can use, plus a paid portal where a buyer adds houses (address or listing link), drops documents, and the AI does the rest: reads and files each document, looks up public records, and builds a true cost sheet for every house, checked against real lending rules.

The name "Keyday" is a placeholder. keyday.com belongs to another company in the home space, so the brand will change before launch. Don't add new hard-coded uses of the name; prefer a single constant when touching branding.

The owner (Zach) is not a full-time developer and doesn't like the Terminal. Explain steps in plain language and keep any command he must run copy-paste simple.

## Plan and decisions

The running plan, decisions and launch checklist live in "Keyday: automation and build plan" (a Claude doc). Key decisions already made:

- **Data:** RentCast for property facts (free plan to start). Property taxes, HOA, insurance range and location facts by AI web search with a source link and a confidence label for every number. Flood zone from FEMA's free National Flood Hazard Layer service. Listings by links and dropped documents only; no MLS feed until a later agent edition.
- **Insurance** works like a lender's: state average adjusted for the house until the buyer drops in a real quote, then the quote wins.
- **Launch nationwide:** calculators and public records checks in every state (state rules table in `prototype/src/statedata.js`).
- **Free first house;** adding a second house needs a pass. Free accounts (sign up, save work) are separate from the paid pass.
- **Passes:** leaning 1, 3 and 12 months; prices and auto-renew still open. The site shows placeholder prices from `PASSES` in `prototype/src/site.js`, with a "Prices aren't final yet" note until `PRICES_FINAL` is set to true. Site copy says nothing either way about renewing.
- **AI allowance:** small and clearly shown for the free house; a generous cap for paid accounts that never stops someone mid-task.
- **Privacy:** never store uploaded files; keep only the results, with people's names stripped. Never ask for bank statements or pay stubs: income and savings are typed-in totals. Hide account-like numbers before anything goes to the AI.
- **Not a brokerage:** no negotiating for the buyer, no contract drafting, no neighborhood or demographic judgments (fair housing). Every number is labeled an estimate; the lender's word is final.
- **Business:** sole proprietor to start. Stripe as an individual. Pennsylvania sales tax license and Stripe Tax for PA before the first paid sale. Vercel Pro before public launch (Hobby is non-commercial only).

## Next build steps

1. Site live on Vercel; add `ANTHROPIC_API_KEY` (with a spend limit) and `RENTCAST_API_KEY`. Done: live at keyday-two.vercel.app, and `/api/status` showed both keys on as of 2026-12-17. The spend limit can't be checked from the code; it's set in the Anthropic Console.
2. Accounts and saved work: Supabase (email and password plus email link). Resend for emails, including "email me these results" on every free tool.
3. AI only for signed-in accounts on the free house or a pass; per-account monthly allowance; reuse a house's records check for 30 days.
4. FEMA flood zone lookup; Loan Estimate decoder by section; insurance adjusted by house risks; "what changed" with the dollar impact; confidence tier and date on key numbers; per-house scorecard from the buyer's own ratings.
5. Stripe Checkout in test mode for passes; the portal unlocks on a successful payment.

## Out of date in the current site (fix early)

- Pricing copy now matches the decisions (free first house, one project per account, 1/3/12 month passes, refunds for billing mistakes and double charges), but the prototype still opens the portal only after the simulated pass payment. The free account and free first house arrive with accounts and free-house gating.
- The brand name "Keyday" is hard-coded about 70 times. Move it into one constant before the rename.
- Accounts and projects are simulated in the browser (`ACCT` in `prototype/src/core.js`); they become Supabase.
- Address lookups have only a per-visitor daily cap; add a monthly cap that fits the RentCast plan (each lookup uses 2 RentCast requests; the free plan has 50 a month).

## Agreed but not built yet

- Free accounts with saved work; "email me these results" on every free tool; opt-in mailing list.
- Free-house gating and AI allowances (free house: about 1 records check, 3 documents, 3 questions; paid: generous monthly cap that never stops a task midway, with a notice near the limit).
- Reading insurance quotes and binders as a document type; the quote replaces the estimate.
- Strip people's names from stored document results.
- FEMA flood zone lookup (free NFHL map service) instead of web search.
- Loan Estimate decoder by section (A origination, B can't shop, C can shop) kept apart from taxes and prepaids.
- Insurance adjusted for house risks found in inspections or disclosures (old roof, knob-and-tube wiring, flood zone).
- "What changed" messages with the dollar impact; Verified / Estimated / Unconfirmed labels with the date checked and a one-line "how we got this".
- Per-house scorecard from the buyer's own ratings and notes (categories TBD).
- Read-only share link for an agent or lender; optional cash reserves check.
- Tagline "Know the numbers before you make the offer."
- Stripe Checkout (test mode first), Stripe Tax for PA, terms of use and privacy policy pages.

## How the code is laid out

| Path | What it is |
| --- | --- |
| `index.html` | The whole site in one file, built from `prototype/` and `lib/` |
| `prototype/src/*.js` | One file per feature; concatenated into one script by `build.js` (top-level names must not clash) |
| `prototype/keystone-calc.js` | The calculation engine: loan programs, mortgage insurance, cash to close, seller credit caps, affordability, rule checks |
| `prototype/src/statedata.js` | State table: tax rate, insurance average, transfer tax and who pays, mortgage recording tax, reassessment on sale |
| `lib/address.js` | Reads an address out of a Zillow, Redfin, Realtor.com or Trulia link |
| `api/lookup.js` | RentCast property lookup |
| `api/ai.js` | Claude API for document reading, pros and cons, questions |
| `api/research.js` | Claude with web search for public records per house |
| `api/status.js` | Which features are switched on |
| `test/` | Address reader, state table, server functions, and an independent Python recheck of the engine's math |

## Commands

- `npm run build` rebuilds `index.html` (Vercel runs this on every push).
- `npm test` runs all checks. Keep the engine check (`test/independent_check.py`) passing whenever the math changes.

## Math rules worth knowing

- FHA: 1.75% upfront premium added to the loan; yearly 0.55% above 95% loan-to-value, 0.50% at or below.
- VA: funding fee 2.15% / 1.5% / 1.25% by down payment (3.3% for later use under 5% down); exempt with a disability rating.
- USDA: 1% upfront, 0.35% yearly.
- Conventional mortgage insurance by credit score and down payment (Arch MI rate card); none at 20% down.
- Seller credit caps: conventional 3% under 10% down, 6% up to 25%, 9% above; FHA and USDA 6%; VA 4%.
- Loan limits switch by year (2027: conforming $855,400, FHA floor $556,010).
