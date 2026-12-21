// ---------------- Tour packet: a Word document or PowerPoint of your houses, for showings and drive-bys ----------------
const PK_LIBS = { pptx: 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js', docx: 'https://cdn.jsdelivr.net/npm/docx@9.0.2/build/index.umd.js' };
const pkLoading = {};
function pkLoad(k) {
  if ((k === 'pptx' && window.PptxGenJS) || (k === 'docx' && window.docx)) return Promise.resolve();
  if (!pkLoading[k]) pkLoading[k] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = PK_LIBS[k]; s.onload = res; s.onerror = () => { pkLoading[k] = null; rej(new Error('load')); }; document.head.appendChild(s); });
  return pkLoading[k];
}
function packetDlg(only) {
  const hs = S.houses;
  if (!hs.length) { openDlg('Tour packet', 'Add a house first', 'The tour packet lists the houses you\'re considering, so add at least one in Houses.', '', ''); return; }
  const on = h => only ? h.id === only : h.status !== 'passed';
  sdlg(`<form id="pk-form"><span class="sample-tag" style="background:var(--soft);color:var(--acc)">Tour packet</span><h3 style="font-size:22px;margin:8px 0 6px">Take your houses with you</h3>
  <p style="margin:0 0 14px">One page or slide per house with the price, monthly payment, cash to close, your ratings and notes, plus a checklist for the showing. Good for open houses, showings and driving by.</p>
  <fieldset class="pk-set"><legend>Houses</legend>${hs.map(h => `<label class="f chk"><input type="checkbox" class="cb" name="pk-h" value="${h.id}"${on(h) ? ' checked' : ''}>${esc(h.address || 'Untitled house')}<span class="k" style="margin-left:auto">${money(priceUsed(h))}</span></label>`).join('')}</fieldset>
  <fieldset class="pk-set"><legend>Format</legend><div class="pk-fmt">
   <label><input type="radio" name="pk-f" value="docx" checked><span><b>Word document</b><small>Best to print and write on</small></span></label>
   <label><input type="radio" name="pk-f" value="pptx"><span><b>PowerPoint</b><small>Best to flip through on a phone or share</small></span></label></div></fieldset>
  <label class="f chk"><input type="checkbox" class="cb" name="pk-c" checked>Include the showing checklist and space for notes</label>
  <div id="pk-msg" aria-live="polite"></div>
  <div class="row" style="justify-content:flex-end;margin-top:14px"><button type="button" class="btn" data-sclose="1">Cancel</button><button type="submit" class="btn pri" id="pk-go">Download</button></div></form>`);
}
function pkMsg(kind, text) { const m = $('pk-msg'); if (m) m.innerHTML = text ? `<div class="fd ${kind}" style="margin-top:12px"><span>${text}</span></div>` : ''; }
// Everything the packet shows for one house, worked out once for both formats.
function pkHouse(h, lo) {
  const c = houseCost(h), m = c.monthly, price = priceUsed(h), o = h.offer || {};
  const facts = [h.beds && h.beds + ' bed', h.baths && h.baths + ' bath', h.sqft && Number(h.sqft).toLocaleString('en-US') + ' sq ft', h.year && 'built ' + h.year].filter(Boolean).join(' · ');
  const key = [[o.price ? 'Your offer' : 'List price', money(price)]].concat(o.price && h.price && o.price !== h.price ? [['List price', money(h.price)]] : [])
    .concat([['Down payment', `${money(c.down)} (${pct(c.downRate)})`], ['Loan amount', money(c.loan)], ['Cash to close', money(c.cashToClose)]])
    .concat(h.sqft && price ? [['Price per sq ft', money(price / h.sqft)]] : []).concat(c.sellerCredit > 0 ? [['Seller credit', money(c.sellerCredit)]] : []);
  const month = [['Principal and interest', m.principalInterest], ['Property tax', m.propertyTax], ['Homeowners insurance', m.insurance], ['Mortgage insurance', m.pmi], ['HOA dues', m.hoa]].filter(x => x[1] > 0.5).map(([l, v]) => [l, money(v)]);
  const fit = lo && lo.price ? (price <= lo.price ? `Within your comfortable range (up to ${money(lo.price)})` : `${money(price - lo.price)} over your comfortable range (up to ${money(lo.price)})`) : '';
  const N = S.nums, left = N.takeHome ? N.takeHome - m.total - (N.debts || 0) - (N.spending || 0) - price * 0.01 / 12 : null;
  const notes = [];
  if (h.tour) notes.push('Toured ' + nice(h.tour));
  names().forEach((n, i) => { const r = (h.ratings || [])[i]; if (r) notes.push(`${n}'s rating: ${r} of 5`); });
  const cons = SHOWING.filter(([id]) => (h.showing || {})[id] === 'concern').map(x => x[1]);
  const flags = c.findings.filter(f => f.level !== 'info').map(f => f.title);
  const pc = prosCons(h), pros = pc.pros.slice(0, 3).map(x => x.t).join('; '), conl = pc.cons.slice(0, 3).map(x => x.t).join('; ');
  return { pros, conl, h, address: h.address || 'Untitled house', status: statusName(h.status), facts, total: money(m.total), price: money(price), cash: money(c.cashToClose), key, month, fit, left: left == null ? '' : money(left), notes, text: (h.notes || '').trim(), cons, flags, beds: [h.beds && h.beds + ' bd', h.baths && h.baths + ' ba'].filter(Boolean).join(' / ') || '—' };
}
async function pkSave(name, data) {
  let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dl = null; }
  if (!dl) { pkMsg('warn', '<b>Downloads aren\'t available here</b>Open the portal in a web browser to save the file.'); return false; }
  try { await dl.save({ filename: name, data }); return true; }
  catch (e) { if (e && e.code === 'declined') { pkMsg('info', 'Download canceled.'); return false; } pkMsg('warn', `<b>That didn't save</b>${e && e.code === 'host_unavailable' ? 'This app can\'t save files. Open the portal in a web browser to download it.' : 'Try again in a moment.'}`); return false; }
}
async function makePacket(f) {
  const ids = [...f.querySelectorAll('input[name=pk-h]:checked')].map(x => x.value), fmt = (f.querySelector('input[name=pk-f]:checked') || {}).value || 'docx', withList = f.querySelector('input[name=pk-c]').checked;
  if (!ids.length) { pkMsg('warn', 'Pick at least one house.'); return; }
  const btn = $('pk-go'); btn.disabled = true; btn.textContent = 'Building…'; pkMsg('', '');
  try {
    await pkLoad(fmt);
    const lo = S.nums.income && S.nums.cash != null ? afford([0.25, 0.36]) : null;
    const list = ids.map(id => S.houses.find(h => h.id === id)).filter(Boolean).map(h => pkHouse(h, lo));
    const meta = { title: 'Tour packet', project: S.demo ? 'Sample buyer' : projName(), date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }), who: names().join(' and '), withList };
    const name = `${fileSafe(meta.project)} tour packet ${todayISO()}.${fmt}`;
    const data = fmt === 'pptx' ? await packetPptx(list, meta) : await packetDocx(list, meta);
    if (await pkSave(name, data)) { sdlgClose(); openDlg('Saved', 'Tour packet saved', `${list.length} ${list.length === 1 ? 'house' : 'houses'} in a ${fmt === 'pptx' ? 'PowerPoint' : 'Word document'}. Every number in it is an estimate.`, '', ''); }
  } catch (e) {
    pkMsg('warn', '<b>Couldn\'t build the file</b>Check your connection and try again.');
  } finally { const b = $('pk-go'); if (b) { b.disabled = false; b.textContent = 'Download'; } }
}
const PK_NOTE = 'Estimates for planning only. Your lender sets your actual rate, costs and approval.';

// ----- Word -----
async function packetDocx(list, meta) {
  const D = window.docx, { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, HeadingLevel, BorderStyle, ShadingType, AlignmentType, Footer } = D;
  const G = '1E6B52', MUTE = '566059', LINE = 'D9D6CE';
  const p = (text, o) => new Paragraph({ spacing: { after: (o && o.after) != null ? o.after : 80 }, alignment: o && o.align, children: [new TextRun({ text, bold: o && o.bold, size: (o && o.size) || 22, color: (o && o.color) || '17201B', font: 'Arial' })] });
  const border = { style: BorderStyle.SINGLE, size: 4, color: LINE }, borders = { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border };
  const cell = (text, o) => new TableCell({ shading: o && o.head ? { type: ShadingType.CLEAR, fill: 'E6F0EB', color: 'auto' } : undefined, margins: { top: 60, bottom: 60, left: 100, right: 100 }, width: o && o.w ? { size: o.w, type: WidthType.PERCENTAGE } : undefined,
    children: [new Paragraph({ alignment: o && o.right ? AlignmentType.RIGHT : AlignmentType.LEFT, children: [new TextRun({ text: String(text), bold: !!(o && (o.head || o.bold)), size: 20, font: 'Arial', color: o && o.head ? G : '17201B' })] })] });
  const kvTable = rows => new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders, rows: rows.map(([l, v], i) => new TableRow({ children: [cell(l, { w: 60 }), cell(v, { w: 40, right: true, bold: i === -1 })] })) });
  const h2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 100 }, children: [new TextRun({ text: t, bold: true, size: 26, color: G, font: 'Arial' })] });
  const kids = [
    new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: meta.title, bold: true, size: 48, color: G, font: 'Arial' })] }),
    p(`${meta.project} · ${meta.date}`, { color: MUTE, size: 24 }),
    p(`${list.length} ${list.length === 1 ? 'house' : 'houses'}${meta.who ? ' · ' + meta.who : ''}`, { color: MUTE, after: 240 }),
    new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders, rows: [new TableRow({ tableHeader: true, children: ['House', 'Price', 'Monthly', 'Cash to close', 'Beds / baths', 'Status'].map((t, i) => cell(t, { head: true, right: i > 0 && i < 4, w: [32, 13, 13, 14, 13, 15][i] })) })]
      .concat(list.map(x => new TableRow({ children: [cell(x.address), cell(x.price, { right: true }), cell(x.total, { right: true, bold: true }), cell(x.cash, { right: true }), cell(x.beds), cell(x.status)] }))) }),
    new Paragraph({ spacing: { before: 160 }, children: [new TextRun({ text: PK_NOTE, size: 18, color: MUTE, font: 'Arial' })] })
  ];
  list.forEach(x => {
    kids.push(new Paragraph({ pageBreakBefore: true, spacing: { after: 40 }, children: [new TextRun({ text: x.address, bold: true, size: 36, font: 'Arial', color: '17201B' })] }));
    kids.push(p([x.status, x.facts].filter(Boolean).join(' · '), { color: MUTE, after: 160 }));
    kids.push(new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: x.total, bold: true, size: 44, color: G, font: 'Arial' }), new TextRun({ text: ' a month, all in', size: 24, color: MUTE, font: 'Arial' })] }));
    kids.push(p(`${x.price} price · ${x.cash} to close${x.fit ? ' · ' + x.fit : ''}`, { after: 120 }));
    const none2 = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, nb2 = { top: none2, bottom: none2, left: none2, right: none2, insideHorizontal: none2, insideVertical: none2 };
    const half = (title, rows, pad) => new TableCell({ borders: nb2, width: { size: 50, type: WidthType.PERCENTAGE }, margins: pad ? { left: 160 } : { right: 160 }, children: [h2(title), kvTable(rows)] });
    kids.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: nb2, rows: [new TableRow({ children: [half('Key numbers', x.key, false), half('Every month', x.month.concat([['Total', x.total]]).concat(x.left ? [['Left over after bills', x.left]] : []), true)] })] }));
    if (x.pros || x.conl) { kids.push(h2('Pros and cons')); if (x.pros) kids.push(p('Pros: ' + x.pros)); if (x.conl) kids.push(p('Cons: ' + x.conl, { color: '8A3F06' })); }
    if (x.notes.length || x.text || x.cons.length || x.flags.length) {
      kids.push(h2('Your notes'));
      if (x.notes.length) kids.push(p(x.notes.join(' · ')));
      if (x.text) kids.push(p(x.text));
      x.cons.forEach(n => kids.push(p('Concern: ' + n, { color: '8A3F06' })));
      x.flags.forEach(n => kids.push(p('Check with your lender: ' + n, { color: '8A3F06' })));
    }
    if (meta.withList) {
      kids.push(h2('At the showing'));
      const half = Math.ceil(SHOWING.length / 2), none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, nb = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
      kids.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: nb, rows: [new TableRow({ children: [SHOWING.slice(0, half), SHOWING.slice(half)].map(part => new TableCell({ borders: nb, width: { size: 50, type: WidthType.PERCENTAGE }, children: part.map(([, l]) => p('☐  ' + l, { after: 40, size: 20 })) })) })] }));
      kids.push(new Paragraph({ spacing: { before: 120, after: 60 }, children: [new TextRun({ text: 'Notes:', bold: true, size: 22, font: 'Arial' })] }));
      kids.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: { ...nb, insideHorizontal: border, bottom: border }, rows: [0, 1, 2].map(() => new TableRow({ height: { value: 420, rule: 'atLeast' }, children: [new TableCell({ borders: { top: none, left: none, right: none, bottom: border }, children: [new Paragraph({ children: [] })] })] })) }));
    }
  });
  const doc = new Document({ creator: '' + BRAND + '', title: `${meta.title}: ${meta.project}`, styles: { default: { document: { run: { font: 'Arial', size: 22 } } } },
    sections: [{ properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1008, bottom: 1008, left: 1080, right: 1080 } } }, footers: { default: new Footer({ children: [new Paragraph({ children: [new TextRun({ text: PK_NOTE, size: 16, color: MUTE, font: 'Arial' })] })] }) }, children: kids }] });
  return await Packer.toBlob(doc);
}

// ----- PowerPoint -----
async function packetPptx(list, meta) {
  const P = new window.PptxGenJS(); P.layout = 'LAYOUT_WIDE'; P.title = `${meta.title}: ${meta.project}`; P.company = '' + BRAND + '';
  const G = '1E6B52', BR = 'B07415', INK = '17201B', MUTE = '566059', BG = 'F6F5F1', LINE = 'D9D6CE', F = 'Arial';
  const foot = s => s.addText(PK_NOTE, { x: 0.5, y: 7.0, w: 12.3, h: 0.3, fontSize: 10, color: MUTE, fontFace: F });
  const kv = rows => rows.map(([l, v], i) => [{ text: l, options: { color: INK } }, { text: v, options: { align: 'right', bold: i === rows.length - 1 && l === 'Total', color: INK } }]);
  // Cover
  let s = P.addSlide(); s.background = { color: BG };
  s.addShape(P.ShapeType.rect, { x: 0, y: 0, w: 0.35, h: 7.5, fill: { color: G }, line: { color: G } });
  s.addText(meta.title, { x: 0.9, y: 2.2, w: 11, h: 1.2, fontSize: 54, bold: true, color: INK, fontFace: F });
  s.addText(`${meta.project} · ${meta.date}`, { x: 0.9, y: 3.4, w: 11, h: 0.6, fontSize: 22, color: G, fontFace: F });
  s.addText(`${list.length} ${list.length === 1 ? 'house' : 'houses'}${meta.who ? ' · ' + meta.who : ''}`, { x: 0.9, y: 4.0, w: 11, h: 0.5, fontSize: 18, color: MUTE, fontFace: F });
  foot(s);
  // Side by side
  s = P.addSlide(); s.background = { color: 'FFFFFF' };
  s.addText('Side by side', { x: 0.5, y: 0.35, w: 12.3, h: 0.7, fontSize: 30, bold: true, color: INK, fontFace: F });
  const head = ['House', 'Price', 'Monthly', 'Cash to close', 'Beds / baths', 'Status'].map((t, i) => ({ text: t, options: { bold: true, color: G, fill: { color: 'E6F0EB' }, align: i > 0 && i < 4 ? 'right' : 'left' } }));
  const rows = list.slice(0, 10).map(x => [x.address, { text: x.price, options: { align: 'right' } }, { text: x.total, options: { align: 'right', bold: true } }, { text: x.cash, options: { align: 'right' } }, x.beds, x.status]);
  s.addTable([head].concat(rows), { x: 0.5, y: 1.25, w: 12.3, colW: [3.9, 1.6, 1.6, 1.7, 1.6, 1.9], fontSize: 14, fontFace: F, color: INK, border: { type: 'solid', pt: 0.75, color: LINE }, rowH: 0.45, valign: 'middle' });
  if (list.length > 10) s.addText(`Showing 10 of ${list.length}. Each house has its own slide.`, { x: 0.5, y: 6.5, w: 12, h: 0.3, fontSize: 12, color: MUTE, fontFace: F });
  foot(s);
  // One slide per house
  list.forEach(x => {
    s = P.addSlide(); s.background = { color: 'FFFFFF' };
    s.addText(x.address, { x: 0.5, y: 0.3, w: 9.6, h: 0.7, fontSize: 30, bold: true, color: INK, fontFace: F, fit: 'shrink' });
    s.addText(x.status, { x: 10.6, y: 0.42, w: 2.2, h: 0.45, fontSize: 14, bold: true, color: BR, align: 'center', fill: { color: 'F6EBD7' }, fontFace: F });
    if (x.facts) s.addText(x.facts, { x: 0.5, y: 0.95, w: 12, h: 0.4, fontSize: 15, color: MUTE, fontFace: F });
    s.addText([{ text: x.total, options: { fontSize: 44, bold: true, color: G } }, { text: '  a month, all in', options: { fontSize: 18, color: MUTE } }], { x: 0.5, y: 1.45, w: 7, h: 0.85, fontFace: F, valign: 'middle' });
    if (x.fit) s.addText(x.fit, { x: 0.5, y: 2.25, w: 6.2, h: 0.4, fontSize: 14, color: x.fit.includes('over') ? '8A3F06' : G, fontFace: F });
    s.addTable(kv(x.key), { x: 0.5, y: 2.75, w: 6.0, colW: [3.6, 2.4], fontSize: 13, fontFace: F, border: { type: 'solid', pt: 0.75, color: LINE }, rowH: 0.36 });
    s.addText('Every month', { x: 6.9, y: 2.3, w: 5.9, h: 0.4, fontSize: 16, bold: true, color: G, fontFace: F });
    const mrows = x.month.concat([['Total', x.total]]).concat(x.left ? [['Left over after bills', x.left]] : []);
    s.addTable(kv(mrows), { x: 6.9, y: 2.75, w: 5.9, colW: [3.6, 2.3], fontSize: 13, fontFace: F, border: { type: 'solid', pt: 0.75, color: LINE }, rowH: 0.36 });
    const cut = t => t.length > 160 ? t.slice(0, 157) + '…' : t;
    const lines = [x.pros && 'Pros: ' + x.pros, x.conl && 'Cons: ' + x.conl, x.notes.join(' · ')].filter(Boolean).concat(x.text ? [cut(x.text)] : []).concat(x.cons.map(n => 'Concern: ' + n)).concat(x.flags.map(n => 'Check with your lender: ' + n)).slice(0, 6);
    const ny = 2.75 + Math.max(x.key.length, mrows.length) * 0.36 + 0.3;
    s.addText(lines.length ? lines.map(t => ({ text: t, options: { bullet: true, breakLine: true } })) : [{ text: 'Your notes:' }], { x: 0.5, y: ny, w: 12.3, h: 6.9 - ny, fontSize: 13, color: INK, fontFace: F, valign: 'top', fill: { color: BG }, margin: 8 });
    foot(s);
  });
  if (meta.withList) {
    s = P.addSlide(); s.background = { color: 'FFFFFF' };
    s.addText('At every showing', { x: 0.5, y: 0.35, w: 12.3, h: 0.7, fontSize: 30, bold: true, color: INK, fontFace: F });
    s.addText('What to look at while you\'re there. It doesn\'t replace an inspection.', { x: 0.5, y: 1.0, w: 12.3, h: 0.4, fontSize: 15, color: MUTE, fontFace: F });
    const half = Math.ceil(SHOWING.length / 2);
    [SHOWING.slice(0, half), SHOWING.slice(half)].forEach((part, i) => s.addText(part.map(([, l]) => ({ text: '☐  ' + l, options: { breakLine: true } })), { x: 0.5 + i * 6.3, y: 1.6, w: 6.0, h: 5.2, fontSize: 15, color: INK, fontFace: F, valign: 'top', paraSpaceAfter: 8 }));
    foot(s);
  }
  return await P.write({ outputType: 'arraybuffer' });
}
