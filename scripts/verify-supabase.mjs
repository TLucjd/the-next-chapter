import { readFileSync, existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';

function loadEnvLocal() {
  if (!existsSync('.env.local')) return;
  const content = readFileSync('.env.local', 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvLocal();

const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const anonKey = (
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  ''
).trim();
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(x => x.trim()).filter(Boolean);

const missing = [];
if (!url || url.includes('YOUR_PROJECT')) missing.push('SUPABASE_URL');
if (!anonKey) missing.push('SUPABASE_ANON_KEY');
if (!serviceKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
if (!adminEmails.length) missing.push('ADMIN_EMAILS');

if (missing.length) {
  console.error(`Supabase credentials missing in environment / .env.local: ${missing.join(', ')}`);
  process.exit(1);
}

async function rest(path, key, method = 'GET', body) {
  return fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

// 1. Verify service_role access & schema tables first
for (const table of ['guests', 'event_settings', 'invitation_events', 'invite_limits']) {
  const res = await rest(`${table}?select=*&limit=1`, serviceKey);
  if (res.status === 404) {
    console.error(`Table public.${table} not found (404). Please run schema.sql in Supabase SQL Editor first.`);
    process.exit(1);
  }
  assert.equal(res.status, 200, `Expected service_role select on ${table} to succeed (200), got ${res.status}.`);
}
const settingsRes = await rest('event_settings?id=eq.1&select=id,date', serviceKey);
const settings = await settingsRes.json();
assert.ok(Array.isArray(settings) && settings.length === 1, 'Expected event_settings row id=1 to exist.');

// 2. Verify RLS & privilege revocation for anon client (now that tables exist)
for (const table of ['guests', 'event_settings', 'invitation_events', 'invite_limits']) {
  const res = await rest(`${table}?select=*&limit=1`, anonKey);
  assert.ok([401, 403, 404].includes(res.status), `Expected anon access to ${table} to be denied, got ${res.status}`);
}
const anonRpc = await rest('rpc/consume_invite_limit', anonKey, 'POST', { p_token: randomUUID() });
assert.ok([401, 403, 404].includes(anonRpc.status), `Expected anon RPC access to be denied, got ${anonRpc.status}`);

console.log('Supabase connection, schema tables, and anon RLS deny checks passed.');

// 3. Optional end-to-end HTTP verification against running app if BASE_URL + ADMIN_TEST_EMAIL + ADMIN_TEST_PASSWORD are set
const baseUrl = process.env.BASE_URL?.trim().replace(/\/+$/, '');
const adminEmail = process.env.ADMIN_TEST_EMAIL?.trim();
const adminPassword = process.env.ADMIN_TEST_PASSWORD;

if (baseUrl && adminEmail && adminPassword) {
  const unauthAdmin = await fetch(`${baseUrl}/api/admin`);
  assert.equal(unauthAdmin.status, 401, 'Unauthenticated GET /api/admin must return 401');

  const unauthEvent = await fetch(`${baseUrl}/api/event`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ date: '2026-12-20' }),
  });
  assert.equal(unauthEvent.status, 401, 'Unauthenticated PUT /api/event must return 401');

  const loginRes = await fetch(`${baseUrl}/api/admin/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: adminEmail, password: adminPassword }),
  });
  assert.equal(loginRes.status, 200, `Admin login failed with ${loginRes.status}`);
  const cookies = loginRes.headers.getSetCookie?.() || [];
  const cookieHeader = cookies.map(c => c.split(';')[0]).join('; ');
  assert.ok(cookieHeader.includes('chapter_admin_at='), 'Expected HttpOnly chapter_admin_at cookie');

  const createRes = await fetch(`${baseUrl}/api/admin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
    body: JSON.stringify({ action: 'create', name: 'Integration Test Guest', category: 'friend', salutation: 'Test' }),
  });
  assert.equal(createRes.status, 200, 'Admin guest creation failed');
  const created = await createRes.json();
  let activeToken = created.token;
  assert.ok(activeToken, 'Expected generated UUID token');

  try {
    const inviteGet = await fetch(`${baseUrl}/api/invite?token=${encodeURIComponent(activeToken)}`);
    assert.equal(inviteGet.status, 200, 'Guest GET /api/invite failed');
    const inviteData = await inviteGet.json();
    assert.equal(inviteData.name, 'Integration Test Guest');
    assert.equal(inviteData.token, undefined, 'Public invite response must not expose token field');

    const openRes = await fetch(`${baseUrl}/api/invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: activeToken, action: 'open' }),
    });
    assert.equal(openRes.status, 200, 'Guest open tracking failed');

    const rsvpRes = await fetch(`${baseUrl}/api/invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: activeToken, action: 'rsvp', status: 'yes', wish: 'Automated test wish' }),
    });
    assert.equal(rsvpRes.status, 200, 'Guest RSVP failed');

    const persistedGet = await fetch(`${baseUrl}/api/invite?token=${encodeURIComponent(activeToken)}`);
    const persisted = await persistedGet.json();
    assert.equal(persisted.status, 'yes');
    assert.equal(persisted.wish, 'Automated test wish');

    const regenRes = await fetch(`${baseUrl}/api/admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ action: 'update', token: activeToken, regenerate: true }),
    });
    assert.equal(regenRes.status, 200, 'Token regeneration failed (check ON UPDATE CASCADE)');
    const regenerated = await regenRes.json();
    const oldToken = activeToken;
    activeToken = regenerated.token;
    assert.notEqual(activeToken, oldToken, 'Expected new UUID token after regeneration');

    const oldInvite = await fetch(`${baseUrl}/api/invite?token=${encodeURIComponent(oldToken)}`);
    assert.equal(oldInvite.status, 404, 'Old regenerated token must return 404');

    const revokeRes = await fetch(`${baseUrl}/api/admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ action: 'update', token: activeToken, revoked: true }),
    });
    assert.equal(revokeRes.status, 200);
    const revokedInvite = await fetch(`${baseUrl}/api/invite?token=${encodeURIComponent(activeToken)}`);
    assert.equal(revokedInvite.status, 404, 'Revoked token must return 404');

    console.log('End-to-end HTTP admin + guest + tracking + RSVP + regeneration + revocation verification passed.');
  } finally {
    await rest(`guests?token=eq.${encodeURIComponent(activeToken)}`, serviceKey, 'DELETE');
  }
} else {
  console.log('Skipped live HTTP workflow checks (set BASE_URL, ADMIN_TEST_EMAIL, ADMIN_TEST_PASSWORD to run them).');
}
