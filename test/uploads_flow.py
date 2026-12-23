# Every upload gets immediate feedback: a receipt per file (Received → Reviewing → Reviewed), which house it went to,
# the high-level results, a house picker when it can't tell, and "Ask about this" leading into the chat.
import pathlib, base64
from playwright.sync_api import sync_playwright
HTML = (pathlib.Path(__file__).resolve().parent.parent / 'index.html').read_text()
CLASSIFY = ['{"kind":"disclosure","address":"12 Oak St, Souderton, PA"}', '{"kind":"inspection","address":""}']
READ = ['{"summary":"The seller reports a wet basement after heavy rain.","fields":{"address":"12 Oak St, Souderton, PA"},"items":[{"title":"Basement water","level":"big","what":"Water after storms.","costText":"$3,000 to $8,000"}],"next":[]}',
        '{"summary":"The roof is near the end of its life.","items":[{"title":"Roof","level":"big","what":"About 3 years left.","costText":"$9,000 to $14,000"},{"title":"GFCI outlets missing","level":"safety","what":"Kitchen outlets need GFCI."}],"next":[]}']
calls = {'c': 0, 'r': 0}
def route(r):
    u = r.request.url
    if u.endswith('/api/status'): return r.fulfill(json={'ai': True})
    if u.endswith('/api/ai'):
        b = r.request.post_data or ''
        if 'What kind of home-buying document' in b: i = calls['c']; calls['c'] += 1; return r.fulfill(json={'text': CLASSIFY[i]})
        if 'Read this' in b: i = calls['r']; calls['r'] += 1; return r.fulfill(json={'text': READ[i]})
        return r.fulfill(json={'text': 'Basement water often comes from gutters or grading; an inspector can say more.'})
    if u.startswith('https://app.test/'): return r.fulfill(body=HTML, content_type='text/html')
    return r.abort()
png = lambda n: {'name': n, 'mimeType': 'image/png', 'buffer': base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')}
checks = {}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*', route)
    pg.add_init_script("""if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');localStorage.setItem('keyday-account-v1',JSON.stringify({email:'a@b.c',signedIn:true,projects:[{id:'p1',name:'X'}],active:'p1',pass:{id:'m3',start:'2026-12-01',end:'2027-03-01'}}));localStorage.setItem('keystone-proto-v1:p1',JSON.stringify({v:2,onboarded:true,houses:[{id:'h1',address:'12 Oak St, Souderton, PA',price:400000,docs:[]},{id:'h2',address:'9 Elm Rd, Telford, PA',price:420000,docs:[]}],chat:[]}));}""")
    pg.goto('https://app.test/#docs'); pg.wait_for_timeout(1500)
    pg.set_input_files('#rd-file', files=[png('Seller disclosure.png'), png('Inspection.png')])
    first = pg.text_content('#rd-done') or ''
    checks['receipts appear right away'] = 'Seller disclosure.png' in first and 'Inspection.png' in first and ('Received' in first or 'Reviewing' in first)
    pg.wait_for_timeout(3000)
    t = pg.text_content('#rd-done') or ''
    checks['both reviewed'] = t.count('Reviewed') == 2
    checks['says which house'] = 'Added to 12 Oak St' in t
    checks['high-level results shown'] = 'wet basement' in t and 'Basement water' in t and 'Roof' in t and '$9,000 to $14,000' in t
    checks['asks which house when unsure'] = 'Which house is this about?' in t
    pg.click('[data-rdhouse="h2"][data-upl]'); pg.wait_for_timeout(400)
    t = pg.text_content('#rd-done') or ''
    checks['picker files it'] = 'Added to 9 Elm Rd' in t and pg.evaluate("KeydayDebug.S.houses.find(h=>h.id==='h2').docs.length") >= 1
    checks['disclosure saved to the house'] = pg.evaluate("KeydayDebug.S.houses.find(h=>h.id==='h1').docs.length") >= 1
    pg.click('[data-uplsee]'); pg.wait_for_timeout(300)
    checks['see everything opens the details'] = 'What to know' in (pg.text_content('#rd-out') or '')
    pg.locator('[data-uplask]').first.click(); pg.wait_for_timeout(1200)
    chat = pg.eval_on_selector_all('#chat .msg', 'els=>els.map(e=>e.textContent)')
    checks['ask about this opens the chat with a recap'] = len(chat) >= 2 and chat[0].startswith('📎') and 'Ask me anything' in chat[1]
    pg.fill('#ask-q', 'how bad is that'); pg.click('#ask-f button[type=submit]'); pg.wait_for_timeout(1200)
    checks['follow-up answered'] = 'gutters' in (pg.text_content('#chat') or '')
    checks['no script errors'] = not errs
    b.close()
for k, v in checks.items(): print(('PASS ' if v else 'FAIL ') + k)
print('UPLOADS PASS' if all(checks.values()) else 'UPLOADS FAIL'); raise SystemExit(0 if all(checks.values()) else 1)
