# Ask on keystimate.app: the site's AI helper returns plain text. The answer must show, be saved, and count once;
# a blank answer from the old bug is removed and its free question given back.
import pathlib
from playwright.sync_api import sync_playwright
HTML = (pathlib.Path(__file__).resolve().parent.parent / 'index.html').read_text()
def route(r):
    u = r.request.url
    if u.endswith('/api/status'): return r.fulfill(json={'ai': True})
    if u.endswith('/api/ai'):
        body = r.request.post_data or ''
        if 'What kind of home-buying document' in body: return r.fulfill(json={'text': '{"kind":"inspection","address":""}'})
        if 'Read this' in body: return r.fulfill(json={'text': '{"summary":"The roof is near the end of its life.","items":[{"title":"Roof","level":"big","what":"About 3 years left.","costText":"$9,000 to $14,000","ask":"How old is the roof?"}],"next":[]}'})
        if 'documentJustAdded' in body and 'roof' in body.lower(): return r.fulfill(json={'text': 'A new roof is a planning estimate of $9,000 to $14,000.'})
        return r.fulfill(json={'text': 'Common surprise fees include title search, settlement and recording fees.'})
    if u.startswith('https://app.test/'): return r.fulfill(body=HTML, content_type='text/html')
    return r.abort()
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*', route)
    pg.add_init_script("""if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');localStorage.setItem('keyday-account-v1',JSON.stringify({email:'a@b.c',signedIn:true,projects:[{id:'p1',name:'X'}],active:'p1',ai:{credits:0,free:{question:1}}}));localStorage.setItem('keystone-proto-v1:p1',JSON.stringify({v:2,onboarded:true,houses:[],chat:[{role:'user',content:'old q'},{role:'assistant'}]}));}""")
    pg.goto('https://app.test/#ask'); pg.wait_for_timeout(1500)
    refunded = pg.evaluate("KeydayDebug.A.ai.free.question") == 0
    pg.fill('#ask-q', 'what are hidden fees in settlement'); pg.click('#ask-f button[type=submit]'); pg.wait_for_timeout(1500)
    shown = pg.eval_on_selector_all('#chat .msg.a', 'els=>els.map(e=>e.textContent)')
    counted = pg.evaluate("KeydayDebug.A.ai.free.question") == 1
    # paperclip: add a photo of a report with a question typed in; it's explained, filed, and the question is answered with it
    import base64
    png = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
    pg.fill('#ask-q', 'how much is a roof')
    pg.set_input_files('#ask-file', files=[{'name': 'Inspection.png', 'mimeType': 'image/png', 'buffer': png}]); pg.wait_for_timeout(2500)
    chat = pg.eval_on_selector_all('#chat .msg', 'els=>els.map(e=>e.textContent)')
    doc_ok = any('Inspection.png' in c for c in chat) and any('near the end of its life' in c for c in chat) and any('$9,000 to $14,000' in c and 'planning estimate' in c for c in chat)
    filed = pg.evaluate("!!KeydayDebug.S.docs.inspection")
    reads = pg.evaluate("KeydayDebug.A.ai.free.document || 0") == 1
    print('document explained and question answered', doc_ok, '| filed in Documents', filed, '| one document read used', reads)
    ok = doc_ok and filed and reads and refunded and shown == ['Common surprise fees include title search, settlement and recording fees.'] and counted and not errs
    print('blank answer refunded', refunded, '| answer shown', bool(shown), '| counted once', counted, '| errors', errs)
    print('ASK PASS' if ok else 'ASK FAIL'); b.close()
    raise SystemExit(0 if ok else 1)
