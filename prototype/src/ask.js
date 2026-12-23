// ---------------- Ask Keystimate (AI) ----------------
let sample = null, sampleChecked = false, busy = null;
function askView() {
  return `${H1('Ask ' + BRAND + '', 'Ask anything about buying a home, or upload a document to have it explained. ' + BRAND + ' explains and points you to the right person; it doesn\'t give legal or lending advice.')}
  <div id="ai-off" class="card hidden"><b>The AI helper isn't available in this view.</b><p style="margin:6px 0 0;color:var(--mute)">Open this page on claude.ai to use it. Everything else in ${BRAND} works without it.</p></div>
  <div id="ai-on" style="max-width:760px">
  <section class="card"><h2 style="font-size:20px;margin-bottom:10px">Ask a question</h2>
   ${aiMeterHTML()}<div id="chat" class="stack" style="gap:10px;margin-bottom:12px"></div>
   <div class="row" id="starters" style="margin-bottom:10px">${['What does a buyer agreement need to say?', 'Is 5% down a bad idea?', 'What happens at closing?', 'Which of my houses costs least in year one?'].map(q => `<button type="button" class="btn sm" data-ask="${esc(q)}">${esc(q)}</button>`).join('')}</div>
   <form id="ask-f" class="row" style="flex-wrap:nowrap"><label style="flex:1" class="in"><input type="text" id="ask-q" placeholder="Type your question" aria-label="Your question" autocomplete="off"></label><button class="btn pri" type="submit">Ask</button></form>
   <p class="k" style="margin:8px 0 0;font-size:12px">${BRAND} sees the numbers you've typed into it, so it can answer about your situation. Don't share account numbers, Social Security numbers or passwords. Answers can be wrong; check with your lender or agent.</p>
  </section>
  <p class="k" style="margin:14px 0 0">Have a document to explain? <button type="button" class="term" data-go="docs">Upload it in Documents</button>.</p></div>`;
}
function context() {
  const N = S.nums, st = STAGES[stageIdx(S.stage)];
  return JSON.stringify({ stage: st.name, state: S.profile.state || undefined, firstHome: S.profile.firstTime, sellingAHome: S.profile.selling, coBuyer: S.profile.cobuyer, loanType: N.program,
    yearlyIncome: N.income, monthlyDebts: N.debts, cashAvailable: N.cash, interestRateAssumed: N.rate,
    houses: S.houses.slice(0, 6).map(h => { const c = houseCost(h); return { name: h.address, status: statusName(h.status), price: h.price, offerPrice: (h.offer || {}).price, monthlyAllIn: Math.round(c.monthly.total), cashToClose: Math.round(c.cashToClose), firstYear: Math.round(c.monthly.total * 12 + priceUsed(h) * 0.01), flags: c.findings.filter(f => f.level !== 'info').map(f => f.title), repairs: (h.repairs || []).map(r => r.title) }; }),
    loanEstimates: S.lenders.map(l => ({ lender: l.name, rate: l.rate, apr: l.apr, originationCharges: l.origination, cashToClose: l.cashToClose, fiveYearCost: fiveCost(l) })),
    upcomingDeadlines: upcoming(4).map(d => ({ what: d.label, date: d.when })) });
}
const RULES = 'You are ' + BRAND + ', a plain-language guide for home buyers in the United States. You are not a lender, real estate agent, lawyer or financial advisor, and you say so if asked for advice. Keep answers under 150 words unless asked for more, in short paragraphs or up to 5 bullets, at an 8th-grade reading level. Any number you give is an estimate and you say so. End with who can confirm it (lender, agent, inspector, title company, insurance agent or a HUD-approved housing counselor). Never tell the buyer what to offer or whether to buy; lay out options and trade-offs. Follow real lending rules: seller credits are capped (conventional 3%/6%/9% by down payment, FHA and USDA 6%, VA 4%) and can\'t pay the down payment. Never ask for or repeat account numbers, Social Security numbers or passwords. If money transfers come up, warn to confirm wiring instructions by phone using a number found independently. Never describe neighborhoods by who lives there (race, religion, national origin, family status, disability or sex).';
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
  S.chat.filter(m => m.content).slice(-12).forEach(m => { const d = document.createElement('div'); d.className = 'msg ' + (m.role === 'user' ? 'u' : 'a'); d.textContent = m.content; box.appendChild(d); });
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
