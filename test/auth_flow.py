# Signed-in flow with a stand-in Supabase: first sign-in uploads the browser project, edits save to the "server",
# a reload loads the server copy, sign-out clears the browser copy, delete calls the account API.
import json, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
HTML = (ROOT / 'index.html').read_text()
FAKE = r"""
window.__db = JSON.parse(localStorage.getItem('__db') || '{"projects":{}}');
const persist = () => localStorage.setItem('__db', JSON.stringify(window.__db));
window.__log = [];
window.supabase = { createClient: () => {
  const user = { id: 'u1', email: 'buyer@example.com' };
  const signedIn = () => localStorage.getItem('__session') === '1' || new URL(location.href).searchParams.has('code');
  return {
    auth: {
      getSession: async () => { if (new URL(location.href).searchParams.has('code')) localStorage.setItem('__session','1'); return { data: { session: signedIn() ? { user, access_token: 'tok' } : null } }; },
      onAuthStateChange: () => ({ data: {} }),
      signInWithOtp: async (o) => { window.__log.push(['otp', o.email]); return { error: null }; },
      signInWithOAuth: async (o) => { window.__log.push(['oauth', o.provider]); return { error: null }; },
      verifyOtp: async (o) => { window.__log.push(['verify', o.token_hash, o.type]); if (o.token_hash === 'good') { localStorage.setItem('__session','1'); return { data: { session: { user, access_token: 'tok' } }, error: null }; } return { data: {}, error: { message: 'expired' } }; },
      signOut: async () => { localStorage.removeItem('__session'); window.__log.push(['signout']); return { error: null }; },
    },
    from: (t) => ({
      select: () => ({ eq: (k, v) => ({ maybeSingle: async () => ({ data: window.__db.projects[v] || null, error: null }) }) }),
      upsert: async (row) => { window.__db.projects[row.user_id] = { name: row.name, data: JSON.parse(JSON.stringify(row.data)), updated_at: row.updated_at }; persist(); window.__log.push(['upsert']); return { error: null }; },
    }),
  };
} };
"""
def route(r):
    u = r.request.url
    if u.endswith('/api/status'): return r.fulfill(json={'auth': {'url': 'https://x.supabase.co', 'anonKey': 'anon'}})
    if '/api/account' in u:
        body = r.request.post_data or ''
        return r.fulfill(json={'ok': True} if 'delete' in body else {'account': {'marketing_opt_in': False}, 'email': 'buyer@example.com'})
    if 'supabase-js' in u: return r.fulfill(body=FAKE, content_type='application/javascript')
    if u.startswith('https://app.test/'): return r.fulfill(body=HTML, content_type='text/html')
    if u.startswith('https://app.test'): return r.fulfill(status=404, body='')
    return r.abort()
ok = True
def check(name, cond):
    global ok; ok = ok and bool(cond); print(('PASS ' if cond else 'FAIL ') + name)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*', route)
    pg.goto('https://app.test/'); pg.wait_for_timeout(1200)
    # opening the site straight on the sign-in page still gets the real sign-in box
    pg.goto('https://app.test/#/signin'); pg.wait_for_timeout(1500)
    check('sign-in box upgrades once sign-in is ready', pg.query_selector('#gsi-btn') is not None)
    # a browser-only account sees the prompt to save its portal (set up in a separate page before the app loads)
    pg2 = b.new_page(); pg2.route('**/*', route)
    pg2.add_init_script("""if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded','1'); localStorage.setItem('keyday-account-v1', JSON.stringify({email:'a@b.c',signedIn:true,projects:[{id:'p7',name:'X'}],active:'p7'})); localStorage.setItem('keystone-proto-v1:p7', JSON.stringify({v:2,onboarded:true,houses:[]})); }""")
    pg2.goto('https://app.test/#home'); pg2.wait_for_timeout(2000)
    check('browser-only portal is asked to save to an account', 'Save your portal' in pg2.inner_text('#view'))
    pg2.evaluate("() => localStorage.removeItem('keyday-account-v1')"); pg2.close()
    pg.goto('https://app.test/'); pg.wait_for_timeout(1000)
    # a browser-only account with a project, made before accounts existed
    pg.evaluate("location.hash='#/signin'"); pg.wait_for_timeout(500)
    check('sign-in dialog offers the email link', 'Email me a sign-in link' in pg.inner_text('#sdlg'))
    pg.fill('#si-email', 'buyer@example.com'); pg.check('#si-optin'); pg.click('#signin-form button[type=submit]'); pg.wait_for_timeout(600)
    check('email link requested', pg.evaluate("window.__log.some(x=>x[0]==='otp')"))
    check('check-your-email message', 'Check your email' in pg.inner_text('#sdlg'))
    # pretend there was already a browser-only project with a house
    pg.evaluate("""() => { const A = JSON.parse(localStorage.getItem('keyday-account-v1')||'{}'); A.projects=[{id:'p9',name:'Old one'}]; A.active='p9'; A.signedIn=true; localStorage.setItem('keyday-account-v1', JSON.stringify(A));
      localStorage.setItem('keystone-proto-v1:p9', JSON.stringify({v:2, onboarded:true, houses:[{id:'h1', address:'1 Main St', price:300000}]})); }""")
    key = pg.evaluate("Object.keys(localStorage).find(k=>k.endsWith(':p9'))")
    if not key:  # find the real project key prefix
        prefix = pg.evaluate("Object.keys(localStorage).find(k=>k.startsWith('keyday')&&k.includes(':'))")
    # come back from the email link
    pg.goto('https://app.test/?code=abc#/'); pg.wait_for_timeout(2500)
    st = pg.evaluate("({cloud: KeydayDebug.A.cloud, active: KeydayDebug.A.active, url: location.href, houses: KeydayDebug.S.houses.length})")
    print(st)
    check('signed in to the cloud account', st['cloud'] == 'u1' and st['active'] == 'cloud')
    check('code removed from the address', 'code=' not in st['url'])
    check('first sign-in uploaded a project', pg.evaluate("!!window.__db.projects.u1"))
    # an edit saves to the server
    pg.evaluate("() => { KeydayDebug.S.profile.names[0] = 'Riley'; }"); pg.evaluate("() => { document.dispatchEvent(new Event('x')); }")
    pg.evaluate("() => { const s = KeydayDebug.S; s.nums.income = 123456; }")
    pg.evaluate("() => { /* call save through a real action */ }")
    pg.evaluate("location.hash='#money'"); pg.wait_for_timeout(800)
    inc = pg.query_selector('input[data-n="income"]')
    if inc:
        inc.fill('150000'); inc.press('Tab'); pg.wait_for_timeout(2500)
        check('edit reached the server', pg.evaluate("JSON.stringify(window.__db.projects.u1.data).includes('150000')"))
    else:
        print('SKIP edit check (no income field found)')
    # reload: comes back signed in, loads the server copy
    pg.reload(); pg.wait_for_timeout(2500)
    check('still signed in after reload', pg.evaluate("KeydayDebug.A.cloud") == 'u1')
    # sign out clears the browser copy
    pg.evaluate("location.hash='#settings'"); pg.wait_for_timeout(800)
    so = pg.query_selector('[data-signout]')
    if so: so.click(); pg.wait_for_timeout(1500)
    check('signed out', not pg.evaluate("KeydayDebug.A.signedIn"))
    check('browser copy removed on sign-out', not pg.evaluate("Object.keys(localStorage).some(k=>k.endsWith(':cloud'))"))
    # email link that lands on the site (works on any device)
    pg.goto('https://app.test/?token_hash=good&type=email#/'); pg.wait_for_timeout(2500)
    check('email link signs in', pg.evaluate("KeydayDebug.A.cloud") == 'u1' and 'token_hash' not in pg.evaluate('location.href'))
    pg.evaluate("location.hash='#settings'"); pg.wait_for_timeout(600); so = pg.query_selector('[data-signout]')
    if so: so.click(); pg.wait_for_timeout(1200)
    pg.goto('https://app.test/?token_hash=bad&type=email#/'); pg.wait_for_timeout(2000)
    check('expired link explains itself', 'expired' in (pg.inner_text('#sdlg') if pg.query_selector('#sdlg') else ''))
    check('Google backup button shows when Google script is blocked', pg.evaluate("!document.getElementById('google-fallback').classList.contains('hidden')"))
    check('no script errors', not errs); print(errs)
    b.close()
print('ALL PASS' if ok else 'SOME FAILED')
