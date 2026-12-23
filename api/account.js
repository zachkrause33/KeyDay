// Accounts on the server (Supabase). The browser signs in with Supabase Auth (Google or an email link) and reads and
// writes its own project row directly; row-level security lets each person reach only their own rows.
// This function does the few things the browser must not do itself:
//   GET  /api/account            → the signed-in person's account row (pass, credits, email opt-in); creates it the first time
//   POST /api/account {op:'optin', optIn}  → save the "email me product news" choice
//   POST /api/account {op:'delete'}        → delete the person's sign-in and every row tied to it
// It also creates the two tables the first time it runs (idempotent), so no one has to paste SQL anywhere.
const { allow } = require('./_util.js');

const URL_ = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const ANON = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '';
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
const PG = process.env.POSTGRES_URL || process.env.POSTGRES_URL_NON_POOLING || '';

const SCHEMA = `
create table if not exists public.projects (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'My home purchase',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint projects_size check (pg_column_size(data) < 3000000)
);
alter table public.projects enable row level security;
create table if not exists public.accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  pass_id text,
  pass_start date,
  pass_end date,
  auto_renew boolean not null default false,
  credits_used integer not null default 0,
  credits_extra integer not null default 0,
  free_used jsonb not null default '{}'::jsonb,
  marketing_opt_in boolean not null default false,
  marketing_opt_in_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.accounts enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'projects' and policyname = 'own project') then
    create policy "own project" on public.projects for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'accounts' and policyname = 'own account read') then
    create policy "own account read" on public.accounts for select to authenticated using (auth.uid() = user_id);
  end if;
end $$;
grant select, insert, update, delete on public.projects to authenticated;
grant select on public.accounts to authenticated;
revoke all on public.projects from anon;
revoke all on public.accounts from anon;
`;

let schemaReady = null;
function ensureSchema() {
  if (schemaReady) return schemaReady;
  schemaReady = (async () => {
    if (!PG) throw new Error('no database connection string');
    const { Client } = require('pg');
    const conn = PG.replace(/([?&])sslmode=[^&]*&?/, '$1').replace(/[?&]$/, '');
    const c = new Client({ connectionString: conn, ssl: { rejectUnauthorized: false } });
    await c.connect();
    try { await c.query(SCHEMA); } finally { await c.end(); }
  })().catch(e => { schemaReady = null; throw e; });
  return schemaReady;
}

async function userFromToken(token) {
  const r = await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: ANON, Authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? u : null;
}
const rest = (path, init = {}) => fetch(`${URL_}/rest/v1/${path}`, { ...init,
  headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json', ...(init.headers || {}) } });

async function getAccount(user) {
  let r = await rest(`accounts?user_id=eq.${user.id}&select=*`);
  let rows = r.ok ? await r.json() : [];
  if (rows.length) return rows[0];
  r = await rest('accounts', { method: 'POST', headers: { Prefer: 'return=representation,resolution=ignore-duplicates' },
    body: JSON.stringify({ user_id: user.id, email: user.email || null }) });
  rows = r.ok ? await r.json() : [];
  if (rows.length) return rows[0];
  r = await rest(`accounts?user_id=eq.${user.id}&select=*`);
  rows = r.ok ? await r.json() : [];
  return rows[0] || null;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !ANON || !SERVICE) { res.status(503).json({ error: 'accounts_off', message: 'Accounts are not switched on yet.' }); return; }
  if (!allow(req, 'account', 300)) { res.status(429).json({ error: 'limit', message: 'Too many requests today. Try again tomorrow.' }); return; }
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) { res.status(401).json({ error: 'signed_out' }); return; }
  let user;
  try { user = await userFromToken(token); } catch (e) { user = null; }
  if (!user) { res.status(401).json({ error: 'signed_out' }); return; }
  try { await ensureSchema(); } catch (e) { res.status(500).json({ error: 'schema', message: 'The account database is not ready. Try again in a minute.' }); return; }

  const body = req.method === 'POST' ? (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) : {};
  try {
    if (req.method === 'GET') {
      const acct = await getAccount(user);
      res.status(200).json({ account: acct, email: user.email || '' });
      return;
    }
    if (req.method === 'POST' && body.op === 'optin') {
      await getAccount(user);
      const on = !!body.optIn;
      await rest(`accounts?user_id=eq.${user.id}`, { method: 'PATCH', body: JSON.stringify({ marketing_opt_in: on, marketing_opt_in_at: on ? new Date().toISOString() : null }) });
      res.status(200).json({ ok: true, optIn: on });
      return;
    }
    if (req.method === 'POST' && body.op === 'delete') {
      // Deleting the sign-in deletes the project and account rows with it (on delete cascade).
      const r = await fetch(`${URL_}/auth/v1/admin/users/${user.id}`, { method: 'DELETE', headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` } });
      if (!r.ok) { res.status(502).json({ error: 'delete_failed', message: 'We could not delete the account right now. Try again, or email us.' }); return; }
      res.status(200).json({ ok: true });
      return;
    }
    res.status(400).json({ error: 'bad_request' });
  } catch (e) {
    res.status(500).json({ error: 'server', message: 'Something went wrong. Try again in a minute.' });
  }
};
module.exports.SCHEMA = SCHEMA;
