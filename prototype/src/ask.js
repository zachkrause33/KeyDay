// ---------------- Ask Keystimate (AI) ----------------
let sample = null, sampleChecked = false, busy = null;
function askView() {
  return `${H1('Ask ' + BRAND + '', 'Ask anything about buying a home, or upload a document to have it explained. ' + BRAND + ' explains and points you to the right person; it doesn\'t give legal or lending advice.')}
  <div id="ai-off" class="card hidden"><b>The AI helper isn't available in this view.</b><p style="margin:6px 0 0;color:var(--mute)">Open this page on claude.ai to use it. Everything else in ${BRAND} works without it.</p></div>
  <div id="ai-on" style="max-width:760px">
  <section class="card"><h2 style="font-size:20px;margin-bottom:10px">Ask a question</h2>
   ${aiMeterHTML()}<div id="chat" class="stack" style="gap:10px;margin-bottom:12px"></div>
   <div class="row" id="starters" style="margin-bottom:10px">${['What does a buyer agreement need to say?', 'Is 5% down a bad idea?', 'What happens at closing?', 'Which of my houses costs least in year one?'].map(q => `<button type="button" class="btn sm" data-ask="${esc(q)}">${esc(q)}</button>`).join('')}</div>
   <form id="ask-f" class="row" style="flex-wrap:nowrap"><label class="btn" id="ask-drop" for="ask-file" title="Add a document" style="padding:0 12px;cursor:pointer"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5l-8.6 8.6a5 5 0 01-7.1-7.1l8.6-8.6a3.4 3.4 0 014.8 4.8l-8.6 8.6a1.7 1.7 0 01-2.4-2.4l7.9-7.9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="vh">Add a document</span><input type="file" id="ask-file" accept="application/pdf,.pdf,image/*" class="vh"></label><label style="flex:1" class="in"><input type="text" id="ask-q" placeholder="Type your question" aria-label="Your question" autocomplete="off"></label><button class="btn pri" type="submit">Ask</button></form>
   <div id="ask-status" class="k" aria-live="polite" style="margin-top:8px;font-size:13px"></div>
   <p class="k" style="margin:8px 0 0;font-size:13px">Tap the paperclip to add a PDF or photo, like a listing, Loan Estimate or inspection report. ${BRAND} explains it, files it in Documents, and answers your questions about it. It uses one document read.</p>
   <p class="k" style="margin:6px 0 0;font-size:12px">${BRAND} sees the numbers you've typed into it, so it can answer about your situation. Don't share account numbers, Social Security numbers or passwords. Answers can be wrong; check with your lender or agent.</p>
  </section>
  <p class="k" style="margin:14px 0 0">Every document you've added is in <button type="button" class="term" data-go="docs">Documents</button>.</p></div>`;
}
function context() {
  const N = S.nums, st = STAGES[stageIdx(S.stage)];
  return JSON.stringify({ stage: st.name, state: S.profile.state || undefined, firstHome: S.profile.firstTime, sellingAHome: S.profile.selling, coBuyer: S.profile.cobuyer, loanType: N.program,
    yearlyIncome: N.income, monthlyDebts: N.debts, cashAvailable: N.cash, interestRateAssumed: N.rate,
    houses: S.houses.slice(0, 6).map(h => { const c = houseCost(h); return { name: h.address, status: statusName(h.status), price: h.price, offerPrice: (h.offer || {}).price, monthlyAllIn: Math.round(c.monthly.total), cashToClose: Math.round(c.cashToClose), firstYear: Math.round(c.monthly.total * 12 + priceUsed(h) * 0.01), flags: c.findings.filter(f => f.level !== 'info').map(f => f.title), repairs: (h.repairs || []).map(r => r.title) }; }),
    loanEstimates: S.lenders.map(l => ({ lender: l.name, rate: l.rate, apr: l.apr, originationCharges: l.origination, cashToClose: l.cashToClose, fiveYearCost: fiveCost(l) })),
    upcomingDeadlines: upcoming(4).map(d => ({ what: d.label, date: d.when })),
    documentJustAdded: S.askDoc || undefined });
}
const RULES = 'You are ' + BRAND + ', a plain-language guide for home buyers in the United States. You are not a lender, real estate agent, lawyer or financial advisor, and you say so if asked for advice. Keep answers under 150 words unless asked for more, in short paragraphs or up to 5 bullets, at an 8th-grade reading level. Any number you give is an estimate and you say so. End with who can confirm it (lender, agent, inspector, title company, insurance agent or a HUD-approved housing counselor). Never tell the buyer what to offer or whether to buy; lay out options and trade-offs. Follow real lending rules: seller credits are capped (conventional 3%/6%/9% by down payment, FHA and USDA 6%, VA 4%) and can\'t pay the down payment. Never ask for or repeat account numbers, Social Security numbers or passwords. If money transfers come up, warn to confirm wiring instructions by phone using a number found independently. Never describe neighborhoods by who lives there (race, religion, national origin, family status, disability or sex).';
// A document added with the paperclip: read by the normal document reader (so it's filed and fills in numbers),
// then explained in the chat. Only the results are kept, never the file.
function askDocument(files) {
  if (!files || !files.length || busy) return;
  const f = files[0], typed = ($('ask-q') || {}).value ? $('ask-q').value.trim() : '';
  const st = $('ask-status'); if (st) st.textContent = 'Reading ' + f.name + '…';
  readDocument({ files: [f], statusId: 'ask-status', then: r => {
    const v = r.v || {}, items = (v.items || []).slice(0, 10);
    S.askDoc = { kind: kindName(r.kind), name: r.name, summary: String(v.summary || '').slice(0, 600), items: items.map(it => ({ title: it.title, level: it.level, what: it.what, cost: it.costText || undefined, ask: it.ask })), filled: r.done };
    const lines = [kindName(r.kind) + ' · ' + r.name, '', v.summary || ''];
    const top = items.filter(it => it.level !== 'info').slice(0, 4);
    if (top.length) { lines.push('', 'What stands out:'); top.forEach(it => lines.push('• ' + it.title + (it.what ? ': ' + it.what : ''))); }
    if (r.done && r.done.length) lines.push('', r.done.join('. ') + '.');
    lines.push('', typed ? '' : 'Ask me anything about it.');
    S.chat.push({ role: 'user', content: '📎 ' + r.name });
    S.chat.push({ role: 'assistant', content: lines.join('\n').trim() });
    save(); drawChat(); if (st) st.textContent = '';
    if (typed) { $('ask-q').value = ''; ask(typed); }
  } });
}
async function initAsk() {
  drawChat();
  await ensureSample();
  if (view !== 'ask') return;
  if (!sample) { $('ai-off').classList.remove('hidden'); $('ai-on').classList.add('hidden'); }
}
// Earlier, a bug saved blank answers and still counted the question. Remove them and give the question back once.
function repairBlankAnswers() {
  const blanks = S.chat.filter(m => m.role === 'assistant' && !m.content).length;
  if (!blanks) return;
  S.chat = S.chat.filter(m => !(m.role === 'assistant' && !m.content));
  const u = aiUse(); if (!hasPass() && u.free && u.free.question) { u.free.question = Math.max(0, u.free.question - blanks); saveAcct(); }
  else if (hasPass() && u.credits) { u.credits = Math.max(0, u.credits - blanks * (AI_COST.question || 1)); saveAcct(); }
  save();
}
function drawChat() {
  repairBlankAnswers();
  const box = $('chat'); if (!box) return;
  box.innerHTML = '';
  S.chat.filter(m => m.content).slice(-12).forEach(m => { const d = document.createElement('div'); d.className = 'msg ' + (m.role === 'user' ? 'u' : 'a'); d.textContent = m.content; d.style.whiteSpace = 'pre-line'; box.appendChild(d); });
  if ($('starters')) $('starters').classList.toggle('hidden', S.chat.length > 0);
}
async function ask(q) {
  if (!sample || busy) return;
  const ok = aiCheck('question'); if (!ok.ok) { aiBlocked(ok); return; }
  S.chat.push({ role: 'user', content: q }); save(); drawChat();
  const box = $('chat'), d = document.createElement('div'); d.className = 'msg a'; d.textContent = 'Thinking…'; box.appendChild(d);
  const history = S.chat.slice(-8, -1).map(m => (m.role === 'user' ? 'Buyer: ' : '' + BRAND + ': ') + m.content).join('\n');
  const prompt = RULES + '\n\nThe buyer\'s situation, from what they typed into ' + BRAND + ' (may be incomplete):\n' + context() + (history ? '\n\nConversation so far:\n' + history : '') + '\n\nBuyer\'s question: ' + q;
  busy = new AbortController();
  try {
    const r = await sample(prompt, { signal: busy.signal, cache: false, onText: ({ text }) => { if (text) d.textContent = text; } });
    // The Claude artifact returns { text }; the site's own helper returns the text itself. Accept both.
    const text = String((r && typeof r === 'object' ? r.text : r) || '').trim();
    if (!text) { const e = new Error('empty'); e.code = 'empty'; throw e; }
    d.textContent = text; S.chat.push({ role: 'assistant', content: text }); save(); aiSpend('question');
  } catch (e) {
    d.textContent = e && e.code === 'rate_limited' ? '' + BRAND + ' is busy. Try again in a minute.' : e && e.code === 'not_granted' ? 'The AI helper needs your permission to run. Try again and allow it.' : 'Something went wrong. Try again.';
  } finally { busy = null; }
}
