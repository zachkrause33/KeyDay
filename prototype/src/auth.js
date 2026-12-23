// ---------------- Real accounts (Supabase) ----------------
// On keystimate.app, sign-in is Google or a one-time email link, and the project is saved to the account's own row
// in the database (row-level security: each person reaches only their own row). The browser keeps a copy so the portal
// opens instantly and works through a short connection drop. Where the server isn't set up (the Claude artifact,
// a file opened from disk, tests), the old browser-only account keeps working unchanged.
const SB = { client: null, ready: null, user: null, on: false, timer: 0, pushing: null, dirty: false, err: '' };
const AFTER_LOGIN = 'keyday-after-login', OPTIN_KEY = 'keyday-optin', CLOUD = 'cloud';
const SB_LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js';
// Google's own sign-in button runs on keystimate.app, so Google shows our site, not the database's address.
// The client ID is public (every page with a Google button carries it). Redirect sign-in is the fallback.
const GOOGLE_CLIENT_ID = '661227952784-ahbskdus0ovi7q1l13u4uem66avrp4di.apps.googleusercontent.com';
const GSI_LIB = 'https://accounts.google.com/gsi/client';
let gsiReady = null;
const loadGsi = () => gsiReady || (gsiReady = new Promise((ok, no) => { if (window.google && google.accounts && google.accounts.id) return ok(); const s = document.createElement('script'); s.src = GSI_LIB; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s); }));
async function sha256hex(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
// Puts Google's button into the sign-in box. If Google's script can't load, the box keeps our own button (redirect sign-in).
async function mountGoogle() {
  const box = $('gsi-btn'); if (!box || !SB.on) return;
  try {
    await Promise.race([loadGsi(), new Promise((_, no) => setTimeout(no, 5000))]);
    const raw = crypto.getRandomValues(new Uint32Array(4)).join('-'), hashed = await sha256hex(raw);
    google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, nonce: hashed, ux_mode: 'popup', use_fedcm_for_button: true, auto_select: false, itp_support: true,
      callback: resp => googleCredential(resp, raw) });
    const w = Math.min(400, Math.max(220, box.clientWidth || 320));
    google.accounts.id.renderButton(box, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', logo_alignment: 'center', width: w });
  } catch (e) { box.classList.add('hidden'); const fb = $('google-fallback'); if (fb) fb.classList.remove('hidden'); }
}
async function googleCredential(resp, raw) {
  const o = $('si-optin'), optIn = !!(o && o.checked);
  try { if (optIn) sessionStorage.setItem(OPTIN_KEY, '1'); } catch (e) {}
  const c = await sbLoad(); if (!c || !resp || !resp.credential) { signInDlg('Google sign-in didn\'t go through. Please try again.'); return; }
  const { data, error } = await c.auth.signInWithIdToken({ provider: 'google', token: resp.credential, nonce: raw });
  if (error || !data || !data.user) { signInDlg('Google sign-in didn\'t go through. Please try again, or use the email link.'); return; }
  await cloudSignedIn(data.user, true);
}

function sbLoad() {
  if (SB.ready) return SB.ready;
  SB.ready = (async () => {
    if (!ON_SITE) return null;
    const st = await getApi();
    if (!st || !st.auth) return null;
    if (!window.supabase) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = SB_LIB; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    SB.client = window.supabase.createClient(st.auth.url, st.auth.anonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'keystimate-auth' } });
    SB.on = true;
    return SB.client;
  })().catch(() => null);
  return SB.ready;
}
const sbToken = async () => { const c = await sbLoad(); if (!c) return ''; const { data } = await c.auth.getSession(); return (data && data.session && data.session.access_token) || ''; };
async function acctApi(method, body) {
  const t = await sbToken(); if (!t) throw new Error('signed_out');
  const r = await fetch('/api/account', { method, headers: { Authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.message || 'account'); e.code = j.error; throw e; }
  return j;
}

// Called once at start. Finishes a Google or email-link sign-in that just came back, or refreshes a saved one.
async function authBoot() {
  const c = await sbLoad(); if (!c) return;
  // The sign-in box may have opened before sign-in was ready: redraw it as the real one.
  if ($('signin-form') && !$('gsi-btn') && $('sdlg') && $('sdlg').open) signInDlg();
  if (mode === 'site' || mode === 'portal') rerender();
  const u = new URL(location.href), th = u.searchParams.get('token_hash'), back = !!th || u.searchParams.has('code') || u.searchParams.has('error_description');
  let session = null, err = '';
  if (th) {
    // An email sign-in link. It works on any device, because the one-time code is in the link itself.
    try { const { data, error } = await c.auth.verifyOtp({ token_hash: th, type: u.searchParams.get('type') || 'email' }); session = data && data.session; if (error) err = error.message; } catch (e) { err = 'sign-in'; }
  } else {
    try { const { data, error } = await c.auth.getSession(); session = data && data.session; if (error) err = error.message; } catch (e) { err = 'sign-in'; }
  }
  if (back) {
    if (!err) err = u.searchParams.get('error_description') || '';
    ['code', 'error', 'error_code', 'error_description', 'state', 'token_hash', 'type'].forEach(k => u.searchParams.delete(k));
    history.replaceState(null, '', u.pathname + (u.search || '') + (location.hash || ''));
  }
  c.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_OUT' && A.cloud) localSignOut(); if (s && s.user) SB.user = s.user; });
  if (session) { await cloudSignedIn(session.user, back); return; }
  if (A.cloud) localSignOut(); // the saved sign-in ended (signed out elsewhere or expired)
  if (back) { mode === 'site' || siteGo(''); signInDlg(err ? 'That sign-in link didn\'t work. It may have expired or been used already. Send a new one below.' : ''); }
}

async function cloudSignedIn(user, fresh) {
  SB.user = user;
  const before = A.active && A.active !== CLOUD ? A.projects.find(p => p.id === A.active) : null; // a browser-only project, if any
  A.email = user.email || A.email; A.signedIn = true; A.cloud = user.id;
  // The account call comes first: the first time anyone signs in it also sets up the database tables.
  try {
    const j = await acctApi('GET'), a = j.account || {};
    if (a.pass_id && a.pass_end && a.pass_end >= todayISO()) A.pass = { id: a.pass_id, start: a.pass_start, autoRenew: !!a.auto_renew };
    A.optIn = !!a.marketing_opt_in;
    let want = null; try { want = sessionStorage.getItem(OPTIN_KEY); sessionStorage.removeItem(OPTIN_KEY); } catch (e) {}
    if (want === '1' && !A.optIn) acctApi('POST', { op: 'optin', optIn: true }).then(() => { A.optIn = true; saveAcct(); }).catch(() => {});
  } catch (e) {}
  let row = null, failed = false;
  try { const { data, error } = await SB.client.from('projects').select('name,data,updated_at').eq('user_id', user.id).maybeSingle(); if (error) failed = true; row = data; } catch (e) { failed = true; }
  if (row) {
    const local = A.active === CLOUD ? S : null, localAt = local && local._savedAt || '';
    if (!local || !localAt || row.updated_at > localAt) { S = normalize(row.data); S._savedAt = row.updated_at; }
    else cloudQueue(); // this device has newer changes than the server: send them
    A.projects = [{ id: CLOUD, name: row.name || 'My home purchase' }];
  } else if (!failed) {
    // First sign-in: bring this browser's project along if there is one, otherwise start fresh with the free-tool numbers.
    const mine = before ? loadProject(before.id) : null;
    S = mine && mine.onboarded ? mine : (A.active === CLOUD ? S : normalize(null));
    if (!(mine && mine.onboarded) && A.active !== CLOUD && hasFree()) applyFree(S);
    A.projects = [{ id: CLOUD, name: (before && before.name) || 'My home purchase' }];
    SB.dirty = true; cloudPush();
  } else if (A.active !== CLOUD) {
    // Couldn't reach the database: keep working from this browser's copy and save to the server later.
    A.projects = [{ id: CLOUD, name: (before && before.name) || 'My home purchase' }];
    if (before) S = loadProject(before.id);
  }
  A.active = CLOUD; saveAcct(); saveLocal();
  if (fresh) {
    let after = 'home'; try { after = sessionStorage.getItem(AFTER_LOGIN) || 'home'; sessionStorage.removeItem(AFTER_LOGIN); } catch (e) {}
    sdlgClose(); applyTextSize(); go(GROUP[after] ? after : 'home');
  } else if (mode === 'portal') rerender();
}

// Saving: every save() also schedules a server save a moment later; leaving the page sends anything pending.
function saveLocal() { if (S.demo || !A.active) return; try { localStorage.setItem(projKey(A.active), JSON.stringify(S)); } catch (e) {} }
function cloudQueue() {
  if (!A.cloud || S.demo) return;
  SB.dirty = true; clearTimeout(SB.timer); SB.timer = setTimeout(cloudPush, 1500);
}
async function cloudPush() {
  clearTimeout(SB.timer);
  if (!A.cloud || !SB.client || S.demo || !SB.dirty) return;
  if (SB.pushing) { SB.timer = setTimeout(cloudPush, 800); return; }
  SB.dirty = false;
  const at = new Date().toISOString(), proj = A.projects.find(p => p.id === CLOUD);
  S._savedAt = at;
  SB.pushing = SB.client.from('projects').upsert({ user_id: A.cloud, name: (proj && proj.name) || 'My home purchase', data: S, updated_at: at }, { onConflict: 'user_id' })
    .then(({ error }) => { SB.err = error ? 'save' : ''; if (error) { SB.dirty = true; SB.timer = setTimeout(cloudPush, 15000); } else saveLocal(); })
    .catch(() => { SB.err = 'save'; SB.dirty = true; SB.timer = setTimeout(cloudPush, 15000); })
    .finally(() => { SB.pushing = null; });
  return SB.pushing;
}
window.addEventListener('pagehide', () => { if (SB.dirty) cloudPush(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && SB.dirty) cloudPush(); });

// Sign in, sign out, delete.
async function sbGoogle(optIn) {
  const c = await sbLoad(); if (!c) { startAccount(A.email); return; }
  try { sessionStorage.setItem(AFTER_LOGIN, 'home'); if (optIn) sessionStorage.setItem(OPTIN_KEY, '1'); } catch (e) {}
  const { error } = await c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/' } });
  if (error) signInDlg('Google sign-in isn\'t available right now. Try the email link instead.');
}
async function sbEmail(email, optIn) {
  const c = await sbLoad(); if (!c) { startAccount(email); return; }
  try { sessionStorage.setItem(AFTER_LOGIN, 'home'); if (optIn) sessionStorage.setItem(OPTIN_KEY, '1'); } catch (e) {}
  const btn = document.querySelector('#signin-form button[type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
  const { error } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + '/', shouldCreateUser: true } });
  if (error) {
    const many = /rate|too many|seconds/i.test(error.message || '');
    signInDlg(many ? 'Too many sign-in emails were sent just now. Wait a minute and try again.' : 'We couldn\'t send the sign-in email. Check the address, or continue with Google.');
    return;
  }
  sdlg(`<h3 style="font-size:22px;margin:0 0 6px">Check your email</h3><p style="margin:0 0 10px">We sent a sign-in link to <b>${esc(email)}</b>. Open it on any device and you'll land in your portal.</p>
  <p class="k" style="margin:0 0 14px">It can take a minute. If it isn't there, check spam or promotions.</p><div class="row" style="justify-content:flex-end"><button type="button" class="btn sm" data-sclose="1">Close</button></div>`);
}
function localSignOut() {
  clearTimeout(SB.timer); SB.dirty = false;
  try { localStorage.removeItem(projKey(CLOUD)); } catch (e) {}
  A = { email: '', paid: false, signedIn: false, paidOn: '', projects: [], active: '' }; saveAcct(); S = normalize(null);
  if (mode === 'portal') siteGo(''); else rerender();
}
async function sbSignOut() {
  if (SB.dirty) { try { await cloudPush(); } catch (e) {} }
  try { const c = await sbLoad(); if (c) await c.auth.signOut(); } catch (e) {}
  localSignOut(); siteGo('');
}
async function sbDelete() {
  try { await acctApi('POST', { op: 'delete' }); }
  catch (e) { openDlg('Not deleted yet', 'We couldn\'t delete your account', (e && e.message) || 'Try again in a minute.', '', ''); return; }
  try { const c = await sbLoad(); if (c) await c.auth.signOut({ scope: 'local' }); } catch (e) {}
  localSignOut(); siteGo('');
}
