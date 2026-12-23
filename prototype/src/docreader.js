// ---------------- Document reader: PDF or photo upload, read by AI ----------------
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const KINDS = [
  ['le', 'Loan Estimate', 'le'], ['cd', 'Closing Disclosure', 'cd'], ['contract', 'Purchase agreement', 'contract'],
  ['inspection', 'Home inspection report', 'inspection'], ['disclosure', 'Seller\'s disclosure', 'disclosure'], ['hoa', 'HOA documents', 'hoa'],
  ['agreement', 'Buyer agreement', 'agreement'], ['appraisal', 'Appraisal report', 'appraisal'], ['listing', 'Listing for a home for sale', null], ['floorplan', 'Floor plan', null], ['preapproval', 'Pre-approval letter', 'preapproval'], ['other', 'Something else', null]
];
const kindName = k => (KINDS.find(x => x[0] === k) || KINDS[KINDS.length - 1])[1];
const kindDoc = k => (KINDS.find(x => x[0] === k) || [])[2] || null;
let readerBusy = false, lastRead = null;

function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load')); document.head.appendChild(s); }); }
let pdfReady = null;
function loadPdfJs() {
  if (!pdfReady) pdfReady = (async () => {
    // Loading the worker script first lets pdf.js run it on the page itself, which works inside sandboxed frames.
    await loadScript(PDFJS + 'pdf.worker.min.js');
    await loadScript(PDFJS + 'pdf.min.js');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
    return window.pdfjsLib;
  })().catch(e => { pdfReady = null; throw e; });
  return pdfReady;
}
async function readPdf(file, progress) {
  const lib = await loadPdfJs();
  const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  const max = Math.min(pdf.numPages, 80);
  let text = '';
  for (let i = 1; i <= max; i++) {
    progress(`Reading page ${i} of ${pdf.numPages}…`);
    const page = await pdf.getPage(i);
    const tc = await page.getTextContent();
    text += `\n--- Page ${i} ---\n` + tc.items.map(it => it.str + (it.hasEOL ? '\n' : ' ')).join('');
  }
  const chars = text.replace(/--- Page \d+ ---|\s/g, '').length;
  const scanned = chars / max < 60;
  let images = [];
  if (scanned) {
    const n = Math.min(pdf.numPages, 8);
    for (let i = 1; i <= n; i++) {
      progress(`Page ${i} is a scan. Taking a picture of it…`);
      const page = await pdf.getPage(i), vp = page.getViewport({ scale: 1.4 });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      images.push(await new Promise(r => c.toBlob(r, 'image/jpeg', 0.72)));
    }
  }
  return { pages: pdf.numPages, readPages: max, text, scanned, images };
}
// Hide anything that looks like an account, loan or Social Security number before text leaves the browser.
function maskNumbers(t) {
  return t.replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[number hidden]').replace(/(?<![\d,.$])(?:\d[ -]?){8,}\d(?![\d,])/g, '[number hidden]');
}

function readerHTML(title, lede) {
  return `<section class="card" id="reader"><h2 style="font-size:20px;margin-bottom:4px">${title || 'Drop your documents'}</h2>
  <p class="k" style="margin:0 0 12px">${lede || `Listings, disclosures, inspection reports, Loan Estimates, contracts, pre-approval letters: drop any of them, one or many. ${BRAND} works out what each one is and which house it's about, explains it, and fills in your numbers.`}</p>
  ${aiMeterHTML()}
  <label class="drop" id="rd-drop" for="rd-file"><svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><b>Drop PDFs or photos here</b><small>Or tap to choose files</small><input type="file" id="rd-file" accept="application/pdf,.pdf,image/*" multiple class="vh"></label>
  <details style="margin-top:10px"><summary class="sum">Or paste the text instead</summary><textarea id="rd-text" style="margin-top:8px" placeholder="Paste the document's text here."></textarea><button type="button" class="btn" id="rd-paste" style="margin-top:8px">Read the pasted text</button></details>
  <p class="k" style="margin:12px 0 0;font-size:12.5px">Your file is opened in this browser. Only its text goes to Claude, with long numbers like account and loan numbers hidden first. Photos and scanned pages are sent as pictures, so cover account numbers before you upload them. ${BRAND} keeps the results, not the file.</p>
  <div id="rd-status" class="k" aria-live="polite" style="margin-top:10px"></div><div id="rd-done"></div><div id="rd-out" style="margin-top:6px"></div></section>`;
}

const FIELDS_LOAN = '"lender":"name","loanType":"conventional|fha|va|usda|other","loanAmount":0,"rate":0,"apr":0,"origination":0,"lenderCredit":0,"cashToClose":0,"monthly":0,"fiveTotal":0,"fivePrincipal":0,"lockExpires":"YYYY-MM-DD or empty","closingDate":"YYYY-MM-DD or empty"';
function shapeFor(kind) {
  const base = '"summary":"2-3 plain sentences","items":[{"title":"short","level":"safety|big|minor|info","what":"one sentence on what it means for the buyer","cost":0,"costText":"rough planning range, or empty","ask":"one question to ask the agent, seller, lender or inspector"}],"next":["up to 3 next steps"]';
  if (kind === 'le') return `{${base},"fields":{${FIELDS_LOAN}}}`;
  if (kind === 'cd') return `{${base},"fields":{${FIELDS_LOAN}}}`;
  if (kind === 'contract') return `{${base},"fields":{"price":0,"earnest":0,"sellerCredit":0,"signedDate":"YYYY-MM-DD or empty","closingDate":"YYYY-MM-DD or empty","deadlines":[{"label":"plain name, like Inspection contingency ends","date":"YYYY-MM-DD or empty","days":0,"from":"signing|closing"}]}}`;
  if (kind === 'listing') return `{${base},"fields":{"address":"street address with town","price":0,"tax":0,"hoa":0,"beds":0,"baths":0,"sqft":0,"basementSqft":0,"yearBuilt":0,"daysOnMarket":0,"originalPrice":0,"priceCuts":0,"highlights":["up to 4 selling points the listing states, each under 12 words"]}}`;
  if (kind === 'preapproval') return `{${base},"fields":{"lender":"name","approvedAmount":0,"loanType":"conventional|fha|va|usda|other","rate":0,"expires":"YYYY-MM-DD or empty"}}`;
  if (kind === 'agreement') return `{${base},"checks":{"pay":true,"notopen":true,"cap":true,"negot":true,"term":true,"tail":true,"dual":true,"scope":true}}`;
  return `{${base}}`;
}
const KIND_TIPS = {
  le: 'Read every number from the form exactly as printed. Rate and APR are percentages as numbers (6.875). Money is whole dollars. origination is the Section A total; lenderCredit is the Lender Credits line in Section J as a positive number; fiveTotal and fivePrincipal are the two "In 5 Years" amounts on page 3. Items: anything unusual, like points, a prepayment penalty, a balloon payment, an adjustable rate, or a lock that expires soon.',
  cd: 'Read every number exactly as printed, the same way as a Loan Estimate. Items: anything the buyer should ask about before closing, like a changed rate, loan type or new fees.',
  contract: 'List every deadline the contract sets: earnest money due, inspection, appraisal, financing or mortgage commitment, home sale, insurance, walkthrough, closing. Use a date if one is written; otherwise give the number of days and whether it counts from signing or from closing (negative days for before closing). Items: terms the buyer should understand, such as what happens to earnest money.',
  inspection: 'Items: each meaningful finding, safety first, then big-ticket, then minor. cost is the midpoint of a rough planning range as a number, or 0 if unknown.',
  agreement: 'checks: true only if the agreement clearly does it, false if it clearly doesn\'t, null if unclear. pay = states the agent\'s pay as an amount, rate or formula; notopen = pay is not open-ended (not "whatever the seller offers"); cap = agent can\'t collect more than that from any source; negot = says commissions are negotiable and not set by law; term = length and how to end it; tail = any period after it ends when a fee is still owed; dual = explains dual agency or representing the seller too; scope = lists services.',
  disclosure: 'Items: everything the seller disclosed that a buyer should look into, and any question left blank or answered "unknown".',
  hoa: 'Items: dues, special assessments, reserve fund health, rules that limit use (rentals, pets, fences, parking), and pending lawsuits.',
  listing: 'Use the listing\'s numbers exactly. price is the asking price. tax is the yearly property tax (if only a monthly amount is shown, multiply by 12). hoa is monthly HOA or condo dues (convert yearly or quarterly to monthly). basementSqft is finished below-ground space that the listing counts in its square footage, if it says so; otherwise 0. daysOnMarket is the days on market or days on the site the listing shows. originalPrice is the first listed price if a price history or price cut is shown, otherwise 0; priceCuts is how many price drops it shows. Items: things worth asking about, such as the age of the roof and systems, "as is" wording, price cuts, days on market and anything unusual. Summary: one plain sentence describing the home.',
  appraisal: 'Items: the appraised value compared with the price, condition notes, and any required repairs.',
  floorplan: 'Items: room sizes and layout points a buyer should notice, such as bedroom sizes, a bedroom or full bath on the first floor, storage, and rooms that may be small. Use level info unless something is a real problem.',
  preapproval: 'approvedAmount is the purchase price (or, if only that is given, the loan amount) the letter approves. Items: conditions the letter lists, and when it expires.'
};
async function classify(text, images) {
  const opts = { cache: false, modelTier: 'quick' }; if (images.length) opts.images = images.slice(0, 2);
  const r = await sample.json(`What kind of home-buying document is this, and which property is it about? Reply with JSON only: {"kind":"le|cd|contract|inspection|disclosure|hoa|agreement|appraisal|listing|floorplan|preapproval|other","address":"the property's street address with town, or empty"} (le = Loan Estimate, cd = Closing Disclosure, contract = purchase agreement, agreement = a buyer's agreement with a real estate agent, listing = a home-for-sale listing page, screenshot or flyer, preapproval = a pre-approval or pre-qualification letter). For a Loan Estimate or pre-approval, address is the property address only if one is filled in. Text:\n${text.slice(0, 4000)}`, opts);
  return { kind: KINDS.some(k => k[0] === r.kind) ? r.kind : 'other', address: String(r.address || '').slice(0, 160) };
}
// Match a document to a saved house by house number and street name, ignoring "St" vs "Street" and the like.
const HOUSE_KINDS = ['contract', 'inspection', 'disclosure', 'hoa', 'appraisal', 'listing', 'floorplan', 'other'];
function addrKey(a) {
  const m = String(a || '').toLowerCase().replace(/[.,#]/g, ' ').match(/^\s*(\d+[a-z]?)\s+(?:(?:n|s|e|w|north|south|east|west)\s+)?([a-z0-9]+)/);
  return m ? m[1] + ' ' + m[2] : '';
}
function matchHouse(address, kind) {
  const k = addrKey(address);
  if (k) { const hit = S.houses.filter(h => addrKey(h.address) === k); if (hit.length === 1) return { id: hit[0].id }; if (hit.length > 1) return { ask: true }; if (kind === 'listing') return { id: '' }; }
  if (!HOUSE_KINDS.includes(kind)) return { id: '' };
  if (view === 'houses' && houseId && S.houses.some(h => h.id === houseId)) return { id: houseId };
  if (S.houses.length === 1) return { id: S.houses[0].id };
  return S.houses.length ? { ask: true } : { id: '' };
}
// Every file gets a receipt the moment it arrives: Received → Reviewing → what was found and where it went.
// Files dropped while another is being read wait their turn (nothing is ignored).
const UPLOADS = [], READ_QUEUE = [];
async function readDocument(input) {
  const st = $(input.statusId || 'rd-status');
  const say = s => { if (st) st.textContent = s; };
  if (!sample) { say('The AI reader isn\'t available in this view. Open this page on claude.ai to use it.'); return; }
  const jobs = input.files ? (input.kind ? [{ ...input }] : input.files.map(f => ({ files: [f], name: f.name, statusId: input.statusId, then: input.then }))) : [input];
  jobs.forEach(j => { j.entry = { id: uid('u'), name: j.name || (j.files ? j.files.map(f => f.name).join(', ') : 'Pasted text'), state: 'waiting', msg: '' }; READ_QUEUE.push(j); });
  UPLOADS.unshift(...jobs.map(j => j.entry)); UPLOADS.splice(12);
  drawUploads();
  if (readerBusy) return;
  readerBusy = true;
  try {
    while (READ_QUEUE.length) {
      const job = READ_QUEUE.shift();
      const ok = aiCheck('document'); // the file in progress always finishes; stop before the next one
      if (!ok.ok) { [job].concat(READ_QUEUE.splice(0)).forEach(j => { j.entry.state = 'skipped'; j.entry.msg = ok.msg; }); drawUploads(); aiBlocked(ok, 'rd-out'); break; }
      await readOne(job, '');
    }
  }
  finally { readerBusy = false; }
}
async function readOne(input, tag) {
  const st = $('rd-status'), out = $('rd-out');
  const entry = input.entry || { id: uid('u'), name: input.name || 'Document' };
  const say = s => { const e = input.statusId && $(input.statusId); if (e) e.textContent = tag + s; entry.msg = s; drawUploads(); };
  entry.state = 'reading';
  try {
    let text = '', images = [], name = input.name || 'Pasted text', note = '';
    if (input.files) {
      for (const f of input.files) {
        if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) {
          const r = await readPdf(f, say);
          text += r.text; images = images.concat(r.images);
          if (r.pages > r.readPages) note = `Read the first ${r.readPages} of ${r.pages} pages.`;
          if (r.scanned) note += ' This PDF is scanned, so ' + BRAND + ' looked at pictures of its first pages.';
        } else if (/^image\//.test(f.type)) images.push(f);
      }
      name = input.files.map(f => f.name).join(', ');
    } else text = input.text || '';
    text = maskNumbers(text);
    if (text.length > 90000) { text = text.slice(0, 90000); note += ' It\'s long, so ' + BRAND + ' read the first part.'; }
    if (images.length) {
      const lim = sample.limits ? await sample.limits().catch(() => null) : null;
      if (!lim || !lim.images) { if (!text.trim()) throw { code: 'no_images' }; images = []; }
    }
    if (!text.trim() && !images.length) throw { code: 'empty' };
    say(`Working out what ${input.files ? name : 'this'} is…`);
    const c = input.kind ? { kind: input.kind, address: '' } : await classify(text, images), kind = c.kind;
    say(`Reading your ${kindName(kind).toLowerCase()}…`);
    const prompt = RULES + `\n\nRead this ${kindName(kind)} for a home buyer. Reply with JSON only, no other text, in this shape: ${shapeFor(kind)}. ${KIND_TIPS[kind] || ''} At most 10 items, most important first. Use only what the document says; leave out anything it doesn't state, and use 0 or empty for unknown values. Never include any person's name (buyers, sellers, agents, inspectors, loan officers or anyone else); say the role instead, like "the seller" or "the inspector". Company names are fine. "[number hidden]" marks numbers removed for privacy; ignore them. Buyer context: ${S.profile.firstTime ? 'first-time buyer' : 'has bought before'}, ${S.nums.program} loan.\n\nDocument:\n${text}`;
    const opts = { cache: false }; if (images.length) opts.images = images.slice(0, 8);
    const v = await sample.json(prompt, opts);
    const addr = (v.fields && v.fields.address) || c.address;
    const m = matchHouse(addr, kind);
    lastRead = { kind, name, v, note, address: addr, house: m.id || '', ask: !!m.ask, done: [] };
    aiSpend('document');
    autoApply(lastRead);
    entry.state = 'done'; entry.r = lastRead;
    say(note.trim());
    if ($('rd-out') && $('rd-out').dataset.upl) $('rd-out').innerHTML = '';
    if (['docs', 'lenders', 'houses'].includes(view) && !input.then) rerender();
    if (input.then) input.then(lastRead);
  } catch (e) {
    entry.state = 'failed';
    say(e && e.code === 'empty' ? '' + BRAND + ' couldn\'t find any text in that file. Try a photo of the page, or paste the text.' : e && e.code === 'no_images' ? 'That file is a picture, and pictures can\'t be read in this view. Paste the text instead.' : e && e.code === 'rate_limited' ? '' + BRAND + ' is busy. Try again in a minute.' : e && e.code === 'not_granted' ? 'The AI reader needs your permission. Try again and allow it.' : '' + BRAND + ' couldn\'t read that one. Try again, or paste the text.');
  }
}
// Everything a document can safely fill in is filled in right away. Contract dates wait for one tap,
// because they decide whether the buyer keeps their earnest money.
function autoApply(r) {
  const { kind, v } = r, f = v.fields || {};
  const docId = kindDoc(kind);
  if (docId) { S.docs[docId] = 'have'; S.docs[docId + ':file'] = r.name; S.docs[docId + ':summary'] = String(v.summary || '').slice(0, 600); S.docs[docId + ':date'] = todayISO(); }
  if (kind === 'listing') { const h = applyListing(r); if (h) { r.house = h.id; r.done.push(r.created ? `Added ${h.address} to your houses` : `Updated ${h.address} from the listing`); } }
  else if (r.house) { recordHouseDoc(r.house, kind, r.name, v); r.done.push(`Saved to ${(S.houses.find(h => h.id === r.house) || {}).address || 'the house'}`); }
  if (kind === 'preapproval' && num0(f.approvedAmount)) { S.nums.approved = num0(f.approvedAmount); r.done.push(`Pre-approval set to ${money(S.nums.approved)} for every house`); }
  if (kind === 'le') {
    const prog = ['conventional', 'fha', 'va', 'usda'].includes((f.loanType || '').toLowerCase()) ? f.loanType.toLowerCase() : S.nums.program;
    const name = f.lender || 'Lender ' + (S.lenders.length + 1);
    if (!S.lenders.some(l => l.name === name && l.rate === num0(f.rate) && l.origination === num0(f.origination))) {
      const id = uid('l');
      S.lenders.push({ id, name, program: prog, rate: num0(f.rate), apr: num0(f.apr), origination: num0(f.origination), lenderCredit: num0(f.lenderCredit), cashToClose: num0(f.cashToClose), monthly: num0(f.monthly), five: num0(f.fiveTotal), fivePrincipal: num0(f.fivePrincipal), lock: f.lockExpires || '' });
      if (!S.costBasis) { S.costBasis = id; r.done.push(`Added ${name} to Lenders. Your houses now use its rate and fees`); }
      else r.done.push(`Added ${name} to Lenders`);
    }
  }
  if (kind === 'agreement' && v.checks) { let n = 0; AGREE.forEach(([id]) => { if (v.checks[id] === true && !S.agreeCheck[id]) { S.agreeCheck[id] = 1; n++; } }); if (n) r.done.push(`Ticked ${n} items on your buyer agreement checklist`); }
  if (r.house && ['inspection', 'disclosure', 'appraisal', 'hoa', 'other'].includes(kind)) {
    const h = S.houses.find(x => x.id === r.house), have = new Set((h.repairs || []).map(x => x.title.toLowerCase()));
    const keep = (v.items || []).filter(it => (it.level === 'safety' || it.level === 'big' || (kind === 'inspection' && it.level === 'minor')) && it.title && !have.has(String(it.title).toLowerCase()));
    if (keep.length) {
      h.repairs = (h.repairs || []).concat(keep.map(it => ({ id: uid('r'), title: String(it.title).slice(0, 120), level: ['safety', 'big', 'minor'].includes(it.level) ? it.level : 'minor', cost: Number(it.cost) > 0 ? Math.round(Number(it.cost)) : null, ask: String(it.ask || '').slice(0, 200), decision: '' })));
      r.done.push(`Added ${keep.length} ${keep.length === 1 ? 'item' : 'items'} to the house's repair list`);
    }
  }
  save();
}
function applyListing(r) {
  const f = r.v.fields || {};
  let h = r.house ? S.houses.find(x => x.id === r.house) : null;
  if (!h && !houseAllowed()) { r.house = ''; r.done.push(`Your free account holds one house. Get a pass to add ${f.address || r.address || 'this one'}`); return null; }
  if (!h) { h = { id: uid('h'), address: String(f.address || r.address || 'New house').slice(0, 120), price: 0, tax: 0, ins: null, hoa: 0, credit: 0, transfer: null, notes: '', status: 'considering', ratings: [0, 0], offer: {}, repairs: [], showing: {} }; S.houses.push(h); r.created = true; }
  if (num0(f.price)) h.price = num0(f.price); if (num0(f.tax)) { h.tax = num0(f.tax); h.taxSrc = 'listing'; } if (num0(f.hoa)) { h.hoa = num0(f.hoa); h.hoaSrc = 'listing'; }
  if (num0(f.sqft)) h.sqftListing = num0(f.sqft); if (num0(f.basementSqft)) h.basementSqft = num0(f.basementSqft);
  if (num0(f.daysOnMarket)) h.dom = num0(f.daysOnMarket);
  if (num0(f.originalPrice) > (h.price || 0)) h.mkt = { ...(h.mkt || {}), cut: num0(f.originalPrice) - h.price, originalPrice: num0(f.originalPrice), cuts: num0(f.priceCuts) || 1, totalDays: num0(f.daysOnMarket) || (h.mkt || {}).totalDays };
  if (num0(f.beds)) h.beds = num0(f.beds); if (num0(f.baths)) h.baths = num0(f.baths); if (num0(f.sqft)) h.sqft = num0(f.sqft); if (num0(f.yearBuilt)) h.year = num0(f.yearBuilt);
  recordHouseDoc(h.id, 'listing', r.name, r.v);
  const asks = (r.v.items || []).map(it => it.title).filter(Boolean).slice(0, 5);
  if (asks.length && !h.notes) h.notes = 'From the listing, ask about: ' + asks.join('; ') + '.';
  if (typeof researchHouse === 'function') researchHouse(h, { quiet: true });
  return h;
}
// A few key numbers per kind, so the receipt shows what was pulled without opening the details.
function keyLine(r) {
  const f = (r.v || {}).fields || {}, n = num0;
  const parts = r.kind === 'le' || r.kind === 'cd' ? [f.lender, n(f.rate) && 'rate ' + f.rate + '%', n(f.origination) && 'lender fees ' + money(f.origination), n(f.cashToClose) && 'cash to close ' + money(f.cashToClose)]
    : r.kind === 'preapproval' ? [f.lender, n(f.approvedAmount) && 'approved up to ' + money(f.approvedAmount), f.expires && 'expires ' + nice(f.expires)]
    : r.kind === 'listing' ? [n(f.price) && money(f.price), n(f.beds) && f.beds + ' bed', n(f.baths) && f.baths + ' bath', n(f.sqft) && Number(f.sqft).toLocaleString('en-US') + ' sq ft', n(f.tax) && money(f.tax) + ' tax a year']
    : r.kind === 'contract' ? [n(f.price) && 'price ' + money(f.price), n(f.earnest) && 'earnest money ' + money(f.earnest), f.closingDate && 'closing ' + nice(f.closingDate), (f.deadlines || []).length && f.deadlines.length + ' deadlines']
    : [];
  return parts.filter(Boolean).join(' · ');
}
function uploadCard(u) {
  const pill = { waiting: ['var(--mute)', 'Received'], reading: ['var(--brass)', 'Reviewing…'], done: ['var(--acc)', '✓ Reviewed'], failed: ['var(--stop)', 'Couldn\'t read'], skipped: ['var(--stop)', 'Not read'] }[u.state] || ['var(--mute)', ''];
  let body = '';
  if (u.state === 'waiting') body = `<p class="k" style="margin:4px 0 0">Got it. Waiting for the file ahead of it.</p>`;
  else if (u.state === 'reading') body = `<p class="k" style="margin:4px 0 0">${esc(u.msg || 'Reviewing…')}</p>`;
  else if (u.state !== 'done') body = `<p class="k" style="margin:4px 0 0">${esc(u.msg || '')}</p>`;
  else {
    const r = u.r, v = r.v || {}, h = r.house && S.houses.find(x => x.id === r.house);
    const where = h ? `Added to <b>${esc(h.address || 'your house')}</b>` : r.ask ? 'Which house is this about?' : HOUSE_KINDS.includes(r.kind) ? 'Not tied to a house' : 'Added to your plan';
    const lv = { safety: 'Safety', big: 'Big-ticket', minor: 'Minor' };
    const top = (v.items || []).filter(it => lv[it.level]).slice(0, 3), kl = keyLine(r);
    const done = r.done.filter(x => !/^Saved to /.test(x));
    body = `<p class="k" style="margin:2px 0 6px">${esc(kindName(r.kind))} · ${where}</p>
    ${r.ask ? `<div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:8px">${S.houses.map(x => `<button type="button" class="btn sm" data-rdhouse="${x.id}" data-upl="${u.id}">${esc(x.address || 'Untitled house')}</button>`).join('')}</div>` : ''}
    ${v.summary ? `<p style="margin:0 0 6px">${esc(v.summary)}</p>` : ''}
    ${kl ? `<p style="margin:0 0 6px;font-weight:600">${esc(kl)}</p>` : ''}
    ${top.length ? `<ul style="margin:0 0 6px;padding-left:20px">${top.map(it => `<li><b>${lv[it.level]}:</b> ${esc(it.title || '')}${it.costText ? ` <span class="k">(${esc(it.costText)})</span>` : ''}</li>`).join('')}</ul>` : ''}
    ${done.length ? `<p class="k" style="margin:0 0 6px">✓ ${done.map(esc).join('. ')}.</p>` : ''}
    ${r.note ? `<p class="k" style="margin:0 0 6px">${esc(r.note.trim())}</p>` : ''}
    <div class="row" style="flex-wrap:wrap;gap:6px"><button type="button" class="btn sm" data-uplsee="${u.id}">${r.kind === 'contract' ? 'Check the dates' : r.kind === 'cd' ? 'Compare with my Loan Estimate' : 'See everything it found'}</button><button type="button" class="btn sm pri" data-uplask="${u.id}">Ask about this</button>${h && view !== 'houses' ? `<button type="button" class="btn sm" data-house="${h.id}">Open the house</button>` : ''}</div>`;
  }
  return `<div class="card mini upl" style="margin-top:8px" data-state="${u.state}"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:nowrap"><b style="word-break:break-word">📄 ${esc(u.name)}</b><span style="flex:none;font-size:13px;font-weight:600;color:${pill[0]}">${pill[1]}</span></div>${body}</div>`;
}
function drawUploads() {
  const box = $('rd-done'); if (!box) return;
  const list = UPLOADS.slice(0, 8); if (!list.length) { box.innerHTML = ''; return; }
  const left = UPLOADS.filter(u => u.state === 'waiting' || u.state === 'reading').length;
  box.innerHTML = `<div aria-live="polite" style="margin-top:12px"><p style="margin:0;font-weight:600">${left ? `Reviewing your ${left === 1 ? 'document' : left + ' documents'}…` : 'Your documents'}</p>${list.map(uploadCard).join('')}</div>`;
}
function logDone() { drawUploads(); }
function uploadSee(id) {
  const u = UPLOADS.find(x => x.id === id); if (!u || !u.r) return;
  lastRead = u.r; showRead(); const out = $('rd-out'); if (out) { out.dataset.upl = id; out.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
}
// "Ask about this": the document's results go to Ask, with a short recap in the chat.
function docChatIntro(r) {
  const v = r.v || {}, items = (v.items || []).slice(0, 10);
  S.askDoc = { kind: kindName(r.kind), name: r.name, summary: String(v.summary || '').slice(0, 600), items: items.map(it => ({ title: it.title, level: it.level, what: it.what, cost: it.costText || undefined, ask: it.ask })), fields: v.fields || undefined, filled: r.done };
  const lines = [kindName(r.kind) + ' · ' + r.name, '', v.summary || ''];
  const kl = keyLine(r); if (kl) lines.push('', kl);
  const top = items.filter(it => it.level !== 'info').slice(0, 4);
  if (top.length) { lines.push('', 'What stands out:'); top.forEach(it => lines.push('• ' + it.title + (it.what ? ': ' + it.what : ''))); }
  if (r.done && r.done.length) lines.push('', r.done.join('. ') + '.');
  return lines.join('\n').trim();
}
function uploadAsk(id) {
  const u = UPLOADS.find(x => x.id === id); if (!u || !u.r) return;
  const intro = docChatIntro(u.r);
  if (!S.chat.some(m => m.role === 'assistant' && m.content === intro)) { S.chat.push({ role: 'user', content: '📎 ' + u.r.name }); S.chat.push({ role: 'assistant', content: intro + '\n\nAsk me anything about it.' }); }
  save(); go('ask'); setTimeout(() => { const q = $('ask-q'); if (q) q.focus(); }, 60);
}
const num0 = x => { const n = Number(String(x == null ? '' : x).replace(/[$,%\s]/g, '')); return isFinite(n) && n !== 0 ? n : null; };
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function showRead() {
  const out = $('rd-out'); if (!out || !lastRead) return;
  const { kind, v, name } = lastRead;
  out.innerHTML = '';
  out.appendChild(el('div', 'k', `${kindName(kind)} · ${name}`));
  out.appendChild(el('p', null, v.summary || '')).style.margin = '6px 0 10px';
  const f = v.fields || {};
  if (kind === 'le' || kind === 'cd') {
    const rows = [['Lender', f.lender], ['Loan type', f.loanType], ['Loan amount', num0(f.loanAmount) && money(f.loanAmount)], ['Rate', num0(f.rate) && f.rate + '%'], ['APR', num0(f.apr) && f.apr + '%'], ['Origination charges', num0(f.origination) && money(f.origination)], ['Lender credits', num0(f.lenderCredit) && money(f.lenderCredit)], ['Cash to close', num0(f.cashToClose) && money(f.cashToClose)], ['Monthly payment', num0(f.monthly) && money(f.monthly)], ['"In 5 years" total', num0(f.fiveTotal) && money(f.fiveTotal)], ['"In 5 years" principal', num0(f.fivePrincipal) && money(f.fivePrincipal)], ['Rate lock ends', f.lockExpires && nice(f.lockExpires)]].filter(r => r[1]);
    const box = el('div', 'card mini'); rows.forEach(([a, b]) => { const r = el('div', 'kv'); r.appendChild(el('span', null, a)); r.appendChild(el('b', null, String(b))); box.appendChild(r); }); out.appendChild(box);
    out.appendChild(el('p', 'k', 'Read by AI. Check each number against your document before you rely on it.')).style.margin = '6px 0 0';
  }
  if (lastRead.ask) {
    const box = el('div', 'fd warn'), sp = el('span'); sp.appendChild(el('b', null, 'Which house is this about?'));
    sp.appendChild(document.createTextNode(lastRead.address ? `It names ${lastRead.address}, which matches more than one saved house.` : 'It doesn\'t name an address.'));
    box.appendChild(sp); out.appendChild(box);
    const row = el('div', 'row'); row.style.cssText = 'margin:8px 0 4px;flex-wrap:wrap;gap:6px';
    S.houses.forEach(h => { const b = el('button', 'btn sm', h.address || 'Untitled house'); b.type = 'button'; b.dataset.rdhouse = h.id; row.appendChild(b); });
    out.appendChild(row);
  }
  if (kind === 'cd') {
    if (S.lenders.length) {
      const row = el('div', 'row'); row.style.marginTop = '10px';
      row.innerHTML = `<label class="f" style="flex:1">Compare with<select id="rd-le">${S.lenders.map(l => `<option value="${l.id}">${esc(l.name || 'Lender')}</option>`).join('')}</select></label>`;
      out.appendChild(row); const cmp = el('div'); cmp.id = 'rd-cmp'; out.appendChild(cmp); drawCdCompare();
    } else out.appendChild(el('p', 'fd info', 'Add your Loan Estimate in Lenders, or upload it here, to compare it with this Closing Disclosure.'));
  }
  if (kind === 'contract') {
    const dl = (f.deadlines || []).filter(d => d && d.label);
    const box = el('div', 'card mini');
    [['Price', num0(f.price) && money(f.price)], ['Earnest money', num0(f.earnest) && money(f.earnest)], ['Seller credit', num0(f.sellerCredit) && money(f.sellerCredit)], ['Signed', f.signedDate && nice(f.signedDate)], ['Closing', f.closingDate && nice(f.closingDate)]].filter(r => r[1]).forEach(([a, b]) => { const r = el('div', 'kv'); r.appendChild(el('span', null, a)); r.appendChild(el('b', null, b)); box.appendChild(r); });
    dl.forEach(d => { const r = el('div', 'kv'); r.appendChild(el('span', null, d.label)); r.appendChild(el('b', null, d.date ? nice(d.date) : d.days ? `${Math.abs(d.days)} days ${d.days < 0 ? 'before closing' : 'after ' + (d.from === 'closing' ? 'closing' : 'signing')}` : 'see contract')); box.appendChild(r); });
    out.appendChild(box);
    out.appendChild(el('div', 'fd warn', 'Deadlines in your contract decide whether you keep your earnest money. Check every date here against the contract and with your agent.'));
    const b = el('button', 'btn pri', 'Use these dates in Deadlines'); b.type = 'button'; b.dataset.rdadd = 'contract'; b.style.marginTop = '10px'; out.appendChild(b);
  }
  if (kind === 'listing') {
    const box = el('div', 'card mini');
    [['Address', f.address], ['Price', num0(f.price) && money(f.price)], ['Property tax per year', num0(f.tax) && money(f.tax)], ['HOA per month', num0(f.hoa) && money(f.hoa)], ['Bedrooms', num0(f.beds)], ['Bathrooms', num0(f.baths)], ['Square feet', num0(f.sqft) && Number(f.sqft).toLocaleString('en-US')], ['Year built', num0(f.yearBuilt)]].filter(r => r[1]).forEach(([a, b]) => { const r = el('div', 'kv'); r.appendChild(el('span', null, a)); r.appendChild(el('b', null, String(b))); box.appendChild(r); });
    out.appendChild(box);
    if (!num0(f.tax)) out.appendChild(el('p', 'k', ON_SITE ? 'No property tax on the listing. ' + BRAND + ' is looking up the county records.' : 'No property tax on the listing. On the live site ' + BRAND + ' looks it up from county records.')).style.margin = '8px 0 0';
  }
  if (kind === 'preapproval') {
    const box = el('div', 'card mini');
    [['Lender', f.lender], ['Approved up to', num0(f.approvedAmount) && money(f.approvedAmount)], ['Loan type', f.loanType], ['Rate', num0(f.rate) && f.rate + '%'], ['Expires', f.expires && nice(f.expires)]].filter(r => r[1]).forEach(([a, b]) => { const r = el('div', 'kv'); r.appendChild(el('span', null, a)); r.appendChild(el('b', null, String(b))); box.appendChild(r); });
    out.appendChild(box);
  }
  if (lastRead.house) { const h = S.houses.find(x => x.id === lastRead.house); if (h) { const b = el('button', 'btn', 'Open ' + (h.address || 'this house')); b.type = 'button'; b.dataset.house = h.id; b.style.marginTop = '10px'; b.style.marginLeft = '8px'; out.appendChild(b); } }
  if (kind === 'agreement' && v.checks) {
    const box = el('div', 'card mini');
    AGREE.forEach(([id, l]) => { const c = v.checks[id]; const r = el('div', 'kv'); r.appendChild(el('span', null, l)); r.appendChild(el('b', c === true ? 'best' : c === false ? 'late' : '', c === true ? 'Found' : c === false ? 'Missing' : 'Unclear')); box.appendChild(r); });
    out.appendChild(box);
  }
  const lv = { safety: ['stop', 'Safety'], big: ['warn', 'Big-ticket'], minor: ['info', 'Minor'], info: ['info', 'Good to know'] };
  const items = (v.items || []).slice(0, 10);
  if (items.length) out.appendChild(el('p', null, 'What to know')).style.cssText = 'margin:14px 0 4px;font-weight:600';
  items.forEach(it => {
    const [cls, lab] = lv[it.level] || lv.info;
    const d = el('div', 'fd ' + cls), sp = el('span'); sp.appendChild(el('b', null, lab + ': ' + (it.title || '')));
    sp.appendChild(document.createTextNode((it.what || '') + (it.costText ? ' Rough cost: ' + it.costText + '.' : '') + (it.ask ? ' Ask: ' + it.ask : ''))); d.appendChild(sp); out.appendChild(d);
  });
  if ((v.next || []).length) { out.appendChild(el('p', null, 'Next steps')).style.cssText = 'margin:14px 0 4px;font-weight:600'; const ul = el('ul'); ul.style.margin = '0'; v.next.slice(0, 3).forEach(x => ul.appendChild(el('li', null, x))); out.appendChild(ul); }
  out.appendChild(el('p', 'k', 'AI summary. It can miss things; read the full document and ask a professional about anything serious.')).style.margin = '10px 0 0';
}
function drawCdCompare() {
  const box = $('rd-cmp'); if (!box || !lastRead) return;
  const l = S.lenders.find(x => x.id === ($('rd-le') || {}).value) || S.lenders[0], f = lastRead.v.fields || {};
  const rows = [['Rate', l.rate, num0(f.rate), '%'], ['Loan type', l.program, (f.loanType || '').toLowerCase(), 't'], ['Monthly payment', l.monthly, num0(f.monthly), '$'], ['Origination charges', l.origination, num0(f.origination), '$'], ['Cash to close', l.cashToClose, num0(f.cashToClose), '$']];
  const show = (x, u) => x == null || x === '' ? '—' : u === '%' ? x + '%' : u === 't' ? x : money(x);
  const flags = [];
  if (num0(f.rate) && l.rate && Math.abs(num0(f.rate) - l.rate) > 0.001) flags.push(['warn', 'Your rate changed', 'Ask your lender why. If you locked, it can change only in limited cases.']);
  if (f.loanType && l.program && f.loanType.toLowerCase() !== l.program) flags.push(['stop', 'Your loan type changed', 'Call your lender now and ask why.']);
  if (num0(f.origination) && l.origination && num0(f.origination) > l.origination + 1) flags.push(['stop', `Lender fees went up ${money(num0(f.origination) - l.origination)}`, 'Fees paid to the lender generally can\'t go up unless something changed, like your loan type, down payment or appraisal. Ask why. If there was no valid change, you\'re owed a refund of the increase.']);
  if (num0(f.cashToClose) && l.cashToClose && num0(f.cashToClose) - l.cashToClose > 500) flags.push(['warn', `Cash to close is ${money(num0(f.cashToClose) - l.cashToClose)} higher`, 'Ask your lender to walk you through what changed.']);
  box.innerHTML = `<div class="card mini" style="margin-top:10px"><div class="kv"><span class="k">What changed</span><b class="k">Loan Estimate → Closing Disclosure</b></div>${rows.map(([lab, a, b, u]) => `<div class="kv"><span>${lab}</span><b>${esc(show(a, u))} → ${esc(show(b, u))}</b></div>`).join('')}</div>
  ${flags.map(([c, t, d]) => `<div class="fd ${c}"><span><b>${esc(t)}</b>${esc(d)}</span></div>`).join('') || '<div class="fd info"><span><b>No big changes in the main numbers</b>Still compare every line with your Loan Estimate.</span></div>'}
  <details style="margin-top:8px"><summary class="sum">What's allowed to change</summary><ul style="margin:6px 0 0;padding-left:20px;font-size:15px"><li><b>Can't go up:</b> fees paid to the lender or its affiliates, required services you couldn't shop for, and transfer taxes.</li><li><b>Can go up 10% in total:</b> recording fees and required services from the lender's list of providers.</li><li><b>Can change by any amount:</b> prepaid interest, insurance, escrow deposits, and services you picked yourself.</li><li>Changes in your situation, like a new loan type, down payment or appraisal, can reset these limits.</li></ul><p class="k" style="margin:6px 0 0">${ext('https://www.consumerfinance.gov/ask-cfpb/can-my-final-mortgage-costs-increase-from-what-was-on-my-loan-estimate-en-172/', 'CFPB: can my final costs increase?')}</p></details>`;
}
function applyRead(what) {
  if (!lastRead) return;
  const v = lastRead.v, f = v.fields || {};
  if (what === 'contract') {
    const c = S.contract;
    if (f.signedDate) c.signed = f.signedDate;
    if (f.closingDate) c.closing = f.closingDate;
    const items = (f.deadlines || []).filter(d => d && d.label).map(d => d.date ? { id: uid('d'), label: String(d.label).slice(0, 80), custom: true, kind: 'custom', date: d.date, done: false }
      : { id: uid('d'), label: String(d.label).slice(0, 80), custom: true, kind: d.from === 'closing' || d.days < 0 ? 'close' : 'signed', days: Number(d.days) || 0, date: '', done: false });
    const hasClose = items.some(i => /closing/i.test(i.label) && !/disclosure/i.test(i.label));
    c.items = items.concat([{ id: 'cd', label: 'Closing Disclosure received (latest)', kind: 'trid', date: '', done: false }], hasClose ? [] : [{ id: 'closing', label: 'Closing', kind: 'close', days: 0, date: '', done: false }]);
    if (!c.houseId && S.houses.length === 1) c.houseId = S.houses[0].id;
    const h = S.houses.find(x => x.id === c.houseId);
    if (h) { h.status = 'contract'; h.offer = h.offer || {}; if (num0(f.price)) h.offer.price = num0(f.price); if (num0(f.earnest)) h.offer.earnest = num0(f.earnest); if (num0(f.sellerCredit)) h.offer.credit = num0(f.sellerCredit); }
    S.done['c-dates'] = 1; save(); go('deadlines'); return;
  }
}
// The buyer picks the house only when the document doesn't say, or matches more than one.
function assignRead(hid) {
  if (!lastRead) return;
  lastRead.house = hid; lastRead.ask = false; lastRead.done = [];
  autoApply(lastRead); drawUploads(); if ($('rd-out') && $('rd-out').innerHTML) showRead();
}
async function ensureSample() { if (!sampleChecked) { sampleChecked = true; try { sample = window.claude && window.claude.use ? await window.claude.use('sample') : null; } catch (e) { sample = null; } } return sample; }
