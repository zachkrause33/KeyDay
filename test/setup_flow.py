# Setup walks questions → money → selling (only when selling) → home; the free calculators live in My file → Your numbers,
# the sale money flows into every house on its own, and the portal's Monthly payment calculator uses the saved numbers.
import pathlib
from playwright.sync_api import sync_playwright
HTML = (pathlib.Path(__file__).resolve().parent.parent / 'index.html').read_text()
def route(r):
    u = r.request.url
    if u.endswith('/api/status'): return r.fulfill(json={})
    if u.startswith('https://app.test/'): return r.fulfill(body=HTML, content_type='text/html')
    return r.abort()
checks = {}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1200, 'height': 900}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*', route)
    pg.add_init_script("""if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');localStorage.setItem('keyday-account-v1',JSON.stringify({email:'a@b.c',signedIn:true,projects:[{id:'p1',name:'X'}],active:'p1'}));}""")
    pg.goto('https://app.test/#home'); pg.wait_for_timeout(1200)
    for sel in ['[data-ob="first"][data-val="no"]', '[data-ob="sell"][data-val="yes"]', '[data-ob="stage"][data-val="search"]']: pg.click(sel); pg.wait_for_timeout(150)
    pg.click('#ob-go'); pg.wait_for_timeout(500)
    checks['money is step 2 of 3'] = 'Step 2 of 3' in pg.text_content('#view')
    checks['stage tasks before search marked done'] = pg.evaluate("Object.keys(KeydayDebug.S.done).length") > 0
    pg.fill('[data-n="income"]', '120000'); pg.keyboard.press('Tab'); pg.fill('[data-n="cash"]', '40000'); pg.keyboard.press('Tab'); pg.wait_for_timeout(300)
    pg.click('button.btn[data-setupdone]'); pg.wait_for_timeout(500)
    checks['selling is step 3 of 3'] = 'Step 3 of 3' in pg.text_content('#view')
    pg.fill('[data-s="value"]', '450000'); pg.keyboard.press('Tab'); pg.wait_for_timeout(300)
    pg.fill('[data-s="balance"]', '200000'); pg.keyboard.press('Tab'); pg.wait_for_timeout(400)
    sn = pg.evaluate("KeydayDebug.S.nums.saleNet")
    checks['sale money flows in by itself'] = bool(sn) and 200000 < sn < 250000
    checks['cash for buying includes the sale'] = pg.evaluate("KeydayDebug.fn.usableCash()") == 40000 + sn
    pg.click('button.btn[data-setupdone]'); pg.wait_for_timeout(500)
    checks['setup ends at home'] = pg.evaluate("KeydayDebug.fn.view()") == 'home' and pg.evaluate("!KeydayDebug.S.setup")
    pg.evaluate("KeydayDebug.fn.go('file')"); pg.wait_for_timeout(400)
    t = pg.text_content('#view')
    checks['My file shows Your numbers'] = all(x in t for x in ['Your numbers', 'What you can afford', 'Monthly payment', 'Selling your home', 'Home price trends'])
    pg.click('[data-go="calc"]'); pg.wait_for_timeout(300)
    pg.fill('[data-calc="price"]', '400000'); pg.keyboard.press('Tab'); pg.wait_for_timeout(400)
    out = pg.text_content('#calc-out')
    same = pg.evaluate("Math.round(KeydayDebug.fn.houseCost({id:'x',address:'',price:400000,hoa:0,offer:{},docs:[],repairs:[]}).monthly.total) === Math.round(KeydayDebug.fn.calcResult().c.monthly.total)")
    checks['payment calculator matches a house at that price'] = same and 'Cash to close' in out
    pg.evaluate("KeydayDebug.fn.go('file')"); pg.wait_for_timeout(300)
    checks['saved calculator figure shows in My file'] = '$400,000 →' in pg.text_content('#view')
    pg.click('[data-go="selling"]'); pg.wait_for_timeout(300); pg.uncheck('[data-sellon]'); pg.wait_for_timeout(400)
    checks['turning the sale off removes it from cash'] = pg.evaluate("KeydayDebug.fn.usableCash()") == 40000
    pg.check('[data-sellon]'); pg.wait_for_timeout(300)
    # a buyer who isn't selling: money is the last step, with a skip
    ctx = b.new_context(); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*', route)
    pg.add_init_script("localStorage.setItem('keyday-account-v1',JSON.stringify({email:'a@b.c',signedIn:true,projects:[{id:'p1',name:'X'}],active:'p1'}))")
    pg.goto('https://app.test/#home'); pg.wait_for_timeout(1000)
    for sel in ['[data-ob="first"][data-val="yes"]', '[data-ob="stage"][data-val="ready"]']: pg.click(sel); pg.wait_for_timeout(150)
    pg.click('#ob-go'); pg.wait_for_timeout(400)
    checks['non-sellers have 2 steps with a skip'] = 'Step 2 of 2' in pg.text_content('#view') and 'Skip for now' in pg.text_content('#view')
    pg.click('button.term[data-setupdone]'); pg.wait_for_timeout(400)
    checks['skip goes home'] = pg.evaluate("KeydayDebug.fn.view()") == 'home'
    checks['no script errors'] = not errs
    b.close()
for k, v in checks.items(): print(('PASS ' if v else 'FAIL ') + k)
print('SETUP PASS' if all(checks.values()) else 'SETUP FAIL'); raise SystemExit(0 if all(checks.values()) else 1)
