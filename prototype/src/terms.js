// ================= Terms of use =================
// Plain-language terms that match how the site works today. Have an attorney review before public launch,
// and update the date whenever they change. Prices, credits and refunds come from plans.js so they stay in step.
const TERMS_UPDATED = 'December 21, 2026';
function termsPage() {
  const contact = CONTACT_EMAIL ? `<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>` : 'the contact email listed on our privacy page';
  const passes = PASSES.map(p => `${p.label} for $${p.price}`).join(', '), packs = CREDIT_PACKS.map(k => `${k.credits} credits for $${k.price}`).join(' or ');
  return `${H1('Terms of use', `The rules for using ${BRAND}, in plain words. Last updated ${TERMS_UPDATED}.`, ' ')}
  <div class="card legal">
  <p><b>The short version:</b> ${BRAND} helps you plan a home purchase with estimates. It is not a lender, a real estate agent or a lawyer, and every number is an estimate. Passes are one payment and renew only if you choose. Refunds are for mistakes and double charges. Be fair to others when you use the site.</p>

  <h2>1. Agreeing to these terms</h2>
  <p>By using ${BRAND}'s website or portal, you agree to these terms and to our <button type="button" class="term" data-site="privacy">privacy page</button>. You must be at least 18. ${BRAND} is operated as a sole proprietorship based in Pennsylvania ("we", "us").</p>

  <h2>2. What ${BRAND} is, and what it isn't</h2>
  <ul>
   <li>${BRAND} gives you calculators, a guide and a portal to organize a home purchase and estimate its costs.</li>
   <li>We are <b>not a lender, mortgage broker, real estate brokerage, appraiser, home inspector, insurance agent, attorney, or tax or financial advisor</b>. We don't negotiate for you, write contracts, or recommend a price to offer.</li>
   <li><b>Every number is an estimate for planning.</b> Rates, taxes, insurance, loan rules and market data change and can be incomplete. Your lender sets your actual rate, costs and approval; your agent, attorney, inspector and insurer give the final word in their areas.</li>
   <li>Some features use AI to read documents and search public records. AI can be wrong. Check anything important against the source before you rely on it.</li>
  </ul>

  <h2>3. Your account</h2>
  <ul>
   <li>Keep your sign-in secure and your email current. You're responsible for what happens under your account.</li>
   <li>Each account holds one home purchase. A free account includes your first house with a limited amount of AI help; more houses need a pass.</li>
  </ul>

  <h2>4. Passes, AI credits and payments</h2>
  <ul>
   <li>Passes are ${passes}. Each is one payment for that length of time.</li>
   <li><b>Automatic renewal is off unless you turn it on</b> at checkout. If it's on, we charge the same pass again when it ends, email you a week before, and you can turn it off anytime in your account.</li>
   <li>Each pass includes AI credits. Reading a document, checking public records and answering questions use credits; calculations, cost sheets and exports don't. You can add more credits with one payment (${packs}). Credits have no cash value and end when your pass ends.</li>
   <li>Prices include no hidden fees. Sales tax is added where the law requires it.</li>
   <li><b>Refunds:</b> if you were charged by mistake or charged twice, contact us and we'll refund that charge. Otherwise, passes and credits aren't refundable once bought.</li>
   <li>When your pass ends, your file stays readable and you can export it; adding and changing things needs a new pass.</li>
  </ul>

  <h2>5. Data from other sources</h2>
  <p>Property facts and similar listings come from RentCast; flood zones from FEMA's public flood map; market trends from Redfin and the FHFA home price index; average rates from Freddie Mac. These sources can be incomplete, out of date or wrong, and we don't control them. Links to Zillow and other sites go to services we don't run; their own terms apply there.</p>

  <h2>6. Your information and uploads</h2>
  <ul>
   <li>What you type and upload stays yours. You let us use it only to run ${BRAND} for you, as described on our privacy page. We keep what's found in a document, not the file.</li>
   <li>Only upload documents you have the right to share. Please don't upload more personal information about other people than the task needs.</li>
  </ul>

  <h2>7. Using ${BRAND} fairly</h2>
  <p>Don't use ${BRAND} to:</p>
  <ul>
   <li>break the law, including fair housing laws, or make decisions about people based on race, color, religion, sex, disability, familial status, national origin or any other protected trait;</li>
   <li>copy, scrape, resell or bulk-download the site, its data or its reports, or use automated tools to run it at scale;</li>
   <li>get around the limits on accounts, houses or AI credits, or interfere with the site or other people's use of it;</li>
   <li>upload anything harmful, such as malware, or anything you don't have the right to share.</li>
  </ul>

  <h2>8. What's ours, and what's yours to keep</h2>
  <p>The site, its design, text and software belong to us. Reports and files you export, like a cost sheet, a tour packet or a final report, are yours to keep and share for your own purchase.</p>

  <h2>9. No warranties</h2>
  <p>${BRAND} is provided "as is." To the fullest extent the law allows, we don't promise it will be error-free, always available, or that any estimate will match what your lender, the county, an insurer or the market says.</p>

  <h2>10. Limits on our liability</h2>
  <p>To the fullest extent the law allows, we aren't responsible for indirect or consequential losses, such as a missed deadline, a higher price or rate, or a lost deal, that come from relying on an estimate. Our total responsibility for any claim is limited to what you paid us in the 12 months before the claim, or $100, whichever is more.</p>

  <h2>11. Ending your use</h2>
  <p>You can stop using ${BRAND} and delete your account and everything in it anytime from your account page. We may suspend an account that breaks these terms, and we'll tell you why when we can.</p>

  <h2>12. Changes to these terms</h2>
  <p>If we change these terms, we'll update this page and the date at the top. If a change is significant and you have an account, we'll tell you by email first. Using ${BRAND} after a change means you accept it.</p>

  <h2>13. The law that applies</h2>
  <p>These terms are governed by the laws of Pennsylvania. Any dispute will be handled in the state or federal courts located in Pennsylvania, unless the law where you live gives you the right to bring it elsewhere.</p>

  <h2>14. Contact</h2>
  <p>Questions about these terms, or a charge you need fixed: ${contact}.</p>
  </div>`;
}
