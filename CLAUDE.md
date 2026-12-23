# Keystimate

A home-buying website for buyers: free calculators and a guide anyone can use, plus a paid portal where a buyer adds houses (address or listing link), drops documents, and the AI does the rest: reads and files each document, looks up public records, and builds a true cost sheet for every house, checked against real lending rules.

The name is **Keystimate** (domain keystimate.app, bought Dec 21, 2026; formerly the working name Keyday). Never type the name in code: use `BRAND`, and `TAGLINE` / `TAGLINE_2` for the lines, all in `prototype/src/plans.js`. Saved-data keys (`keyday-account-v1`, `keyday-free-v1`) and `window.KeydayDebug` keep the old name on purpose so existing browsers keep their data and the tests keep working.

- Lines (all in `plans.js`): headline `TAGLINE` "Every estimate between you and your keys." (says where the name comes from; hero, footer, page title, pricing; chosen Dec 21, 2026); supporting line `TAGLINE_2` "Know the numbers before you make the offer." (first in the hero text); `LINE_KEYNUMS` "Key numbers. Real estimates." (logo, socials, calculators); `LINE_JOURNEY` "From first estimate to final key." (guide, portal, roadmap). "Plan today with your next home in mind." was retired.
- Brand Google account: **keystimate@gmail.com** (checked in Chrome's account list Dec 23, 2026; earlier notes said keystimate.app@gmail.com by mistake). Buffer uses it too. hello@keystimate.app is the cancelled Workspace login: don't use it for anything.
- Socials (set up Dec 22, 2026, login keystimate@gmail.com): Instagram @keystimate (Business, category Education website, photo and bio done; website link must be added in the phone app; Facebook Page not made yet) and TikTok @keystimate (photo and bio done; display name stuck as "estimate" until Dec 29, 2026; Business switch is phone-app only). Profile picture: house-and-key logo on brand green.
- Still to do for the name: claim @keystimate on X and YouTube, file an intent-to-use trademark, optionally buy keystimate.net and keystamate.com as redirects.

The owner (Zach) is not a full-time developer and doesn't like the Terminal. Explain steps in plain language and keep any command he must run copy-paste simple.

## Plan and decisions

The running plan, decisions and launch checklist live in "Keystimate: automation and build plan" (a Claude doc). Key decisions already made:

- **Data:** RentCast for property facts (free plan to start). Property taxes, HOA, insurance range and location facts by AI web search with a source link and a confidence label for every number. Flood zone from FEMA's free National Flood Hazard Layer service. Listings by links and dropped documents only; no MLS feed until a later agent edition.
- **Insurance** works like a lender's: state average adjusted for the house until the buyer drops in a real quote, then the quote wins.
- **Launch nationwide:** calculators and public records checks in every state (state rules table in `prototype/src/statedata.js`).
- **Free first house:** a free account (email now, Google soon) gets one house with 1 public records check, 3 document reads and 3 questions (pros and cons counts as a question). A second house needs a pass. One project per account.
- **Passes (all in `prototype/src/plans.js`; raised Dec 21, 2026 after comparing with TelloHome's $40 a month):** 1 month $25 with 350 AI credits; 3 months $50 with 800; 6 months $75 with 1,250. One payment each. The 12-month pass became 6 months; old `m12` test passes carry over as `m6`.
- **Auto-renew** is a choice at checkout, unchecked by default, and can be turned off any time from the account page. Email a reminder a week before a pass ends either way.
- **AI credits:** question 1, pros and cons 1, document read 4, records check 8. Calculations, cost sheets and exports use none. Anything already started always finishes, even past the limit; the meter turns to a "running low" notice at 80%. Roughly cost-based: a document is about 6.5 cents of AI, a records check about 17.5 cents, a question about 1.6 cents.
- **Refunds** by request for mistakes and double charges only.
- **Scorecard categories:** space and bedrooms, layout and flow, condition, kitchen and baths, storage and basement, yard and outdoor space, location and commute, street and traffic, gut feel; 1 to 5 stars each, up to 3 "matters most" (count double), plus the buyer's own yes/no must-haves.
- **Google sign-in** is a priority: we want to know who used a free tool and asked for their results by email, so they can hear about the product later (opt-in only).
- **Public launch** after: the final name and domain, Google sign-in, Stripe live, and confidence in the built-out product.
- **Guide, don't just collect:** the portal turns numbers into plain-language meaning and options. Offer options are never a recommendation: each shows the price, payment, cash to close and fit with the buyer's budget, when it's worth considering, the trade-off, and questions for the agent.
- **Live rates:** calculators start from today's average rate for the loan type (`api/rates.js`), labeled with its date and source and a "where this comes from" explainer, until the buyer types their own rate or picks a lender's quote.
- **Offers walk the buyer through every step:** plan → sent → the seller's answer (accepted, countered, said no, repeat) → confirm the signed contract and its protections → each protection in order with its deadline (inspection → repair request → seller's answer; appraisal → options if low; loan approval) → clear to close. Options at each step, never a recommendation; the agent and attorney have the final word.
- **Contingencies by state:** plain-language explanations of each protection, with each state's standard-form defaults and quirks (attorney review in NJ and IL, option period in TX, due diligence in NC and GA, CA's 17-day defaults, FL's AS IS contract, MA's inspection-waiver ban, NY's attorney contract) and a source link. Other states get the common ranges.
- **Home price trends:** FHFA price index (government data, via FRED) plus Redfin Data Center listing data (days to sell, price drops, list and sale prices; Redfin allows reuse with a citation and link) for the house's county, or the state, on each house and as a free page. Realtor.com and MLS data are not used: they need a license.
- **Privacy:** never store uploaded files; keep only the results, with people's names stripped. Never ask for bank statements or pay stubs: income and savings are typed-in totals. Hide account-like numbers before anything goes to the AI.
- **Not a brokerage:** no negotiating for the buyer, no contract drafting, no neighborhood or demographic judgments (fair housing). Every number is labeled an estimate; the lender's word is final.
- **Business:** sole proprietor to start. Stripe as an individual. Pennsylvania sales tax license and Stripe Tax for PA before the first paid sale. Vercel Pro before public launch (Hobby is non-commercial only).

## Pick up here (saved Dec 23, 2026)

The full list with time estimates is at the top of the build plan doc ("Pick up here (saved Dec 23, 2026)").

- Done Dec 23: full site sweep (`python3 test/site_sweep.py`, 482 page views, clean); FEMA flood checks confirmed working from Vercel; `PAYMENTS_LIVE = false` in `plans.js`: on keystimate.app and *.vercel.app the pass and credit dialogs say "Passes open soon" and grant nothing (`payOpen()`; off those domains, or with `?dev=1` once in a browser, the pretend checkout still works for testing); per-visitor daily caps tightened (AI 40, research 6, lookup 10, comps 10, homes 15); one-line estimate notice on phones; sample projects at close.
- RentCast monthly cap (Dec 23, 2026): RentCast requires the card on file and has no cap of its own, so `api/_usage.js` stops lookups, similar homes and the homes search at 45 requests per billing month (resets on the 17th; `RENTCAST_MONTHLY_CAP` overrides). The count lives in the private Vercel Blob store `keystimate-usage` (connected to the keyday project, free tier); `/api/status` shows `rentcast.used`. Dec 2026 started at 6 already used. When capped, lookups say they're paused until the reset date and the buyer types details in.
- Done by Zach Dec 23: Anthropic Console spend limit $25; Vercel billing address; Redfin permission email sent to economics@rocket.com (waiting on an answer). Still open: Vercel domain contact verification email; X handle; tabled until after emails and Stripe: TikTok Business switch and the website link in the TikTok and Instagram bios (phone apps only); TikTok display name on Dec 29. YouTube tabled (Zach, Dec 23).
- Accounts for the next builds (Dec 23, 2026):
  - Supabase: created through the Vercel Marketplace (Vercel Native, Free plan, database "keystimate", region iad1 / Washington D.C.), connected to the keyday project; its keys are Vercel environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, service role key, etc.). Open it from Vercel → Storage.
  - Stripe: a test-mode sandbox "keystimate-sandbox" through the Vercel Marketplace, connected to keyday (`STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`). Going live later = "Claim Sandbox" in Vercel, then Zach's identity and bank details in Stripe.
  - Resend (done Dec 23): team "keystimate", domain keystimate.app verified (DKIM `resend._domainkey`, CNAMEs `send`/`rsend` → *.forge.rmta.net, `_dmarc` p=none). `RESEND_API_KEY` in Vercel is the keystimate team's sending key (Zach replaced the one the Vercel link made).
  - ImprovMX (done Dec 23): account keystimate@gmail.com, domain keystimate.app, catch-all *@keystimate.app → keystimate@gmail.com; Vercel DNS has MX mx1/mx2.improvmx.com and TXT `v=spf1 include:spf.improvmx.com ~all` (Vercel's ImprovMX preset).
  - Google Cloud (Google sign-in), Dec 23: project "Keystimate" (id keystimate-518617) under keystimate@gmail.com; Google Auth Platform set up (External, app name Keystimate, support/contact keystimate@gmail.com, home/privacy/terms links, authorized domains keystimate.app and zqyqdpipvnkovgeobpba.supabase.co). Web client "Keystimate website": origins https://www.keystimate.app and https://keystimate.app, redirect https://zqyqdpipvnkovgeobpba.supabase.co/auth/v1/callback. Zach presses Create and pastes the client ID and secret into Supabase → Sign In / Providers → Google. Then publish the app (Audience → Publish app; basic scopes need no Google review).
  - Supabase project ref `zqyqdpipvnkovgeobpba`. Auth Site URL https://www.keystimate.app; redirect URLs https://www.keystimate.app/** and https://keystimate.app/**. Google provider enabled; Google app published (In production). Custom SMTP through Resend (smtp.resend.com, port 465, user `resend`, sender hello@keystimate.app "Keystimate") filled in Dec 23; Zach pastes a Resend API key as the password and saves. Until then Supabase's built-in email only reaches members of the Supabase team.
  - Stripe: an email to Zach's personal address invites him to set up / claim the Stripe account. Wait: claim it when going live (after the Stripe build is tested and the PA sales tax license is in place).
- Open questions: Redfin's download page now says "Data may be used for non-commercial purposes only, with attribution to Redfin" (ask economics@rocket.com before launch); RentCast display terms; PA sales tax on passes (accountant); a postal address for marketing emails; attorney review.
- Zip code and town trends: the monthly job (`area-data.yml`) fails because Redfin moved its files (old `redfin_market_tracker/` paths answer 403); counties still work from `redfin_data_center/housing_market/monthly/`. Fix after the Redfin question is settled.
- Then build, in order: accounts (Supabase, Google sign-in), emails (Resend, "email me these results" with an unchecked opt-in), Stripe (passes, credit top-ups, auto-renew; test mode first; then `PAYMENTS_LIVE = true`), server-side limits, brand email on privacy and terms.

## Built (Dec 23, 2026, real accounts)

- Sign-in on keystimate.app is real: Supabase Auth with Google and a one-time email link (`prototype/src/auth.js`, PKCE flow; `?code=` is removed from the address after sign-in). The supabase-js library loads from jsDelivr (pinned 2.121.0) only when `/api/status` returns `auth` (public URL and anon key; the service key stays on the server).
- The project is saved to `public.projects` (one row per account, `user_id` primary key, `data` jsonb, 3 MB cap) a moment after every `save()`, and on leaving the page; the browser keeps a copy (`projKey('cloud')`) so the portal opens instantly. On first sign-in, a browser-only project from before is uploaded; otherwise the free-tool numbers seed a new one. Newer copy wins on load (`_savedAt` vs `updated_at`).
- `api/account.js`: GET returns the account row (creates it), POST `optin` saves the unchecked-by-default "tips and news" choice, POST `delete` deletes the sign-in (rows cascade). It creates the tables and row-level-security policies itself on first call (`SCHEMA`, idempotent; tested on a local Postgres: own rows only, browser can't write `accounts`, delete cascades). `accounts` holds pass, credits and the opt-in for the Stripe and server-limit builds.
- Sign-out clears the browser copy; "Delete my account" deletes server data too. Without the server (artifact, file, tests) the old browser-only account still works. Tests: `npm run test:auth` (stand-in Supabase) and the site sweep.
- Google sign-in uses Google's own button (Google Identity Services, `GOOGLE_CLIENT_ID` in `auth.js`, public) on keystimate.app and `signInWithIdToken` with a nonce, so Google shows keystimate.app instead of the database address (Zach, Dec 23: the long supabase.co name looked like a scam). The redirect button stays as the fallback if Google's script can't load. A custom auth domain would need Supabase Pro ($25/mo) plus the $10/mo add-on; not needed now.
- Email sign-in links land on keystimate.app: the Supabase templates "Magic link or OTP" ("Your Keystimate sign-in link") and "Confirm sign up" ("Confirm your email for Keystimate") link to `{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=email`, and `authBoot` calls `verifyOtp`. Links work on any device. Branded green button, sent from Keystimate <hello@keystimate.app> through Resend.
- The sign-in box redraws as the real one when it opened before sign-in was ready; a browser-only portal (signed in before accounts existed) shows "Save your portal" on home, and signing in uploads it.
- Privacy page lists Supabase, Google and Resend. Footer says "Early access · Passes open soon" when accounts are on.

## Built (Dec 23, 2026, simpler start; Zach's first-use feedback)

- Ask fix (Dec 23): on the live site the AI helper returns plain text, but Ask read `r.text`, so every answer showed blank and still used a question. Ask now accepts both, never counts an empty answer, and removes blank answers saved by the bug and gives their question back (`repairBlankAnswers`). Test: `npm run test:ask`.
- Ask takes documents (Dec 23, Zach): a paperclip next to the question box (and dropping a file on the Ask card) runs the normal document reader (`askDocument` in `ask.js`), so the document is filed in Documents and fills in numbers, then explained in the chat. A question typed before adding the file is answered with it. The results (not the file) are kept in `S.askDoc` and passed to Ask's context as `documentJustAdded`. Uses one document read; follow-ups use questions. `readDocument` now passes `statusId` and `then` through to each file (they were dropped for files).

- Upload receipts (Dec 23, Zach: every upload needs immediate feedback): each file dropped anywhere with the reader (Documents, Lenders, a house's Documents tab) gets a receipt card at once (`UPLOADS`, `drawUploads`, `uploadCard` in `docreader.js`): Received → Reviewing… → ✓ Reviewed, the kind, which house it was added to (or a house picker), the summary, key numbers (`keyLine`), up to 3 safety/big-ticket items, what was filled in, and buttons: See everything it found (full detail in `rd-out`), Ask about this (recap into the Ask chat via `docChatIntro`, then the chat), Open the house. Files dropped while one is reading wait their turn (`READ_QUEUE`) instead of being ignored. Test: `npm run test:uploads`.
- Principle (Zach, Dec 23): nothing is required. Upload where you can, type what you know, or skip it; the site works with imperfect information. Keep it obvious where to go and where to look.
- Setup is two steps: the questions, then Money (`S.setup = 'money'`), laid out like What can I afford?: income, monthly debts, cash you have (one total), and "Keep in the bank after closing" (`buffer`, moved out of Refine). "See my plan" (`data-setupdone`) goes home.
- Setup and the free calculators (Dec 23, Zach: the calculators should be part of setup, saved in the portal, editable later, and carry to every house): setup is questions → Money → Selling your home (only when they'll sell; `S.setup = 'selling'`) → home. Each step can be skipped ("Skip for now, add it later"). My file opens with **Your numbers** (`NUM_TOOLS`, `numCards()` in `main.js`): What you can afford (Money), Monthly payment (new portal page `calc`: `calcView`/`updateCalc`/`calcResult` in `organize.js`, saved in `S.calc`, priced with `houseCostAt` so it matches a house at that price), Selling your home, Home price trends; each shows its saved figure. The sale net now flows into Money and every house by itself (`saleCalc`, `syncSale`), with a checkbox "I'll use money from selling my home toward this purchase" (`S.profile.selling`); the old "Use $X in Money" button is gone. Start here lists Selling when they're selling. Signed-in buyers on the free afford, payment and equity pages see "Your saved numbers are in your portal" with a button to the portal page. Fixed: setup's earlier stages weren't ticked done (the stage was cleared before it was read). Test: `npm run test:setup`.
- Lenders leads with the upload box ("Drop your Loan Estimate or pre-approval letter"); typing is "Type the numbers in instead". One lender is enough: the first lender added (read or typed) becomes `costBasis`, so every house uses its rate and fees; a line at the top says which numbers houses use, with a picker. A second quote is mentioned as optional. Pre-approval stage tasks say the same.
- Home shows a "Start here" card (Your money → Add a house → Your lender's numbers, optional) until money and a house are done or it's hidden (`S.startHidden`); while it shows, the stage guide is one line with a link.

## Next build steps

1. Done Dec 23 (see "Built (Dec 23, 2026, real accounts)"). Email and password sign-in was left out on purpose: Google and the email link cover it without storing passwords.
2. Resend emails: "email me these results" on every free tool (collects the email with an opt-in box), the pass-ending reminder, receipts.
3. Stripe Checkout (test mode first) for the three passes, with the auto-renew choice passed through (subscription when checked, one-time payment when not); webhook sets the pass. Stripe Tax for PA.
4. Enforce AI credits and the free-house allowance on the server (`api/ai.js`, `api/research.js`), not only in the browser. Reuse a house's records check for 30 days. Add a monthly RentCast cap (each lookup uses 2 requests; free plan has 50 a month).
5. Done Dec 21: FEMA flood zone. Still to do: Loan Estimate decoder by section; insurance quote as a document type; insurance adjusted by house risks; "what changed" with the dollar impact; Verified / Estimated / Unconfirmed labels.
6. Done Dec 21: terms of use page. Still to do: set `CONTACT_EMAIL` in `prototype/src/privacy.js` once there is a brand email; update the privacy page when accounts, email, Google sign-in and Stripe go live.
7. Done Dec 21, 2026: every visible name uses `BRAND`.
8. Before public launch, if the FRED key is added: confirm the terms for showing Optimal Blue's daily index commercially (copyrighted by Optimal Blue). Without the key, the site uses Freddie Mac's weekly survey only.
9. Outside data is saved into `data/` by GitHub Actions, not fetched by Vercel (Vercel's servers can't reach FRED): `data/rates.json` every weekday (`.github/workflows/rates.yml`: Freddie Mac's weekly survey from freddiemac.com; the daily Optimal Blue index by loan type is used instead when a free FRED API key is saved as the GitHub secret `FRED_API_KEY`, because only FRED's API answers cloud servers), `data/redfin.json` and `data/fhfa.json` monthly (`.github/workflows/market-data.yml`). Each can be run by hand from the Actions tab. Redfin's Data Center files are at `redfin-public-data.s3.us-west-2.amazonaws.com/redfin_data_center/` (reuse allowed with a citation and a link to Redfin; keep the credit line). FHFA files come from fhfa.gov (government data).
10. Have a real estate attorney review `STATE_RULES` in `contingencies.js` before launch, and add more states over time. Keep a source link on every state note.
11. Done Dec 21: the document reader reads days on market, original price, price cuts and basement space from listing screenshots and PDFs.

## Built (Dec 17, 2026)

- `plans.js`: passes, prices, credits, free allowance, AI meter and checks (`aiCheck` before an action starts, `aiSpend` after it succeeds). Browser-only for now.
- Pricing page, FAQ, unlock dialog (pass choice plus an unchecked "Renew automatically" box) and account page (plan, renew toggle, AI meter, delete everything) match the decisions above. A free account opens the portal; old `paid: true` accounts carry over as a 3-month pass.
- Privacy page at `#/privacy` (`privacy.js`), linked in the footer. It describes the product as it is today: accounts and payments simulated in the browser, Anthropic, RentCast and Vercel as services, names left out of document results.
- Document reader prompt says to use roles, never people's names.
- Per-house scorecard (`scorecard.js`): stars per category, matters-most, must-haves; shows on the house card, compare table and pros and cons.
- "Continue with Google" button on sign-in is a placeholder that uses the email path until Supabase is set up.

## Built (Dec 17, 2026, second pass)

- Prices: 12 months is $60.
- `options.js`: "Offer options to consider" at the top of each house's Offer tab (accept the counter, meet in the middle, asking price, below asking, seller pays closing costs, the price that fits the budget, rising to beat other offers), shaped by days on market, price drops and what the agent says about interest; "Start my offer plan from this" fills the offer form. "What this means for you" on each house's Summary (budget fit, cash left as months of payments, pre-approval, when mortgage insurance ends, what 0.25% on the rate costs) plus "Ways to make it work" with the dollar effect of each. "Needs your attention" on the portal home.
- `rates.js` + `api/rates.js`: today's average 30-year rate by loan type from Optimal Blue's daily index on FRED, Freddie Mac's weekly survey as backup, cached 6 hours. Falls back to a labeled 7.25% planning guess.
- Sample buyer is now at stage 4 with a counteroffer in progress, four houses (one hot, one slow with a price cut, one passed), scorecards, an AI pros and cons review, records checks, three documents, two Loan Estimates, a four-person team and an Ask conversation.
- Fixed `houseCostAt` in `core.js`: with a seller credit and a planned down payment it could settle on the wrong down payment, because the credit limit steps up at 10% and 25% down. It now searches for the exact cash needed.

## Built (Dec 17, 2026, third pass)

- `contingencies.js`: what each protection is, state rules (`STATE_RULES`), the protections list on the offer form with days and what you give up without each, the "confirm your signed contract" step after "They accepted", and the deal tracker (each protection's deadline, buttons for what happened, inspection repair-request options with dollar effects and the seller's answer, low-appraisal options, loan problems). Deadlines are built from the signed contract. A stepper at the top of the Offer tab shows where the deal stands.
- `api/lookup.js`: listing history from RentCast (original price, price cuts, relisting, real days for sale, county code). Offer options use relisting and how this house compares with typical days on the market nearby.
- `api/market.js` + `trends.js`: home price trends (county yearly index, state quarterly index, median days to sell, price-cut share, median asking price). "Home prices near this house" on each Summary tab and a free "Home price trends" page at `#/trends`.
- UX review fixes: after a counter, offer options stay between the buyer's last offer and the seller's counter (plus "stand firm" and "their price with more credit"); credit options never exceed the loan's limit; the live decision card comes first and the options fold under "Help me think it through"; recording "accepted" asks for confirmation that both sides signed; "Undo the last entry" and "Change this answer" everywhere; earnest money is the first deal step and steps sort by deadline; ticking a date in Deadlines updates the tracker; repair requests take any amount and use the Repairs tab's choices; appraisal reconsideration; outcome buttons are neutral; compact sample bar and stepper on phones.
- The sample portal has a "See step" picker in the demo bar (`sampleAt(stage)` in `core.js`), filled in for all six steps, including a deal mid-way and one ready to close.

## Built (Dec 21, 2026)

- Homes that fit my budget: `api/homes.js` (RentCast `/listings/sale`, one request per area, cached 24 hours at Vercel's edge, 40 a day per visitor, no agent or office names passed on) and `prototype/src/findhomes.js` (portal page `#find`, reached from Houses → "Find homes that fit"). The budget defaults to the comfortable payment from Money; each area's top price comes from the engine; each house gets its own true monthly and cash to close; Fits / Stretch labels; sorted by monthly cost only; "Add to my houses" (no automatic records check, so no AI credits spent). Pass holders only, checked in the browser; `FIND_PER_DAY` (10 area searches a day) is in `plans.js`. The sample portal and the Claude artifact show sample listings. Every link goes to Zillow, in Zillow's own URL formats (checked in a browser Dec 21, 2026): "Look it up on Zillow" opens `zillow.com/homes/<address>_rb/` (Zillow redirects to the house's page), and each area has "See every home in this range on Zillow" (`/homes/for_sale/<zip or City,-ST>_rb/<min>-<max>_price/<beds>-_beds/<baths>-_baths/`), because RentCast has most listings, not always every one. Zillow is only linked to, never read. The free "What can I afford?" result has a teaser that opens the search for pass holders and the pricing page for everyone else. Tests: `test/homes.test.js`.
- Still to do for it: move the pass check and the daily limit to the server with accounts (step 4), confirm RentCast's display terms, and a paid RentCast plan once there are paying buyers (Zach's call, Dec 21, 2026: stay on the free plan until the site sees real use; it covers about 2 paying buyers a month; Foundation is about $74 a month for 1,000 requests, about 35 to 40 buyers).

## Built (Dec 21, 2026, rename)

- Renamed to Keystimate everywhere a person can see it: site header and footer, page title and description, hero (main tagline as the headline, supporting line first in the lede), portal, Ask (`Ask Keystimate`, and the AI's own instructions), document reader, tour, exports (Word, PowerPoint, CSV, backup file name), README and package name.
- Accuracy fixes in the same pass: hero kicker says "portal from $20" (not "one-time portal"); the portal feature card no longer promises several projects (one purchase per account); the free list on Pricing includes Home price trends; the page description lists the 1-, 3- and 12-month passes and the free first house.

## Built (Dec 21, 2026, prices and lines)

- New passes and credits (see Plan and decisions). FAQ and "How it works" read the pass lengths from `PASSES`.
- Supporting line is now "Every estimate between you and your keys."; "Key numbers. Real estimates." leads the free calculators; "From first estimate to final key." leads the guide, the portal section and the tour's roadmap step; "Know the numbers before you make the offer." sits under "How Keystimate works".

## Built (Dec 21, 2026, selling costs)

- "Your home's equity" (`#/equity`) explains every selling cost and fills it in by the home's state: listing agent and buyer's agent shown separately with the state average (`COMMISSION_AVG` in `statedata.js`, Clever survey updated Dec 1, 2026), a box for offering to pay the buyer's agent (86% of agents say sellers typically still do, FastExpert survey via Real Estate News, Nov 2026), the seller's share of transfer tax with the state's custom (`sellerTransferPct`, `sellerTransferNote`), owner's title (I pay / buyer pays / not sure, about 0.5% unless the buyer pays), settlement fee, attorney ($1,000 by default in `ATTORNEY_STATES`), credits to the buyer (1%), getting the home ready ($1,500), HOA papers. A "What isn't counted" list (prorated tax, loan interest, capital gains, moving) and source links. The result says where the total sits against the usual 6% to 10%.
- "What can I afford?" shows a one-line selling-cost summary with a link to the equity page; choosing a buying state fills in the selling state too until the buyer picks one. The portal's Selling page has state averages in each hint and a "Fill in typical costs" button.

## Built (Dec 21, 2026, trends by place; down payment in dollars)

- Home price trends page (`#/trends`): the state overall, then "Compare zip codes and towns" (up to 4 zip codes, towns or counties side by side: median sale price and change, days to sell, share of listings with a price cut, homes sold, homes for sale, with a "few sales" warning under 5 sales), then "Every county in <state>" (A to Z, with a Compare button). Each house's Summary adds a line for the house's own zip code. `api/areas.js` serves counties from `data/redfin.json` and zip codes and towns from `data/areas/<ST>.json`, built monthly by `scripts/area-refresh.js` (`.github/workflows/area-data.yml`, Redfin's `redfin_market_tracker/zip_code_market_tracker.tsv000.gz` and `city_market_tracker.tsv000.gz`, All Residential, rolling 90 days). `vercel.json` ships `data/areas/**` with the function. Until the first run, zip codes and towns say the data arrives with the next monthly update; counties work now. Market numbers only, never anything about who lives there. Tests: `test/areas.test.js` with fixtures in `test/fixtures/`.
- Monthly payment calculator: the down payment can be typed as a percent or in dollars (a % / $ switch that converts the value), with "That's $X" or "That's X% of the price" and a note that the down payment is only part of the cash to close.

## Built (Dec 21, 2026, full review)

- Math triple-checked: the Python recheck (`test/independent_check.py`) plus hand checks of 20% down (no PMI), FHA over $726,200 (0.75% yearly), FHA 10% down (0.50%), VA exempt and later use (3.3%), every seller-credit cap, tax and insurance, and sale payoff after 24 months. 2027 limits ($855,400 conforming, $556,010 FHA floor), FHA 1.75% / 0.55% / 0.50%, VA fees and USDA 1% / 0.35% confirmed against FHFA, HUD, VA and USDA.
- Tap-to-explain everywhere: `autoTerms` (core.js) links the first mention of each glossary term on any page after every redraw (`AUTO_TERMS`), skipping headings, buttons, labels and tables.
- Buyer's agent pay: "Your agent's pay, from your buyer agreement" (%) in Money; on each house's Offer tab, "Your agent's pay" is ticked as seller-paid by default; untick it and `agentFee(h)` adds it to that house's cash to close and cost sheet (not counted against the seller-credit limit).
- "Needs your attention" stacks its button under the text on phones; the sign-in box closes on back or a new page; "Still in the bank after closing"; the afford note says some loans allow up to about 50% for all debts.

## Built (Dec 21, 2026, flags, flood, close and move in, credits, terms)

- **What to know about this house** (`flags.js`, top of each house's Summary): flags in three levels ("Major issue", "Ask about this", "Good to know"), each with the number behind it and its source: public records cross-checks, FEMA flood zone, asking price vs RentCast's estimate range, listing vs records square footage, basement counted in square footage, HOA as a share of price, a recent sale at a much lower price, relisting, price cuts, not listed for sale, built before 1978. Never a fair price or an offer recommendation.
- **FEMA flood map and similar homes nearby**: `api/checks.js` (`kind=flood`: FEMA National Flood Hazard Layer, layer 28, by the house's coordinates from RentCast, free; `kind=comps`: RentCast `/avm/value` with 10 comparables, one request, cached a week). RentCast's comparables are LISTINGS with listed prices, not confirmed sales; the page says so. Results saved on the house (`h.fema`, `h.comps`), re-checked after 30 days or with "Check again". FEMA's zone wins over the AI web search. Sample houses get labeled sample results. Tests: `test/checks.test.js`. Not yet verified from Vercel (FEMA reachability); fall back is the AI records check.
- **Faster first result**: pasting a link and tapping "Add house" looks it up and opens the house right away; flood map and similar homes run right after, the AI records check behind them, with a status line on the flags card.
- **Phones**: "Add it from a screenshot" leads the add-house form on phones (reader reads the listing straight into a new house, including days on market, original price and cuts, and basement square footage). House Summary folds similar homes, flood map, area trends and pros and cons into one-line summaries on phones (open on desktop). Bigger tap targets (state picker, stars); scorecard stacks on phones.
- **Close and move in** (`movein.js`): a Projects tab on every house (before you move in / first year / someday, rough cost, done), one-tap ideas from repairs the buyer will handle and low scorecard ratings; a Word **final report** per house (purchase, protections and results, repair requests, repairs and decisions, flags, documents, team, projects, first-year numbers). The portal's "Close and move in" page (route `firstyear`) leads with the house, its projects and the report.
- **AI credit top-ups** (`CREDIT_PACKS` in `plans.js`): 100 credits for $5, 300 for $10, pass holders only, one payment, last until the pass ends; offered from the meter when running low, the out-of-credits message and the account page. Simulated until Stripe.
- **Terms of use** at `#/terms` (`terms.js`, reads prices and credits from `plans.js`), linked in the footer, sign-in and payment dialogs. Privacy page updated Dec 21, 2026 (FEMA, nearby listings, public data downloads, screenshots, projects, credit top-ups). Both need an attorney review before launch and `CONTACT_EMAIL` once the brand email exists.

## Marketing (Dec 21, 2026)

- Zach doesn't want to do marketing himself; Claude makes the videos. Screen recordings of the real site with an AI voiceover, not AI-generated people or scenes (they look fake).
- `marketing/make_video.py` builds a 1080x1920 video from a script file with no human work; every number is checked against the page (`expect`) so a wrong number stops the build. First video: `videos/01-cash-to-close.json`.
- Videos are full-screen recordings (no caption bar, Zach's call Dec 23, 2026), free voice (Kokoro, open source, commercial use allowed), no Higgsfield and no credits; the only cost is Zach's Claude plan usage. End card says "On your phone or computer".
- Agents (set up Dec 23, 2026; role files and rules in `agents/`, queue in `marketing/queue.json`, research in `marketing/research.md`): scheduled tasks "Keystimate marketing team" (Saturdays 1:34 PM ET: plans and builds next week's videos, scriptwriter and separate reviewer sub-agents, sends them to Zach to approve), "Keystimate publisher" (daily 7:09 PM ET: schedules approved videos in Buffer, which posts them to TikTok and Instagram at 7:30 PM ET; no computer needed) and "Keystimate researcher" (Mondays 6:38 PM ET: post stats, comments, buyer questions, topic ideas). Posting starts Sun Dec 27, 2026 with videos 02, 03, 04, 05, 01 (approved Dec 23); 06 (pricing) is on hold until Stripe is live. Zach approves every video in chat.
- Buffer (set up Dec 23, 2026; free plan, 3 channels, 10 scheduled posts per channel): TikTok connected and posting automatically; Instagram connected as a personal profile, so Buffer won't auto-post until it's reconnected as a Business account. Videos 02, 03, 04, 05, 01 are scheduled on TikTok for Dec 27 to 31 at 7:30 PM ET (post ids in `marketing/queue.json`).
- Analytics (Dec 23, 2026): Plausible (Zach's account, also used for Trika), site keystimate.app, script `pa-0u-V3FrCl3qXqStnjXIKZ.js` in the head of `prototype/app.html` with `plausible.init({hashBasedRouting:true})` so `#/` pages count separately. Cookieless; listed on the privacy page. Verified live Dec 23. Only www.keystimate.app is counted (Plausible Shields, hostname allow list). Opening the site once with `?notrack=1` stops counting that device's visits (`?notrack=0` undoes it); Zach's desktop Chrome is set. Instagram posts in Buffer are reminders (Zach taps to publish) until it's reconnected as a Business account.
- Later: one dashboard across Keystimate, Trika and future products (each product keeps its own repo with the same agents/ and marketing/ layout). Paid ads (Fastlane or a small Housing-labeled Meta campaign) after launch.

## Agreed but not built yet

- Tabled (Zach, Dec 21, 2026): read-only share link for an agent or lender; permit checks (skipped).

- Optional, low priority (Zach): add a free FRED API key as the GitHub secret `FRED_API_KEY` for daily rates by loan type; then check Optimal Blue's commercial-use terms.

### Homes that fit my budget: built Dec 21, 2026 (see "Built (Dec 21, 2026)"); notes kept here for the design

A reverse search: start from what the buyer can afford each month, all-in, and show houses for sale that fit. The point is that most buyers only count principal and interest; this counts taxes, insurance, mortgage insurance and HOA too, before they ever talk to an agent or lender.

- **Who:** pass holders only. Free accounts see a teaser on the affordability calculator ("See homes that fit this budget, included with a pass").
- **Inputs:** the buyer's comfortable monthly payment from the affordability tool (typed-in income, debts, savings; never statements), loan type, planned down payment, and the areas they choose (zip codes or a city, up to 3), plus optional minimum beds and baths and home type.
- **Step 1, price ceiling:** turn the monthly budget into a top price for each area using the engine (`keystone-calc.js`): payment, the state's tax rate with reassessment on sale, the state insurance average, mortgage insurance, no HOA. Search up to 10% above it, because tax and HOA vary by house.
- **Step 2, one RentCast request per area:** `/listings/sale` with `city`/`state` or `zipCode`, `status=Active`, `price=min:max` (range with a colon), beds and baths filters, `limit` up to 100. Cache each area's results for 24 hours.
- **Step 3, a true monthly for each house:** recompute with that listing's HOA, its tax (from records when known, otherwise the state rate after reassessment), the insurance estimate and mortgage insurance, plus cash to close against the buyer's savings. Label each "Fits," "Stretch" (up to 10% over) or hide it. Sort by true monthly cost only.
- **Each result shows:** price, true monthly with a breakdown (principal and interest, tax, insurance, mortgage insurance, HOA), cash to close, days on market, a link to the listing, and "Add to my houses."
- **Credits and limits:** the search uses no AI, so no credits, but RentCast requests cost money. Limit searches per pass (for example 10 a day), reuse cached areas, and count them in the monthly RentCast cap (step 4).
- **Rules:** not a brokerage, so no "best house" picks and no ranking except by cost. Areas are only the ones the buyer types in. No neighborhood, school or demographic suggestions (fair housing). Every number is labeled an estimate. No listing photos (RentCast has none); link out instead.
- **Before launch:** confirm RentCast's terms allow showing listing results to paying users.
- **Later:** saved searches with an email when a new house fits (needs Resend).

### Ideas from TelloHome (agreed Dec 21, 2026)

TelloHome (tellohome.com) checks a single listing for red flags. Keystimate covers the whole purchase. Worth adding, in this order:

1. **Red flags by severity:** three plain levels, "Good to know," "Ask about this" and "Major issue," each with the number behind it, on each house's Summary.
2. **Square footage checks:** basement counted as living area, and listing size vs. public records size (flag a mismatch).
3. **Tax jump after the sale:** "Taxes may go from $X to about $Y" for states that reassess on sale (`statedata.js`), and HOA dues as a share of the price.
4. **Price check against nearby sales:** RentCast comparable sales as a range ("nearby sales suggest $A to $B"). Never a "fair price" or an offer recommendation.
5. **A faster first result:** show the house as soon as RentCast answers (aim for about 15 seconds); the records check finishes in the background.
6. **Screenshot reader first on phones:** build step 11 is the phone path for listing details.
7. **Pass page wording:** the 3-month pass covers a typical home search (check the source, such as NAR, before citing a number).
8. **Chrome extension, last:** a "Check this home" button on Zillow, Redfin, Realtor.com and Trulia that reads the listing already open in the buyer's browser and adds the house. Computer only. Show listing photos only inside the buyer's own account or link back. Ask the attorney about Zillow's terms first. Chrome Web Store fee is $5.

Not adding: neighbor owner names (privacy, fair housing) and "fair price" / offer ranges (offers stay options). Keep the free first house instead of a teaser report.

### Other agreed items

- Optional cash reserves check. (Share link tabled; credit top-ups built Dec 21.)

## How the code is laid out

| Path | What it is |
| --- | --- |
| `index.html` | The whole site in one file, built from `prototype/` and `lib/` |
| `prototype/src/*.js` | One file per feature; concatenated into one script by `build.js` (top-level names must not clash) |
| `prototype/keystone-calc.js` | The calculation engine: loan programs, mortgage insurance, cash to close, seller credit caps, affordability, rule checks |
| `prototype/src/plans.js` | Passes, prices, AI credits, free-house allowance, AI meter |
| `prototype/src/privacy.js` | Privacy page |
| `prototype/src/options.js` | Offer options, "What this means for you", home attention card |
| `prototype/src/contingencies.js` | Protections by state, the signed-contract step, the deal tracker |
| `prototype/src/trends.js` | Home price trends card and free page |
| `prototype/src/rates.js` | Today's rate in every calculator, and its explainer |
| `prototype/src/scorecard.js` | Per-house scorecard |
| `prototype/src/findhomes.js` | Homes that fit my budget (pass holders) |
| `prototype/src/flags.js` | What to know about this house: flags by level, flood map, similar homes nearby |
| `prototype/src/movein.js` | Projects per house and the final report |
| `prototype/src/terms.js` | Terms of use page |
| `api/checks.js` | FEMA flood zone and RentCast similar listings |
| `prototype/src/statedata.js` | State table: tax rate, insurance average, transfer tax and who pays, mortgage recording tax, reassessment on sale |
| `lib/address.js` | Reads an address out of a Zillow, Redfin, Realtor.com or Trulia link |
| `api/lookup.js` | RentCast property lookup |
| `api/homes.js` | RentCast sale listings for one area and price range (Homes that fit my budget) |
| `api/ai.js` | Claude API for document reading, pros and cons, questions |
| `api/research.js` | Claude with web search for public records per house |
| `api/status.js` | Which features are switched on |
| `api/market.js` | Home price trends and pace of sales, from `data/fhfa.json` and `data/redfin.json` |
| `scripts/redfin-refresh.js`, `scripts/fhfa-refresh.js`, `scripts/rates-refresh.js` | Build `data/redfin.json`, `data/fhfa.json` and `data/rates.json` (run by the GitHub workflows) |
| `api/rates.js` | Today's average mortgage rates, from `data/rates.json` |
| `marketing/` | Video maker (`make_video.py`): records the site in phone shape, free AI voice (Kokoro), captions; scripts in `marketing/videos/`, rules in `marketing/README.md` |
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
