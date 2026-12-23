# Ask on keystimate.app: the site's AI helper returns plain text. The answer must show, be saved, and count once;
# a blank answer from the old bug is removed and its free question given back.
import pathlib
from playwright.sync_api import sync_playwright
HTML = (pathlib.Path(__file__).resolve().parent.parent / 'index.html').read_text()
def route(r):
    u = r.request.url
    if u.endswith('/api/status'): return r.fulfill(json={'ai': True})
    if u.endswith('/api/ai'): return r.fulfill(json={'text': 'Common surprise fees include title search, settlement and recording fees.'})
    if u.startswith('https://app.test/'): return r.fulfill(body=HTML, content_type='text/html')
    return r.abort()
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*', route)
    pg.add_init_script("""if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');localStorage.setItem('keyday-account-v1',JSON.stringify({email:'a@b.c',signedIn:true,projects:[{id:'p1',name:'X'}],active:'p1',ai:{credits:0,free:{question:1}}}));localStorage.setItem('keystone-proto-v1:p1',JSON.stringify({v:2,onboarded:true,houses:[],chat:[{role:'user',content:'old q'},{role:'assistant'}]}));}""")
    pg.goto('https://app.test/#ask'); pg.wait_for_timeout(1500)
    refunded = pg.evaluate("KeydayDebug.A.ai.free.question") == 0
    pg.fill('#ask-q', 'what are hidden fees in settlement'); pg.click('#ask-f button[type=submit], #ask-f .btn'); pg.wait_for_timeout(1500)
    shown = pg.eval_on_selector_all('#chat .msg.a', 'els=>els.map(e=>e.textContent)')
    counted = pg.evaluate("KeydayDebug.A.ai.free.question") == 1
    ok = refunded and shown == ['Common surprise fees include title search, settlement and recording fees.'] and counted and not errs
    print('blank answer refunded', refunded, '| answer shown', bool(shown), '| counted once', counted, '| errors', errs)
    print('ASK PASS' if ok else 'ASK FAIL'); b.close()
    raise SystemExit(0 if ok else 1)
