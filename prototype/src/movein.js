// ---------------- Projects for each house, and the final report ----------------
// From the first tour on, the buyer keeps a list of what they'd want to do in each house: before moving in, in the
// first year, or someday. Repairs they chose to handle themselves and low scorecard ratings are offered as starting
// points. At closing, one Word report holds the whole purchase: the accepted offer, each protection and how it went,
// repairs and credits, documents, the team and the project plan.
const PROJ_WHEN = [['before', 'Before you move in'], ['first', 'First year'], ['later', 'Someday']];
const projOf = h => (h.projects = h.projects || []);

// Ideas the buyer can add with one tap: repairs left to them, and the categories they rated lowest.
function projectIdeas(h) {
  const have = new Set(projOf(h).map(p => p.title.toLowerCase())), out = [];
  (h.repairs || []).filter(r => r.decision === 'self' || r.decision === 'leave').forEach(r => out.push({ title: r.title, cost: r.cost || null, when: r.level === 'safety' ? 'before' : 'first', src: 'From your repair list' }));
  const sc = h.score || {};
  const IDEA = { condition: 'Updates the house needs', kitchen: 'Kitchen or bathroom updates', storage: 'Basement, storage or garage work', outdoor: 'Yard, fence, deck or patio', layout: 'Layout changes', space: 'Make more usable space' };
  Object.entries(IDEA).forEach(([k, t]) => { if (sc[k] && sc[k] <= 2) out.push({ title: t, cost: null, when: 'later', src: `You rated ${SCORE_CATS.find(c => c[0] === k)[1].toLowerCase()} ${sc[k]} of 5` }); });
  return out.filter(x => !have.has(x.title.toLowerCase())).slice(0, 6);
}

function projectsHTML(h) {
  const ps = projOf(h), total = ps.filter(p => !p.done).reduce((s, p) => s + (p.cost || 0), 0), ideas = projectIdeas(h);
  const row = p => `<div class="task${p.done ? ' done' : ''}"><input type="checkbox" id="hp-${p.id}" data-hpdone="${h.id}:${p.id}"${p.done ? ' checked' : ''}><label for="hp-${p.id}">${esc(p.title)}${p.cost ? `<small class="k" style="display:block">About ${money(p.cost)}</small>` : ''}</label><button type="button" class="linkbtn" data-hpdel="${h.id}:${p.id}" aria-label="Remove ${esc(p.title)}">Remove</button></div>`;
  return `<div class="g2"><section class="card"><h2 style="font-size:20px;margin-bottom:2px">Projects for this house</h2>
    <p class="k" style="margin:0 0 12px">What you'd want to do if you buy it. Add things as you tour and inspect; it becomes your plan after you move in${ps.length ? '' : ', and part of your final report'}.</p>
    <form id="hp-form" data-house="${h.id}" class="grid2 tight" style="align-items:end">
     <label class="f">Project<span class="in"><input type="text" id="hp-title" maxlength="80" placeholder="Paint the bedrooms" required></span></label>
     <label class="f">When<select id="hp-when">${PROJ_WHEN.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
     <label class="f">Rough cost <small class="k">(optional)</small><span class="in"><i>$</i><input type="text" inputmode="decimal" id="hp-cost" placeholder="1,500"></span></label>
     <div><button type="submit" class="btn pri">Add project</button></div></form>
    ${ps.length ? PROJ_WHEN.map(([k, l]) => { const g = ps.filter(p => p.when === k); return g.length ? `<div class="k" style="margin:16px 0 4px">${l}</div>${g.map(row).join('')}` : ''; }).join('') : '<p class="k" style="margin:14px 0 0">No projects yet.</p>'}
    ${total ? `<div class="kv tot" style="margin-top:12px"><span>Still to do, rough total</span><b>${money(total)}</b></div>` : ''}</section>
   <section class="col">${ideas.length ? `<div class="card"><h2 style="font-size:19px;margin-bottom:4px">Ideas from your notes</h2><p class="k" style="margin:0 0 8px">Tap to add any of these.</p>${ideas.map((x, i) => `<button type="button" class="ideabtn" data-hpidea="${h.id}:${i}"><b>+ ${esc(x.title)}</b><small>${esc(x.src)}${x.cost ? ' · about ' + money(x.cost) : ''}</small></button>`).join('')}</div>` : ''}
    <div class="card"><h2 style="font-size:19px;margin-bottom:4px">Final report</h2><p class="k" style="margin:0 0 12px">One Word document with everything about this purchase: the accepted offer, each protection and how it went, repairs and credits, documents, your team and this project list. Keep it with your closing papers.</p>
     <button type="button" class="btn" data-report="${h.id}">Download the final report</button><div id="rp-msg"></div></div></section></div>`;
}

function projectsSubmit(f) {
  if (f.id !== 'hp-form') return false;
  const h = S.houses.find(x => x.id === f.dataset.house), t = $('hp-title').value.trim(); if (!h || !t) return true;
  projOf(h).push({ id: uid('p'), title: t.slice(0, 80), when: $('hp-when').value, cost: num($('hp-cost').value) || null, done: false, added: todayISO() });
  save(); rerender(); setTimeout(() => { const i = $('hp-title'); if (i) i.focus(); }, 30); return true;
}
function projectsClick(d) {
  const pick = v => { const [hid, pid] = String(v).split(':'); return [S.houses.find(x => x.id === hid), pid]; };
  if (d.hpdel) { const [h, pid] = pick(d.hpdel); if (h) { h.projects = projOf(h).filter(p => p.id !== pid); save(); rerender(); } return true; }
  if (d.hpidea) { const [h, i] = pick(d.hpidea); const x = h && projectIdeas(h)[+i]; if (x) { projOf(h).push({ id: uid('p'), title: x.title, when: x.when, cost: x.cost, done: false, added: todayISO(), src: x.src }); save(); rerender(); } return true; }
  if (d.gohouse) { const [hid, tab] = String(d.gohouse).split(':'); go('houses', { house: hid, tab: tab || 'summary' }); return true; }
  if (d.report) { const h = S.houses.find(x => x.id === d.report); if (h) finalReport(h); return true; }
  return false;
}
function projectsChange(t) {
  if (t.dataset.hpdone == null) return false;
  const [hid, pid] = t.dataset.hpdone.split(':'), h = S.houses.find(x => x.id === hid), p = h && projOf(h).find(x => x.id === pid);
  if (p) { p.done = t.checked; if (t.checked) p.doneOn = todayISO(); save(); setTimeout(rerender, 0); }
  return true;
}

// ----- The final report (Word) -----
const longDate = iso => { const d = parseD(iso); return d ? d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''; };
async function finalReport(h) {
  const say = (kind, text) => { const m = $('rp-msg'); if (m) m.innerHTML = text ? `<div class="fd ${kind}" style="margin-top:12px"><span>${text}</span></div>` : ''; };
  say('info', 'Building your report…');
  try { await pkLoad('docx'); } catch (e) { say('warn', '<b>Couldn\'t load the Word maker</b>Check your connection and try again.'); return; }
  const D = window.docx, { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, HeadingLevel, BorderStyle, ShadingType, AlignmentType } = D;
  const G = '1E6B52', LINE = 'D9D6CE', b = { style: BorderStyle.SINGLE, size: 4, color: LINE }, borders = { top: b, bottom: b, left: b, right: b, insideHorizontal: b, insideVertical: b };
  const p = (text, o) => new Paragraph({ spacing: { after: (o && o.after) != null ? o.after : 80 }, children: [new TextRun({ text: String(text), bold: o && o.bold, size: (o && o.size) || 22, color: (o && o.color) || '17201B', font: 'Arial' })] });
  const h2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 280, after: 100 }, children: [new TextRun({ text: t, bold: true, size: 26, color: G, font: 'Arial' })] });
  const cell = (t, o) => new TableCell({ shading: o && o.head ? { type: ShadingType.CLEAR, fill: 'E6F0EB', color: 'auto' } : undefined, margins: { top: 60, bottom: 60, left: 100, right: 100 }, width: { size: (o && o.w) || 50, type: WidthType.PERCENTAGE },
    children: [new Paragraph({ alignment: o && o.right ? AlignmentType.RIGHT : AlignmentType.LEFT, children: [new TextRun({ text: String(t), bold: !!(o && o.head), size: 20, font: 'Arial', color: o && o.head ? G : '17201B' })] })] });
  const kv = rows => new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders, rows: rows.map(([l, v]) => new TableRow({ children: [cell(l, { w: 60 }), cell(v, { w: 40, right: true })] })) });
  const grid = (head, rows, widths) => new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders, rows: [new TableRow({ children: head.map((x, i) => cell(x, { head: true, w: widths[i] })) })].concat(rows.map(r => new TableRow({ children: r.map((x, i) => cell(x, { w: widths[i] })) }))) });
  const c = houseCost(h), o = h.offer || {}, d = h.deal, dp = d ? dealProgress(h) : null, hi = houseIn(h);
  const kids = [p(h.address, { bold: true, size: 40, color: G, after: 60 }), p(`Final report from ${BRAND} · ${longDate(todayISO())}`, { color: '566059', after: 200 }),
    p([h.beds && h.beds + ' bedrooms', h.baths && h.baths + ' bathrooms', h.sqft && Number(h.sqft).toLocaleString('en-US') + ' sq ft', h.year && 'built ' + h.year].filter(Boolean).join(' · ') || 'Home details not entered')];
  kids.push(h2('The purchase'), kv([['Price', money(priceUsed(h))], ['List price', money(h.price || 0)], ['Seller credit and costs the seller paid', money(concessions(h).total)], ['Earnest money', o.earnest ? money(o.earnest) : '—'],
    ['Signed', d && d.signed ? longDate(d.signed) : '—'], ['Closing', (d && d.closing) || o.closeDate ? longDate((d && d.closing) || o.closeDate) : '—'], ['Loan', `${String(PROG_NAME[S.nums.program] || S.nums.program).replace(/^./, x => x.toUpperCase())}, ${rateUsed()}% rate`],
    ['Down payment', `${money(c.down)} (${pct(c.downRate)})`], ['Cash to close', money(c.cashToClose)], ['Monthly payment, all in', money(c.monthly.total)]]));
  const asks = (d && d.asks) || [];
  if (dp) kids.push(h2('Protections and how each went'), grid(['Protection', 'Deadline', 'Result'], dp.steps.map(s => [(CONT_LIB[s.id] || {}).name || s.id, s.due ? longDate(s.due) : '—', STEP_LABEL[s.st] || s.st]), [44, 26, 30]));
  if (asks.length) kids.push(p(`Repair requests: ${asks.map(a => `${a.kind || 'request'}${a.amount ? ' ' + money(a.amount) : ''}${a.status ? ' (' + a.status + ')' : ''}`).join('; ')}`, { after: 120 }));
  const reps = h.repairs || [];
  if (reps.length) kids.push(h2('Repairs and credits'), grid(['Item', 'Rough cost', 'Decision'], reps.map(r => [r.title, r.cost ? money(r.cost) : '—', (DECIDE.find(x => x[0] === r.decision) || DECIDE[0])[1]]), [50, 20, 30]));
  const flags = houseFlags(h);
  if (flags.length) kids.push(h2('What was flagged'), ...flags.map(f => p(`${FLAG_LV[f.lv][0]}: ${f.t}. ${f.d}`)));
  const docs = (h.docs || []).map(x => typeof x === 'string' ? x : x.name || x.kind).filter(Boolean);
  kids.push(h2('Documents on file'), docs.length ? p(docs.join(' · ')) : p('No documents saved for this house. Keep your Closing Disclosure, deed, title policy and inspection report together.'));
  const team = TEAM_ROLES.map(([r, label]) => [label, S.team[r]]).filter(([, x]) => x && x.name);
  if (team.length) kids.push(h2('Your team'), grid(['Role', 'Name', 'Company', 'Contact'], team.map(([l, x]) => [l, x.name, x.company || '', [x.phone, x.email].filter(Boolean).join(' · ')]), [22, 24, 26, 28]));
  const ps = projOf(h);
  kids.push(h2('Your projects'));
  if (ps.length) { PROJ_WHEN.forEach(([k, l]) => { const g = ps.filter(x => x.when === k); if (g.length) kids.push(p(l, { bold: true, after: 40 }), grid(['Project', 'Rough cost', 'Status'], g.map(x => [x.title, x.cost ? money(x.cost) : '—', x.done ? 'Done' : 'To do']), [56, 22, 22])); }); }
  else kids.push(p('No projects added yet.'));
  kids.push(h2('Your first year'), kv([['Upkeep budget (1% of price a year)', money(priceUsed(h) * 0.01 / 12) + ' a month'], ['Property tax', money(hi.tax) + ' a year'], ['Homeowners insurance', money(hi.insYear) + ' a year']]),
    p('Ask your county about a homestead exemption, re-shop insurance before it renews, and keep receipts for improvements: they can lower your tax when you sell.', { after: 200 }),
    p('Every number is an estimate for planning. Your closing documents and your lender have the final figures.', { color: '566059', size: 18 }));
  const doc = new Document({ creator: BRAND, title: `Final report: ${h.address}`, styles: { default: { document: { run: { font: 'Arial', size: 22 } } } },
    sections: [{ properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 } } }, children: kids }] });
  const blob = await Packer.toBlob(doc), data = new Uint8Array(await blob.arrayBuffer());
  const saved = await pkSave(`${fileSafe(h.address)} final report.docx`, data);
  say(saved ? 'ok' : 'warn', saved ? '<b>Saved</b>Your final report is in your downloads.' : '<b>That didn\'t save</b>Open the portal in a web browser and try again.');
}
