// ---------------- Navigation ----------------
const ICONS = {
  home: '<path d="M3.5 11L12 4l8.5 7M6 9.5V20h12V9.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  learn: '<path d="M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 5.5V19" stroke="currentColor" stroke-width="1.8"/>',
  roadmap: '<path d="M4 18c3 0 3-6 6-6s3 6 6 6 3-12 4-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="4" cy="18" r="1.8" fill="currentColor"/><circle cx="20" cy="6" r="1.8" fill="currentColor"/>',
  topics: '<path d="M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 5.5V19" stroke="currentColor" stroke-width="1.8"/>',
  words: '<path d="M5 19V6.5A2.5 2.5 0 017.5 4H19v13H7.5A2.5 2.5 0 005 19.5 2.5 2.5 0 007.5 22H19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  houses: '<path d="M3 11l6-5 6 5v9H3zM15 9l3-2.5 3 2.5v11h-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  org: '<rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 9h8M8 13h8M8 17h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  money: '<rect x="4" y="3" width="16" height="18" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 8h8M8 12h2M12 12h2M8 16h2M12 16h2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  lenders: '<path d="M3 9l9-5 9 5M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  deadlines: '<rect x="4" y="5" width="16" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 10h16M9 3v4M15 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  team: '<circle cx="9" cy="9" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5M16 6.5a3 3 0 010 5.5M18 14.8c1.3.7 2.1 2 2.5 4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  docs: '<path d="M7 3h7l5 5v13H7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M14 3v5h5M10 13h6M10 17h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  selling: '<path d="M4 20V9l6-5 6 5v11M16 13h5M18.5 10.5L21 13l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  firstyear: '<circle cx="8" cy="15" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  ask: '<path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 9.5h8M8 12.5h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
};
const GROUP = { home: 'home', settings: 'home', roadmap: 'learn', topics: 'learn', words: 'learn', houses: 'houses', compare: 'houses', find: 'houses', file: 'org', money: 'org', lenders: 'org', deadlines: 'org', team: 'org', docs: 'org', selling: 'org', firstyear: 'org', calc: 'org', ask: 'ask' };
const NAV = [['home', 'Home', 'Home', 'home'], ['learn', 'Guide', 'Guide', 'learn'], ['houses', 'Houses', 'Houses', 'houses'], ['file', 'My file', 'My file', 'org'], ['ask', 'Ask ' + BRAND + '', 'Ask', 'ask']];
let view = 'home';
const navBtn = (id, label, cur, icon) => `<button type="button" class="nav" data-go="${id}"${cur ? ' aria-current="page"' : ''}><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">${ICONS[icon || id]}</svg>${label}</button>`;
function drawNav() {
  if (mode === 'site') { $('nav-side').innerHTML = ''; $('nav-tab').innerHTML = ''; return; }
  $('nav-side').innerHTML = (S.demo ? '<div class="projbtn demo-p"><small>Sample portal</small><b>Jordan and Sam</b></div>' : `<button type="button" class="projbtn" data-proj="1" aria-label="Project: ${esc(projName())}. Switch or add a project"><small>Project</small><b>${esc(projName())}</b><span aria-hidden="true">▾</span></button>`) + NAV.map(([id, l, , g]) => navBtn(id, l, GROUP[view] === g, id === 'file' ? 'org' : id)).join('');
  $('nav-tab').innerHTML = NAV.map(([id, , s, g]) => navBtn(id, s, GROUP[view] === g, id === 'file' ? 'org' : id)).join('');
}
function go(v, opts) {
  opts = opts || {};
  if (!S.demo && !canPortal()) { siteGo('signin'); return; }
  mode = 'portal';
  if (v === 'learn') v = S.lastLearn || 'roadmap';
  if (v === 'org') v = 'file';
  if (!GROUP[v]) v = 'home';
  if (GROUP[v] === 'learn') S.lastLearn = v;
  if (v === 'topics' && !opts.keepTopic) topicOpen = null;
  if (v === 'houses') { houseId = opts.house || null; if (opts.tab) houseTab = opts.tab; else if (opts.house) houseTab = 'summary'; }
  view = v; save();
  try { history.replaceState(null, '', '#' + v); } catch (e) {}
  render(); window.scrollTo(0, 0);
  if (opts.focus) $('main').focus({ preventScroll: true });
}
function render() {
  document.body.classList.toggle('site', mode === 'site');
  drawNav(); drawSiteHead(); lastFind = [];
  if (mode === 'site') { $('view').innerHTML = siteView(); afterSite(); return; }
  if (!S.onboarded) { $('view').innerHTML = onboarding(); return; }
  const r = { home, settings: settingsView, file: fileView, roadmap, topics: topicsView, words, houses: housesView, compare: compareView, find: findView, money: moneyView, lenders: lendersView, deadlines: deadlinesView, team: teamView, docs: docsView, selling: sellingView, firstyear: firstYearView, calc: calcView, ask: askView }[view] || home;
  $('view').innerHTML = (S.demo ? `<div class="demo"><span>You're exploring a sample buyer's portal. Nothing you change is saved.</span><label class="demostage">See step <select data-demostage="1" aria-label="See the sample at a different step">${STAGES.map((x, i) => `<option value="${x.id}"${x.id === S.stage ? ' selected' : ''}>${i + 1}. ${x.name}</option>`).join('')}</select></label><span class="row"><button type="button" class="btn sm" data-exitdemo="1"><span class="wide-only">Back to the website</span><span class="narrow-only">Exit</span></button><button type="button" class="btn sm pri" data-site="signin"><span class="wide-only">Try it free on your first house</span><span class="narrow-only">Try it free</span></button></span></div>` : '') + r();
  if (view === 'money') updateMoney();
  if (view === 'calc') updateCalc();
  if (view === 'ask') initAsk();
  drawUploads();
}
// Re-render without losing the field the person was in.
function rerender() {
  const a = document.activeElement, key = a && a !== document.body ? [...a.attributes].find(x => x.name.startsWith('data-') || x.name === 'id') : null;
  const sel = key ? `[${key.name}="${CSS.escape(key.value)}"]` : null, pos = a && 'selectionStart' in a ? (() => { try { return a.selectionStart; } catch (e) { return null; } })() : null;
  const y = window.scrollY; render(); window.scrollTo(0, y);
  if (sel) { const el = document.querySelector(sel); if (el) { el.focus({ preventScroll: true }); try { if (pos != null) el.setSelectionRange(pos, pos); } catch (e) {} } }
}

// ---------------- Onboarding ----------------
const OB = { first: null, sell: null, stage: null, co: null, state: '', n1: '', n2: '', pname: '' };
function choice(q, key, opts) {
  return `<fieldset class="ob"><legend>${q}</legend><div class="row">${opts.map(([v, l]) => `<button type="button" class="btn${OB[key] === v ? ' on' : ''}" data-ob="${key}" data-val="${v}" aria-pressed="${OB[key] === v}">${l}</button>`).join('')}</div></fieldset>`;
}
function previewMock() {
  const dots = ['Get ready', 'Pre-approved', 'Search', 'Offer', 'Contract', 'Close'];
  return `<div class="mock" aria-hidden="true"><div class="mock-bar"><i></i><i></i><i></i></div><div class="mock-body">
   <div class="mock-h">Hi, Jordan and Sam</div><div class="mock-track">${dots.map((d, i) => `<span class="${i < 2 ? 'done' : i === 2 ? 'now' : ''}"><em></em>${d}</span>`).join('')}</div>
   <div class="mock-grid"><div class="mock-card"><b>Search with an agent</b><span class="mock-task">Check the buyer agreement</span><span class="mock-task">Add houses and rate them</span><span class="mock-task">Compare your top picks</span></div>
   <div class="mock-card"><b>Your home file</b><div class="mock-tiles"><span><small>Houses</small>2</span><span><small>Price range</small>$310K</span><span><small>Loan Estimates</small>2</span><span><small>Documents</small>3 of 14</span></div></div></div></div></div>`;
}
function onboarding() {
  return `${H1('Set up your project', 'Step 1 of 2. A few questions so ' + BRAND + ' can build your plan, then your money. About two minutes. You can change any answer later.', ' ')}
  <div class="card" id="ob-q" style="max-width:760px">
  <div style="margin-bottom:22px;max-width:420px">${fieldT('data-obt', 'pname', OB.pname, 'Name this project', 'text', 'For example "Our first home" or "Mom\'s condo"', 'My home purchase')}</div>
  ${choice('Is this your first home?', 'first', [['yes', 'Yes, first home'], ['no', 'No, I own one now']])}
  ${OB.first === 'no' ? choice('Will you sell your current home to buy this one?', 'sell', [['yes', 'Yes'], ['no', 'No']]) : ''}
  ${choice('Where are you right now?', 'stage', STAGES.map(s => [s.id, s.name]))}
  ${choice('Are you buying with someone?', 'co', [['no', 'Just me'], ['yes', 'With a partner or co-buyer']])}
  ${OB.co === 'yes' ? `<div class="grid2 tight" style="margin:-8px 0 22px"><label class="f">Your first name<span class="in"><input type="text" data-obt="n1" value="${esc(OB.n1)}" placeholder="Optional"></span></label><label class="f">Their first name<span class="in"><input type="text" data-obt="n2" value="${esc(OB.n2)}" placeholder="Optional"></span></label></div>` : ''}
  <label class="f" style="margin-bottom:22px;max-width:260px">Which state are you buying in?<select data-obt="state"><option value="">Not sure yet</option>${STATES.map(s => `<option${OB.state === s ? ' selected' : ''}>${s}</option>`).join('')}</select><small>Used to point you to local help</small></label>
  ${S.nums.income ? '<div class="fd info" style="margin:0 0 18px"><span><b>Your calculator numbers came with you</b>Income, debts and savings from What can I afford? are already in Money. Change them anytime.</span></div>' : ''}
  <div class="row"><button type="button" class="btn pri" id="ob-go"${OB.stage ? '' : ' disabled'}>Next: your money</button></div>
  <p class="k" style="margin:14px 0 0">${BRAND} never asks for bank statements, account numbers or logins.</p></div>`;
}

// ---------------- My file: one hub for the organizing tools ----------------
const NOW_TOOLS = { ready: ['money', 'docs'], preapproval: ['money', 'lenders', 'docs'], search: ['lenders', 'money', 'docs', 'team'], offer: ['deadlines', 'lenders', 'docs', 'team'], contract: ['deadlines', 'docs', 'team', 'lenders'], close: ['deadlines', 'docs', 'team', 'firstyear'] };
function fileItems() {
  const lo = S.nums.income && S.nums.cash != null ? afford([0.25, 0.36]) : null;
  const next = upcoming(1)[0], have = DOCS.filter(d => S.docs[d[0]] === 'have').length, filled = TEAM_ROLES.filter(([r]) => S.team[r] && S.team[r].name).length;
  const items = {
    money: ['Money', 'money', lo ? `Comfortable up to ${money(lo.price)}` : 'Find your price range in four numbers'],
    lenders: ['Lenders', 'lenders', basisLender() ? `Using ${basisLender().name || 'your lender'}'s numbers` : S.lenders.length ? `${S.lenders.length} Loan Estimate${S.lenders.length > 1 ? 's' : ''} saved` : 'Optional: drop a Loan Estimate or pre-approval letter'],
    deadlines: ['Deadlines', 'deadlines', next ? `${next.label}: ${rel(daysFrom(next.when))}` : 'Your contract dates, once you have an accepted offer'],
    docs: ['Documents', 'docs', `${have} of ${DOCS.length} collected · upload to have one explained`],
    team: ['Your team', 'team', filled ? `${filled} contact${filled > 1 ? 's' : ''} saved` : 'Agent, lender, inspector, title company'],
    selling: ['Selling your home', 'selling', S.nums.saleNet ? `About ${money(S.nums.saleNet)} expected from the sale` : 'What you\'d walk away with, and timing two closings'],
    firstyear: ['Close and move in', 'firstyear', 'Closing day, your projects, the final report and your first year']
  };
  let now = [...(NOW_TOOLS[S.stage] || [])];
  if (S.profile.selling && ['search', 'offer', 'contract'].includes(S.stage)) now.splice(1, 0, 'selling');
  const all = ['lenders', 'deadlines', 'docs', 'team', 'firstyear'];
  return { items, now, later: all.filter(k => !now.includes(k)) };
}
// The free calculators live here too, saved with the project; every house and estimate uses them.
const NUM_TOOLS = ['money', 'calc', 'selling', 'trends'];
function numCards() {
  const lo = S.nums.income && S.nums.cash != null ? afford([0.25, 0.36]) : null, cr = calcResult();
  const st = (S.profile.state || buyStates()[0]);
  const cards = [
    ['money', 'money', 'What you can afford', lo ? `Comfortable up to ${money(lo.price)}, about ${money(lo.monthly)}/month` : 'Income, debts, cash and what to keep in the bank'],
    ['calc', 'houses', 'Monthly payment', cr ? `${money(cr.price)} → about ${money(cr.c.monthly.total)}/month, ${money(cr.c.cashToClose)} to close` : 'Try any price with your own numbers'],
    ['selling', 'selling', 'Selling your home', S.profile.selling && S.sale.value ? `About ${money(S.nums.saleNet || 0)} toward this purchase` : S.profile.selling ? 'What you\'d walk away with' : 'Only if you own a home now'],
    ['trends', 'roadmap', 'Home price trends', st ? `Prices and pace of sales in ${stateName(st)}` : 'Prices and pace of sales by state, county and zip code']];
  return cards.map(([k, ic, t, sub]) => `<button type="button" class="filecard" ${k === 'trends' ? 'data-site="trends"' : `data-go="${k}"`}><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">${ICONS[ic]}</svg><span><b>${t}</b><small>${esc(sub)}</small></span><span class="chev" aria-hidden="true">›</span></button>`).join('');
}
function fileView() {
  const { items, later } = fileItems(), now = fileItems().now.filter(k => !NUM_TOOLS.includes(k));
  const card = (k, dim) => { const [t, ic, sub] = items[k]; return `<button type="button" class="filecard${dim ? ' dim' : ''}" data-go="${k}"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">${ICONS[ic]}</svg><span><b>${t}</b><small>${esc(sub)}</small></span><span class="chev" aria-hidden="true">›</span></button>`; };
  return `${H1('My file', 'Everything for your purchase in one place. What matters now is at the top.')}
  <h2 class="sec" style="margin-top:4px">Your numbers</h2><p class="k" style="margin:-6px 0 10px">Saved here and used for every house and estimate. Change them anytime.</p><div class="filelist">${numCards()}</div>
  <h2 class="sec">Right now: ${esc(STAGES[stageIdx(S.stage)].name)}</h2><div class="filelist">${now.map(k => card(k)).join('')}</div>
  <details class="later"><summary class="sum">Later in the process (${later.length})</summary><div class="filelist" style="margin-top:10px">${later.map(k => card(k, true)).join('')}</div></details>`;
}
function settingsView() {
  return `${H1('Account and settings', '')}${S.demo ? '' : accountHTML()}${settingsHTML()}`;
}

// ---------------- Home ----------------
function home() {
  const cur = stageIdx(S.stage), s = STAGES[cur];
  const open = s.tasks.filter(t => !S.done[t[0]]);
  const nxt = open[0], next = upcoming(3), { items, now } = fileItems();
  const hi = S.profile.cobuyer && names()[0] !== 'You' ? `${esc(names()[0])}${names()[1] !== 'Co-buyer' ? ' and ' + esc(names()[1]) : ''}` : (S.profile.names[0] && S.profile.names[0] !== 'You' ? esc(S.profile.names[0]) : '');
  const toolLabel = tool => !tool ? '' : tool.startsWith('topic:') ? 'Show me how' : ({ money: 'Open Money', houses: 'Open Houses', compare: 'Compare houses', ask: 'Ask ' + BRAND + '', lenders: 'Open Lenders', team: 'Open Your team', deadlines: 'Open Deadlines', docs: 'Open Documents', firstyear: 'Open First year', selling: 'Open Selling' })[tool];
  const toolAttr = tool => tool.startsWith('topic:') ? `data-topic="${tool.slice(6)}"` : `data-go="${tool}"`;
  const tiles = (S.houses.length || cur >= 2 ? ['houses'] : []).concat(now).slice(0, 4);
  const tileVal = k => k === 'houses' ? [S.houses.length + (S.houses.length === 1 ? ' house' : ' houses'), S.houses.filter(h => h.status === 'favorite').length ? 'Favorites saved' : 'Add as you tour'] : [items[k][0], items[k][2]];
  return `${S.demo ? '' : `<button type="button" class="projchip show-phone" data-proj="1">${esc(projName())} ▾</button>`}${H1(hi ? `Hi, ${hi}` : 'Your home buying plan', `Stage ${cur + 1} of 6: <b style="color:var(--ink)">${s.name}</b> · typical time: ${esc((TIMES[s.id] || ['varies'])[0].toLowerCase())}`)}
  <div class="hide-phone">${trackHTML(cur)}</div>
  <button type="button" class="minibar show-phone" data-go="roadmap" aria-label="Stage ${cur + 1} of 6. Open the guide">${STAGES.map((st, i) => `<span class="${i < cur ? 'done' : i === cur ? 'now' : ''}"></span>`).join('')}</button>
  ${SB.on && A.signedIn && !A.cloud ? `<section class="card" style="margin-bottom:18px;border-color:var(--acc)"><div class="k">Save your portal</div><p style="margin:4px 0 12px">Right now this portal is only in this browser. Sign in to save it to your account and open it on any device. Everything here comes with you.</p><button type="button" class="btn pri" data-site="signin">Sign in to save it</button></section>` : ''}
  ${startHereHTML() || ''}
  ${startHereHTML() ? `<p class="k" style="margin:0 0 18px">Where you are in buying: <b style="color:var(--ink)">${esc(s.name)}</b>. <button type="button" class="term" data-go="roadmap">See the step-by-step guide</button></p>` : `<section class="card nextstep"><div class="k">Your next step</div>
   ${nxt ? `<h2 style="font-size:clamp(22px,3vw,28px);margin:6px 0 14px">${esc(nxt[1])}</h2>
   <div class="row">${nxt[2] ? `<button type="button" class="btn pri" ${toolAttr(nxt[2])}>${toolLabel(nxt[2])}</button>` : ''}<button type="button" class="btn" data-taskdone="${nxt[0]}">Mark as done</button></div>
   <p class="k" style="margin:14px 0 0">${s.tasks.length - open.length} of ${s.tasks.length} steps done in ${esc(s.name.toLowerCase())}. <button type="button" class="term" data-go="roadmap">See all steps and what to expect</button></p>`
    : `<h2 style="font-size:clamp(22px,3vw,28px);margin:6px 0 14px">You've finished ${esc(s.name.toLowerCase())}</h2><button type="button" class="btn pri" data-advance="1">${cur < 5 ? 'Go to ' + STAGES[cur + 1].name : 'Done'}</button>`}
  </section>`}
  ${attentionHTML()}
  ${next.length ? `<section class="card" style="margin-top:18px"><div class="k" style="margin-bottom:4px">Coming up</div>${next.map(d => { const n = daysFrom(d.when); return `<div class="kv"><span>${esc(d.label)}</span><b class="${n < 0 ? 'late' : n <= 3 ? 'soon' : ''}">${nice(d.when)} · ${rel(n)}</b></div>`; }).join('')}</section>` : ''}
  <section class="card" style="margin-top:18px"><div class="row" style="justify-content:space-between"><div class="k">Your home file</div><button type="button" class="term" data-go="file">See everything</button></div>
   <div class="tiles" style="margin-top:10px">${tiles.map(k => { const [v, sub] = tileVal(k); return `<button type="button" class="tile" data-go="${k}"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k === 'houses' ? 'houses' : items[k][1]]}</svg><b>${esc(v)}</b><small>${esc(sub)}</small></button>`; }).join('')}</div></section>`;
}

// The first things a new buyer does, in order, until they're done or hidden. The lender step is optional.
function startHereHTML() {
  if (S.demo || S.startHidden) return '';
  const lo = S.nums.income && S.nums.cash != null ? afford([0.25, 0.36]) : null, basis = basisLender();
  const steps = [
    ['money', 'Your money', lo ? `Comfortable up to ${money(lo.price)}` : 'Income, debts, cash and what to keep in the bank', !!lo],
    ...(S.profile.selling ? [['selling', 'Selling your home', S.sale.value ? `About ${money(S.nums.saleNet || 0)} toward this purchase` : 'What you\'d walk away with. It counts toward every house\'s cash to close.', !!S.sale.value]] : []),
    ['houses', 'Add a house', S.houses.length ? `${S.houses.length} ${S.houses.length === 1 ? 'house' : 'houses'} added` : 'Paste a Zillow or Redfin link, or drop a listing screenshot', S.houses.length > 0],
    ['lenders', 'Your lender\'s numbers (optional)', basis ? `Using ${esc(basis.name || 'your lender')}'s rate and fees` : 'Drop a Loan Estimate or pre-approval letter. Until then houses use planning guesses.', !!basis]];
  if (steps.filter(s => !/optional/.test(s[1])).every(s => s[3])) return '';
  return `<section class="card" style="margin-bottom:18px"><div class="row" style="justify-content:space-between"><div class="k">Start here</div><button type="button" class="term" data-starthide="1">Hide this</button></div>
  <div class="stack" style="gap:8px;margin-top:10px">${steps.map(([go, t, sub, done], i) => `<button type="button" class="linkrow" data-go="${go}"><span><b>${done ? '✓ ' : (i + 1) + '. '}${t}</b><small>${sub}</small></span><span aria-hidden="true">›</span></button>`).join('')}</div></section>`;
}

// ---------------- Events ----------------
function setField(t) {
  const d = t.dataset, cb = t.type === 'checkbox', val = t.value;
  const n = () => num(val);
  const h = () => S.houses.find(x => x.id === houseId);
  if (d.wstate != null) { wSetState(val); return 'later'; }
  if (d.wsell != null) { wSetSellState(val); return 'later'; }
  if (d.w != null) { if (['taxRate', 'insMo', 'insYear', 'closing'].includes(d.w)) W.customAssume = true; W[d.w] = d.u === 'b' ? t.checked : d.u === 't' ? val : num(val); if (d.w === 'rate') W.rateSrc = 'user'; if (d.w === 'program') rateForProgram('w'); saveW(); return d.wre ? 'later' : 'site'; }
  if (d.addstate != null) { if (val) addBuyState(val); return 'later'; }
  if (d.hstate != null) { const x = S.houses.find(y => y.id === d.hstate); if (x) x.state = val; return 'later'; }
  if (d.calc != null) { S.calc = S.calc || {}; S.calc[d.calc] = n(); return 'calc'; }
  if (d.n != null) { if (['taxRate', 'insMo', 'closing'].includes(d.n)) S.nums.autoAssume = false; S.nums[d.n] = d.u === 'b' ? t.checked : d.u === 't' ? val : num(val); if (d.n === 'rate') S.nums.rateSrc = 'user'; if (d.n === 'program') rateForProgram('n'); return 'money'; }
  if (d.h != null) { const x = h(); if (!x) return; if (['zillow', 'mls', 'link2'].includes(d.h)) { x[d.h] = val.trim(); return 'links'; } x[d.h] = ['notes', 'status', 'tour'].includes(d.h) ? val : n(); return ['notes', 'status', 'tour'].includes(d.h) ? null : 'house'; }
  if (d.fee != null) { S.fees = (S.fees || DEFAULT_FEES).map(f => ({ ...f })); const f = S.fees.find(x => x.id === d.fee); if (f) f.amount = n() || 0; return 'house'; }
  if (d.basis != null) { S.costBasis = val; return 'later'; }
  if (d.o != null) { const x = h(); if (!x) return; x.offer = x.offer || {}; x.offer[d.o] = n(); return 'house'; }
  if (d.oc != null) { const x = h(); if (!x) return; x.offer = x.offer || {}; x.offer.cont = x.offer.cont || {}; x.offer.cont[d.oc] = t.checked; return 'later'; }
  if (d.l != null) { const [id, f] = d.l.split(':'); const l = S.lenders.find(x => x.id === id); if (!l) return; l[f] = ['name', 'program', 'lock', 'notes'].includes(f) ? val : n(); return 'later'; }
  if (d.osp != null) { const x = h(); if (!x) return; x.offer = x.offer || {}; x.offer.sellerPays = x.offer.sellerPays || {}; x.offer.sellerPays[d.osp] = t.checked; return 'house'; }
  if (d.ospn != null) { const x = h(); if (!x) return; x.offer = x.offer || {}; x.offer.sellerPays = x.offer.sellerPays || {}; x.offer.sellerPays[d.ospn] = n(); return 'house'; }
  if (d.ot != null) { const x = h(); if (!x) return; x.offer = x.offer || {}; x.offer[d.ot] = val; return null; }
  if (d.cvp != null) { cvpAmount = n(); return 'later'; }
  if (d.demostage != null) { S = sampleAt(val); S.demo = true; finishSample(); view = 'home'; houseId = null; houseTab = 'summary'; window.scrollTo(0, 0); return 'later'; }
  if (d.odays != null) { const x = h(); if (!x) return; x.offer = x.offer || {}; x.offer.days = x.offer.days || {}; x.offer.days[d.odays] = n(); return 'later'; }
  if (d.mkt != null) { const x = h(); if (!x) return; x.mkt = x.mkt || {}; x.mkt[d.mkt] = d.u === 'b' ? t.checked : d.u === 't' ? val : n(); return 'opts'; }
  if (d.c != null) { S.contract[d.c] = val; return 'later'; }
  if (d.t != null) { const [r, f] = d.t.split(':'); S.team[r] = S.team[r] || {}; S.team[r][f] = cb ? t.checked : val; return null; }
  if (d.dw != null) { S.docs[d.dw + ':where'] = val; return null; }
  if (d.ds != null) { S.docs[d.ds] = val; return 'later'; }
  if (d.s != null) { S.sale[d.s] = n(); syncSale(); return 'later'; }
  if (d.sellon != null) { S.profile.selling = t.checked; syncSale(); return 'later'; }
  if (d.fy != null) { if (t.checked) S.firstyear[d.fy] = 1; else delete S.firstyear[d.fy]; return 'later'; }
  if (d.agree != null) { if (t.checked) S.agreeCheck[d.agree] = 1; else delete S.agreeCheck[d.agree]; return 'later'; }
  if (d.prof != null) { S.profile[d.prof] = val; if (d.prof === 'state') applyStateAssumptions(); return 'later'; }
  if (d.dldone != null) { const it = S.contract.items[+d.dldone]; it.done = t.checked; const dh = it.cont && S.houses.find(x => x.id === S.contract.houseId && x.deal); if (dh) { const cur = (dh.deal.st[it.cont] || {}).s; if (t.checked && !['ok', 'resolved', 'waived'].includes(cur)) dh.deal.st[it.cont] = { s: 'ok', date: todayISO() }; if (!t.checked && ['ok', 'resolved', 'waived'].includes(cur)) dh.deal.st[it.cont] = { s: 'pending' }; } return 'later'; }
  if (d.dldate != null) { S.contract.items[+d.dldate].date = val; return 'later'; }
  if (d.dllabel != null) { S.contract.items[+d.dllabel].label = val; return null; }
  if (d.rdec != null) { const x = h(); const r = x && x.repairs.find(y => y.id === d.rdec); if (r) r.decision = val; return 'repairs'; }
  if (d.obt != null) { OB[d.obt] = val; return null; }
  return undefined;
}
function liveUpdate(kind) {
  if (kind === 'site') { afterSite(); return; }
  if (kind === 'links') { const x = S.houses.find(y => y.id === houseId), el = $('h-links'); if (x && el) el.innerHTML = houseLinks(x); return; }
  if (kind === 'money') updateMoney();
  if (kind === 'calc') updateCalc();
  if (kind === 'house') { const x = S.houses.find(y => y.id === houseId); if (!x) return;
    if ($('h-out')) $('h-out').innerHTML = houseOut(x);
    if ($('h-scen')) $('h-scen').innerHTML = scenariosHTML(x);
    const sh = $('h-sheet'); if (sh && !sh.contains(document.activeElement)) { const open = sh.querySelector('details') && sh.querySelector('details').open; sh.innerHTML = costSheetHTML(x); if (open) sh.querySelector('details').open = true; }
    if ($('o-sum')) { const c = houseCost(x); $('o-sum').innerHTML = offerSum(x, c); drawOfferWarn(x); drawFindings($('h-flags'), c.findings, 'h'); const cv = $('cvp'); if (cv && !cv.contains(document.activeElement)) cv.outerHTML = cvpHTML(x); } }
  if (kind === 'opts' || kind === 'house') { const x = S.houses.find(y => y.id === houseId); if (x) { const ol = $('opt-list'); if (ol) ol.innerHTML = optListHTML(x); const rd = $('rounds'); if (rd && !x.deal && ['plan', 'sent', 'answer'].includes(offerStage(x)) && !rd.contains(document.activeElement) && !$('round-form')) rd.innerHTML = roundsHTML(x); const g = $('h-guide'); if (g && !g.contains(document.activeElement)) g.outerHTML = houseGuideHTML(x); } }
  if (kind === 'repairs') { const x = S.houses.find(y => y.id === houseId); if (x) $('rep-list').innerHTML = repairsHTML(x); }
}
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'g-q') { const q = t.value.toLowerCase(); document.querySelectorAll('.gl').forEach(el => el.classList.toggle('hidden', !!q && !el.dataset.txt.includes(q))); return; }
  if (t.type === 'checkbox' || t.tagName === 'SELECT' || t.type === 'date') return;
  if (findInput(t)) return;
  const k = setField(t); if (k === undefined) return; save(); liveUpdate(k);
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.task) { if (t.checked) S.done[t.dataset.task] = 1; else delete S.done[t.dataset.task]; save(); setTimeout(rerender, 0); return; }
  if (t.id === 'restore-file') { if (t.files && t.files[0]) restoreFile(t.files[0]); t.value = ''; return; }
  if (projectsChange(t)) return;
  if (t.id === 'a-shot') { if (t.files && t.files.length) { if (!houseAllowed()) { needPassDlg(); t.value = ''; return; }
      readDocument({ files: [...t.files], name: [...t.files].map(f => f.name).join(', '), kind: 'listing', statusId: 'a-shotmsg', then: r => { if (r && r.house) go('houses', { house: r.house }); } }); } t.value = ''; return; }
  if (t.id === 'ask-file') { if (t.files && t.files.length) askDocument([...t.files]); t.value = ''; return; }
  if (t.id === 'rd-file') { if (t.files && t.files.length) readDocument({ files: [...t.files] }); return; }
  if (t.id === 'rd-le') { drawCdCompare(); return; }
  if (findInput(t)) return;
  if (t.dataset.w != null && t.type === 'text') return; // already applied on input; re-drawing here would swallow the next click
  const k = setField(t);
  if (k !== undefined) { save(); if (k === 'later') setTimeout(rerender, 0); else liveUpdate(k); }
  if (k === 'money' || k === 'house') setTimeout(autoPop, 0);
});
document.addEventListener('focusout', e => {
  const t = e.target;
  if (t.dataset && t.dataset.u === '$' && t.value.trim()) { const v = num(t.value); if (v != null) t.value = v.toLocaleString('en-US'); }
});
document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return;
  const d = t.dataset;
  if (t.id === 'dlg-yes') { const f = pendingYes; closeDlg(); if (f) f(); return; }
  if (t.id === 'dlg-x') { closeDlg(); return; }
  if (rateClick(d)) return;
  if (findClick(d)) return;
  if (dealClick(d)) return;
  if (d.useopt) { const [hid, id] = d.useopt.split(':'); useOption(hid, id); return; }
  if (d.tourgo) { tourStep += +d.tourgo; showStep(); return; }
  if (d.tourend) { endTour(); if (d.tourend === 'own') exitDemo('signin'); else if (d.tourend === 'site') exitDemo(''); else render(); return; }
  if (d.tourstart) { startDemo(); return; }
  if (d.tour) { startTour(false); return; }
  if (siteClick(t, d)) return;
  if (d.bigtext) { S.bigText = !S.bigText; save(); applyTextSize(); rerender(); return; }
  if (d.backup) { backup(); return; }
  if (d.show) { const [hid, k, v] = d.show.split(':'); const h = S.houses.find(x => x.id === hid); h.showing = h.showing || {}; h.showing[k] = h.showing[k] === v ? '' : v; save(); rerender(); return; }
  if (d.csv) { closeDlg(); if (d.csv === 'all') downloadCSV(`${BRAND} houses ${todayISO()}.csv`, allCSV()); else { const h = S.houses.find(x => x.id === d.csv.split(':')[1]); downloadCSV(`${fileSafe(h.address)} cost sheet.csv`, houseCSV(h)); } return; }
  if (d.feereset) { S.fees = null; save(); rerender(); return; }
  if (d.round) { roundAction(d.round); return; }
  if (d.htab) { houseTab = d.htab; render(); window.scrollTo(0, 0); return; }
  if (d.share) { const h = S.houses.find(x => x.id === d.share); openDlg('Share', h.address, 'Send this house to your agent or keep a copy for yourself.', '', `<div class="stack" style="gap:8px;margin-top:6px"><button type="button" class="btn" data-copyhouse="${h.id}">Copy a summary for my agent</button><button type="button" class="btn" data-csv="house:${h.id}">Download the full cost sheet</button><button type="button" class="btn" data-packet="${h.id}">Tour packet (Word or PowerPoint)</button></div>`); return; }
  if (d.packet != null) { closeDlg(); packetDlg(d.packet || null); return; }
  if (d.taskdone) { S.done[d.taskdone] = 1; save(); rerender(); return; }
  if (d.go) { go(d.go, { focus: true }); return; }

  if (d.term) { const [n, def] = G[d.term]; openDlg('Definition', n, def, '', ''); return; }
  if (d.why) { const [w, i] = d.why.split(':'); openRule(shown[w][+i]); return; }
  if (d.topic != null) { topicOpen = d.topic || null; go('topics', { keepTopic: true, focus: true }); return; }
  if (d.stage) { if (view !== 'roadmap') { S.viewStage = d.stage === S.stage ? null : d.stage; go('roadmap'); return; } S.viewStage = d.stage === S.stage ? null : d.stage; save(); render(); return; }
  if (d.advance) { const i = stageIdx(S.stage); if (i < 5) { S.stage = STAGES[i + 1].id; S.viewStage = null; save(); rerender(); } return; }
  if (d.back) { const i = stageIdx(S.stage); if (i > 0) { S.stage = STAGES[i - 1].id; S.viewStage = null; save(); render(); } return; }
  if (d.house) { go('houses', { house: d.house }); return; }
  if (d.houseoffer) { go('houses', { house: d.houseoffer }); houseTab = 'offer'; render(); window.scrollTo(0, 0); return; }
  if (d.hfilter) { houseFilter = d.hfilter; render(); return; }
  if (d.hview) { hView = d.hview; render(); return; }
  if (t.id === 'a-look') { runLookup(); return; }
  if (d.rmstate) { removeBuyState(d.rmstate); save(); rerender(); return; }
  if (d.autoassume) { S.nums.autoAssume = true; applyStateAssumptions(); save(); rerender(); return; }
  if (projectsClick(d)) return;
  if (d.rechk) { const h = S.houses.find(x => x.id === d.rechk); if (h) houseChecks(h, true); return; }
  if (d.research) { const h = S.houses.find(x => x.id === d.research); if (h) researchHouse(h); return; }
  if (d.aipc) { const h = S.houses.find(x => x.id === d.aipc); if (h) aiProsCons(h); return; }
  if (d.rdhouse) { if (d.upl) { const u = UPLOADS.find(x => x.id === d.upl); if (u && u.r) lastRead = u.r; } assignRead(d.rdhouse); return; }
  if (d.uplsee) { uploadSee(d.uplsee); return; }
  if (d.uplask) { uploadAsk(d.uplask); return; }
  if (d.hdocdel) { const h = S.houses.find(x => x.id === houseId); if (h) { h.docs = (h.docs || []).filter(x => x.id !== d.hdocdel); save(); rerender(); } return; }
  if (d.setapproved) { go('money'); setTimeout(() => { const i = document.querySelector('[data-n=approved]'); if (i) { i.closest('details') && (i.closest('details').open = true); i.focus(); } }, 60); return; }
  if (d.remove) { const h = S.houses.find(x => x.id === d.remove); confirmDlg(`Remove ${h ? h.address : 'this house'}?`, 'Its numbers, ratings, offer plan and repair list will be deleted. To keep it but hide it, set its status to Passed instead.', 'Remove house', () => { S.houses = S.houses.filter(x => x.id !== d.remove); save(); go('houses'); }); return; }
  if (scoreClick(d)) return;
  if (d.rate) { const [hid, i, k] = d.rate.split(':'); const h = S.houses.find(x => x.id === hid); h.ratings = h.ratings || [0, 0]; h.ratings[+i] = h.ratings[+i] === +k ? 0 : +k; save(); rerender(); return; }
  if (d.rdel) { const h = S.houses.find(x => x.id === houseId); h.repairs = h.repairs.filter(r => r.id !== d.rdel); save(); liveUpdate('repairs'); return; }
  if (d.copyhouse) { closeDlg(); copyText(houseSummary(S.houses.find(h => h.id === d.copyhouse)), 'House summary'); return; }
  if (d.addlender) { const nid = uid('l'); LED_OPEN.add(nid); S.lenders.push({ id: nid, name: 'Lender ' + (S.lenders.length + 1), program: S.nums.program }); if (!S.costBasis) S.costBasis = nid; save(); rerender(); return; }
  if (d.setupdone) { if (S.setup === 'money' && S.profile.selling) { S.setup = 'selling'; save(); go('selling'); return; } delete S.setup; save(); go('home'); return; }
  if (d.starthide) { S.startHidden = true; save(); rerender(); return; }
  if (d.dellender) { confirmDlg('Remove this Loan Estimate?', 'Its numbers will be deleted from your comparison.', 'Remove', () => { S.lenders = S.lenders.filter(l => l.id !== d.dellender); save(); rerender(); }); return; }
  if (d.buildtimeline) { S.contract.items = contractTemplate(); if (!S.done['c-dates'] && (S.contract.signed || S.contract.closing)) S.done['c-dates'] = 1; save(); rerender(); return; }
  if (d.adddeadline) { S.contract.items.push({ id: uid('d'), label: 'New date', custom: true, kind: 'custom', date: todayISO(), done: false }); save(); rerender(); return; }
  if (d.dldel) { S.contract.items.splice(+d.dldel, 1); save(); rerender(); return; }
  if (d.copydates) { const h = S.houses.find(x => x.id === S.contract.houseId); copyText((h ? h.address + '\n' : '') + S.contract.items.map(it => ({ it, w: itemDate(it) })).filter(x => x.w).sort((a, b) => a.w.localeCompare(b.w)).map(x => `${nice(x.w)}: ${x.it.label}${x.it.done ? ' (done)' : ''}`).join('\n'), 'Your dates'); return; }
  if (d.copyteam) { copyText(TEAM_ROLES.filter(([r]) => S.team[r] && S.team[r].name).map(([r, l]) => { const p = S.team[r]; return `${l}: ${p.name}${p.company ? ', ' + p.company : ''}${p.phone ? ', ' + p.phone : ''}${p.email ? ', ' + p.email : ''}`; }).join('\n') || 'No contacts yet', 'Team list'); return; }
  if (d.saletypical) { const sc = buyStates()[0], v = S.sale.value || 400000, dft = sellDefaults(sc, v);
    // title (about 0.5%), settlement $1,000, attorney where used, a 1% cushion for credits, $1,500 to get the home ready
    Object.assign(S.sale, { commission: Math.round((dft.listPct + dft.buyerPct) * 100) / 100, transfer: dft.transfer, other: Math.round(v * 0.015 + 1000 + dft.attorney + 1500) }); syncSale(); save(); rerender(); return; }
  if (d.usesale) { S.nums.saleNet = +d.usesale; S.profile.selling = true; save(); go('money'); return; }
  if (d.explain || d.upload) { if (view !== 'docs') go('docs'); setTimeout(() => { const r = $('reader'); if (r) { r.scrollIntoView({ behavior: 'smooth', block: 'start' }); const k = $('rd-kind'); if (k) k.value = readerKind; } }, 60); return; }
  if (d.rdadd) { applyRead(d.rdadd); return; }
  if (d.ask) { ask(d.ask); return; }
  if (d.reset) { confirmDlg('Start over?', 'This clears everything ' + BRAND + ' saved in this browser: houses, numbers, lenders, dates and notes. Back up first if you might want it later.', 'Clear everything', () => { S = normalize(null); Object.keys(OB).forEach(k => OB[k] = k === 'state' || k === 'n1' || k === 'n2' ? '' : null); houseId = null; topicOpen = null; endTour(); save(); applyTextSize(); go('home'); }); return; }
  if (d.ob) { OB[d.ob] = d.val; render(); return; }
  if (t.id === 'ob-go' && OB.stage) {
    const carried = S.nums; S = normalize(null); S.onboarded = true; S.nums = { ...S.nums, ...carried };
    const pr = A.projects.find(p => p.id === A.active); if (pr && OB.pname.trim()) { pr.name = OB.pname.trim(); saveAcct(); }
    S.profile = { ...S.profile, firstTime: OB.first !== 'no', selling: OB.first === 'no' && OB.sell === 'yes', cobuyer: OB.co === 'yes', state: OB.state, names: [OB.n1.trim() || 'You', OB.n2.trim() || 'Co-buyer'] };
    S.nums.firstTime = S.profile.firstTime; applyStateAssumptions(); S.stage = OB.stage; if (S.profile.selling && hasFree() && wSale()) applyFree(S);
    STAGES.slice(0, stageIdx(OB.stage)).forEach(s => s.tasks.forEach(tk => { S.done[tk[0]] = 1; }));
    Object.keys(OB).forEach(k => OB[k] = ['state', 'n1', 'n2', 'pname'].includes(k) ? '' : null);
    S.setup = 'money'; save(); go('money'); return;
  }
  if (t.id === 'h-add' || t.id === 'h-add2') { $('h-form').classList.remove('hidden'); $('a-address').focus(); return; }
  if (t.id === 'h-cancel') { $('h-form').classList.add('hidden'); return; }
  if (t.id === 'rd-paste') { const x = $('rd-text').value.trim(); if (x) readDocument({ text: x }); return; }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (siteSubmit(f)) return;
  if (f.id === 'h-form') {
    if (!houseAllowed()) { needPassDlg(); return; }
    // One step: a pasted link or address is looked up first, then the house opens right away; the slower checks run behind it.
    const qv = ($('a-q') || {}).value || '';
    if (qv.trim() && !lastLookup && !$('a-address').value.trim() && !f.dataset.looking) { f.dataset.looking = '1'; const b = f.querySelector('button[type=submit]'); if (b) { b.disabled = true; b.textContent = 'Looking it up…'; }
      runLookup().finally(() => { delete f.dataset.looking; if (b) { b.disabled = false; b.textContent = 'Add house'; } if ($('a-address').value.trim()) f.requestSubmit(); }); return; }
    const price = num($('a-price').value) || 0; if (!price && !/\d/.test($('a-address').value)) { $('a-address').focus(); return; }
    const lk = lastLookup && lastLookup.address && lastLookup.address === $('a-address').value.trim() ? lastLookup : null;
    const h = { id: uid('h'), address: $('a-address').value.trim() || 'New house', ...(lk ? { beds: lk.beds || undefined, baths: lk.baths || undefined, sqft: lk.sqft || undefined, year: lk.year || undefined, dom: lk.daysOnMarket, lastSale: lk.lastSale || undefined, fips: lk.fips || undefined, county: lk.county || undefined, listHistory: lk.history || undefined, lat: lk.lat ?? undefined, lng: lk.lng ?? undefined, zip: lk.zip || undefined, sqftListing: lk.sqftListing || undefined, sqftRecords: lk.sqftRecords || undefined, ptype: lk.propertyType || undefined, listingStatus: lk.listingStatus || undefined, mkt: lk.history ? { cut: lk.history.cutTotal || 0, relisted: !!lk.history.relisted, totalDays: lk.history.totalDays, originalPrice: lk.history.originalPrice, cuts: lk.history.cuts, auto: true } : undefined } : {}), price, tax: num($('a-tax').value) || 0, ins: null, hoa: num($('a-hoa').value) || 0, credit: 0, transfer: null, notes: '', status: 'considering', ratings: [0, 0], offer: {}, repairs: [], docs: [], zillow: safeUrl($('a-zillow').value), mls: safeUrl($('a-mls').value) };
    if (h.tax) h.taxSrc = lk && lk.tax === h.tax ? 'records' : 'user'; if (h.hoa) h.hoaSrc = 'user';
    S.houses.push(h); save(); go('houses', { house: h.id }); houseChecks(h); researchHouse(h);
  }
  if (projectsSubmit(f)) return;
  if (dealSubmit(f)) return;
  if (f.id === 'must-form') { const v = $('must-new').value.trim().slice(0, 60); if (v) { scorePrefs().musts.push({ id: uid('m'), label: v }); save(); rerender(); setTimeout(() => { const i = $('must-new'); if (i) i.focus(); }, 30); } return; }
  if (f.id === 'rep-form') {
    const x = S.houses.find(y => y.id === houseId); const title = $('r-title').value.trim(); if (!x || !title) return;
    x.repairs.push({ id: uid('r'), title, level: $('r-level').value, cost: num($('r-cost').value), decision: '' }); save(); liveUpdate('repairs'); $('r-title').value = ''; $('r-cost').value = ''; $('r-title').focus();
  }
  if (f.id === 'round-form') { saveRound(); return; }
  if (f.id === 'ask-f') { const q = $('ask-q').value.trim(); if (q) { $('ask-q').value = ''; ask(q); } }
});
document.addEventListener('toggle', e => { const t = e.target; if (t.dataset && t.dataset.led) { if (t.open) LED_OPEN.add(t.dataset.led); else LED_OPEN.delete(t.dataset.led); } }, true);
document.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('#rd-drop, #ai-on'); if (z) { e.preventDefault(); z.classList.add('over'); } });
document.addEventListener('dragleave', e => { const z = e.target.closest && e.target.closest('#rd-drop, #ai-on'); if (z) z.classList.remove('over'); });
document.addEventListener('drop', e => { const z = e.target.closest && e.target.closest('#rd-drop, #ai-on'); if (!z) return; e.preventDefault(); z.classList.remove('over'); const fs = [...(e.dataTransfer.files || [])]; if (!fs.length) return; if (z.id === 'ai-on') askDocument(fs); else readDocument({ files: fs }); });
function routeFromHash() {
  const h = location.hash.slice(1);
  if (h !== '/signin') sdlgClose(); // the back button or a new page closes the sign-in box instead of leaving it on top
  if (h.startsWith('/')) { const r = h.slice(1); if (r === 'demo') { if (!S.demo) startDemo(); return; } if (mode !== 'site' || r !== route + (routeArg ? '/' + routeArg : '')) { if (S.demo) exitDemo(r); else siteGo(r); } return; }
  if (h && GROUP[h] && (canPortal() || S.demo)) { if (h !== view || mode !== 'portal') go(h); return; }
  if (h && GROUP[h]) { siteGo('signin'); return; }
  if (mode !== 'site') siteGo('');
}
window.addEventListener('hashchange', routeFromHash);

const start = location.hash.slice(1);
if (start.startsWith('/')) { const r = start.slice(1); if (r === 'demo') startDemo(); else siteGo(r); }
else if (GROUP[start] && canPortal()) { view = start; mode = 'portal'; render(); }
else if (GROUP[start]) siteGo('signin');
else siteGo('');
loadRates();
authBoot();
window.KeydayDebug = { get A() { return A; }, get S() { return S; }, fn: { houseCost, houseCost1, concessions, comfortPay, comfortable, rateUsed: () => rateUsed(), offerOptions, applyTodayRates, setMarket: m => { MKT = m; }, findState: () => FH, usableCash: () => usableCash(), calcResult: () => calcResult(), view: () => view, go: (v, o) => go(v, o) }, projName: () => projName(), useSample: () => { S = SAMPLE(); save(); go('home'); } };
const foot = document.querySelector('.side .foot');
if (foot) { const w = document.createElement('div'); w.style.marginTop = '10px'; w.innerHTML = '<button type="button" class="term" data-go="settings">Account and settings</button><br><button type="button" class="term" data-site="" style="margin-top:6px">' + BRAND + ' website</button>'; foot.appendChild(w); }
applyTextSize();

// Link glossary terms after every redraw and live update (debounced, and it never re-links a term that is already linked).
(() => { const v = $('view'); if (!v || !window.MutationObserver) return; let t = 0;
  const run = () => { t = 0; for (let i = 0; i < 4; i++) autoTerms(v); };
  new MutationObserver(() => { if (!t) t = setTimeout(run, 60); }).observe(v, { childList: true, subtree: true }); run(); })();
