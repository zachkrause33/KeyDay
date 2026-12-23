// ================= Privacy page =================
// Written to match what the site actually does. Update it whenever data handling changes.
const PRIVACY_UPDATED = 'December 21, 2026';
const CONTACT_EMAIL = ''; // add the brand email once the domain is set up
function privacyPage() {
  const contact = CONTACT_EMAIL ? `<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>` : 'the contact email we\'ll list here before launch';
  return `${H1('Privacy', `How ${BRAND} handles your information. Last updated ${PRIVACY_UPDATED}.`, ' ')}
  <div class="card legal">
  <p><b>The short version:</b> you type in totals, not account numbers. Documents you upload are read and then discarded; we keep only what was found in them, never the file. We don't sell your information, show ads or pass your name to lenders, agents or anyone else.</p>

  <h2>What you give us</h2>
  <ul>
   <li><b>Numbers you type in</b>, like income, monthly debts, savings totals, price ranges and rates. We never ask for bank, brokerage or credit card logins, statements or pay stubs.</li>
   <li><b>Houses you add</b>: addresses, listing links you paste, prices and details, and your own notes and ratings.</li>
   <li><b>Documents and screenshots you drop in</b>, like listings, disclosures, inspection reports, Loan Estimates and pre-approval letters.</li>
   <li><b>Projects and notes</b> you keep for each house, which go into the final report you can download.</li>
   <li><b>Your email address</b> if you make an account, sign in with Google, or ask us to email you results.</li>
  </ul>

  <h2>How documents are handled</h2>
  <ul>
   <li>Your file is opened in your own browser. Before anything is sent for reading, long numbers that look like account, loan or Social Security numbers are hidden.</li>
   <li>The text, or pictures of scanned pages, is sent to our AI provider to be read. Photos and scans are sent as pictures, so cover account numbers before uploading them.</li>
   <li>We keep the results, like a summary, the items found and the numbers that fill in your tools. We do not keep the file itself, and we don't keep the names of people mentioned in it.</li>
  </ul>

  <h2>Where your information is kept</h2>
  <p>When you sign in, your account and your portal (houses, numbers, notes and document results) are saved in a private database tied to your sign-in, so you can pick up on any device. Only you can open it. A copy is also kept in your browser so the portal opens quickly; signing out removes that copy. Deleting your account from the Account page deletes your sign-in and everything saved with it.</p>
  <p>The free calculators keep your numbers only in the open browser tab. Nothing is saved to an account unless you choose to.</p>

  <h2>Services that help run ${BRAND}</h2>
  <p>We share only what each service needs to do its job:</p>
  <ul>
   <li><b>Anthropic (Claude)</b> reads documents, checks public records and answers your questions. It receives the document text or the question with the house details needed to answer. Anthropic's commercial terms say it may not train its models on what we send.</li>
   <li><b>RentCast</b> looks up public property facts, like beds, baths, taxes and listing price, for an address you add, and finds similar homes listed nearby. It receives the address and the home's basic details only. For "Homes that fit my budget" it receives the areas and price range you search, never your income or savings.</li>
   <li><b>FEMA</b> (the U.S. Federal Emergency Management Agency) shows the flood zone at the house's spot on its public flood map. It receives the map coordinates of the house only.</li>
   <li><b>Public data we download</b>, like Redfin's market data, the FHFA home price index and Freddie Mac's mortgage rate survey, is saved to our site ahead of time. Nothing about you is sent to get it.</li>
   <li><b>Plausible Analytics</b> counts visits: which pages are viewed, the referring site, and the country, browser and device type. It uses no cookies, doesn't collect personal information and doesn't follow you across other websites. It never sees what you type into a calculator or the portal.</li>
   <li><b>Vercel</b> hosts the website. Like most hosts, it keeps standard technical logs, such as IP addresses, for security and to limit misuse.</li>
   <li><b>Supabase</b> runs sign-in and stores your account and your saved portal in a database in the United States. It receives your email address and what you save in the portal.</li>
   <li><b>Google</b>, if you choose "Continue with Google", confirms who you are and shares your name, email address and profile picture with us. We don't get your Google password or anything else in your Google account.</li>
   <li><b>Resend</b> sends the emails you ask for, like sign-in links. It receives your email address and the message. If you tick the box to get ${BRAND} tips and news, we keep that choice with your account; you can unsubscribe anytime.</li>
   <li>Coming soon, and listed here before it goes live: Stripe for passes and extra AI credits. Stripe handles card details directly; we never see or store your card number.</li>
  </ul>

  <h2>What we don't do</h2>
  <ul>
   <li>We don't sell or rent your information.</li>
   <li>We don't run ads or advertising trackers.</li>
   <li>We don't send your details to lenders, agents, insurers or anyone else, and no one pays us to steer you.</li>
   <li>We don't make judgments about neighborhoods or the people who live in them.</li>
  </ul>

  <h2>Emails</h2>
  <p>If you ask us to email results, or make an account, we use your email for that and for important account messages, like a reminder before your pass ends. Product news is only sent if you opt in, and every such email has an unsubscribe link.</p>

  <h2>Your choices</h2>
  <ul>
   <li>Delete a house, a document's results or your whole project anytime in the portal.</li>
   <li>Ask us what we have about you, or ask us to delete it, at ${contact}. We'll respond within 30 days.</li>
   <li>Turn off automatic renewal anytime in your account, if you turned it on.</li>
  </ul>

  <h2>Security</h2>
  <p>Connections to ${BRAND} are encrypted. We collect as little as we can, keep results instead of files, and hide account-like numbers before documents are read. No system is perfectly secure, so please don't upload anything you aren't comfortable sharing for this purpose.</p>

  <h2>Children</h2>
  <p>${BRAND} is for adults buying a home. We don't knowingly collect information from anyone under 18.</p>

  <h2>Changes</h2>
  <p>If we change how we handle your information, we'll update this page and the date at the top. If a change is significant and you have an account, we'll tell you by email first.</p>

  <p>See also our <button type="button" class="term" data-site="terms">terms of use</button>.</p>
  <p class="k" style="margin-top:22px">${BRAND} is not a lender, mortgage broker or real estate brokerage. Every number is an estimate for planning; your lender sets your actual rate, costs and approval.</p>
  </div>`;
}
