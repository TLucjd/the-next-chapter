import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { db, getSupabaseConfig } from './db';
import { defaultEvent } from './event';

export const ADMIN_ACCESS_COOKIE = 'chapter_admin_at';
export const ADMIN_REFRESH_COOKIE = 'chapter_admin_rt';

export function configured() {
  const { url, serviceRoleKey } = getSupabaseConfig();
  return Boolean(url && serviceRoleKey);
}

export function adminEmails() {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map(x => x.trim().toLowerCase())
    .filter(Boolean);
}

export function authConfigured() {
  const { url, anonKey } = getSupabaseConfig();
  return Boolean(url && anonKey && adminEmails().length > 0);
}

export function isAdminEmail(email) {
  return typeof email === 'string' && adminEmails().includes(email.trim().toLowerCase());
}

export function validToken(token) {
  return typeof token === 'string' && /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(token);
}

export async function getGuest(token) {
  if (!validToken(token)) return null;
  const rows = await db(`guests?token=eq.${encodeURIComponent(token)}&select=*`);
  const guest = rows?.[0];
  if (!guest || guest.revoked_at || (guest.expires_at && Date.parse(guest.expires_at) < Date.now())) return null;
  return guest;
}

export function toPublicGuest(guest) {
  return {
    name: guest.name,
    category: guest.category,
    salutation: guest.salutation,
    message: guest.message,
    status: guest.status,
    wish: guest.wish,
  };
}

export function findAudioFile() {
  const candidates = ['music.mp3', 'music.m4a', 'music.ogg', 'music.wav', 'audio.mp3'];
  for (const file of candidates) {
    if (existsSync(join(process.cwd(), 'public', file))) return `/${file}`;
  }
  return '';
}

export async function getPublicEvent() {
  const localAudio = findAudioFile();
  if (!configured()) return { ...defaultEvent, audioUrl: localAudio, demo: true };
  try {
    const rows = await db('event_settings?id=eq.1&select=*');
    const row = rows?.[0];
    if (!row) return { ...defaultEvent, audioUrl: localAudio };
    const locationConfigured = Boolean(row.venue || row.address || row.map_url);
    return {
      date: row.date || defaultEvent.date,
      time: row.time?.slice(0, 5) || defaultEvent.time,
      venue: locationConfigured ? row.venue || '' : defaultEvent.venue,
      address: locationConfigured ? row.address || '' : defaultEvent.address,
      mapUrl: locationConfigured ? row.map_url || '' : defaultEvent.mapUrl,
      audioUrl: row.audio_url || localAudio,
    };
  } catch (cause) {
    console.error('Supabase event lookup failed', cause instanceof Error ? cause.message : 'unknown error');
    return { ...defaultEvent, audioUrl: localAudio, fallback: true };
  }
}

export function findCampusImage() {
  const candidates = [
    'fpt-quynhon.webp',
    'fpt-quynhon.jpg',
    'fpt-quynhon.jpeg',
    'fpt-quynhon.png',
    'campus.webp',
    'campus.jpg',
    'campus.png',
  ];
  for (const file of candidates) {
    if (existsSync(join(process.cwd(), 'public', file))) return `/${file}`;
  }
  return '';
}

export async function loadExperienceProps(invitationToken = '') {
  const initialEvent = await getPublicEvent();
  const campusImage = findCampusImage();
  if (!invitationToken) {
    return { initialEvent, initialGuest: null, initialError: '', campusImage };
  }
  if (!configured()) {
    return { initialEvent, initialGuest: null, initialError: 'Database chưa được cấu hình', campusImage };
  }
  try {
    const guest = await getGuest(invitationToken);
    if (!guest) {
      return { initialEvent, initialGuest: null, initialError: 'Thiệp mời không tồn tại hoặc đã hết hiệu lực', campusImage };
    }
    return { initialEvent, initialGuest: toPublicGuest(guest), initialError: '', campusImage };
  } catch {
    return { initialEvent, initialGuest: null, initialError: 'Không thể tải thiệp mời', campusImage };
  }
}

function parseCookieHeader(header) {
  const map = {};
  if (!header) return map;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index <= 0) continue;
    const key = part.slice(0, index).trim();
    const raw = part.slice(index + 1).trim();
    try {
      map[key] = decodeURIComponent(raw);
    } catch {
      map[key] = raw;
    }
  }
  return map;
}

async function verifySupabaseUser(accessToken) {
  const { url, anonKey } = getSupabaseConfig();
  if (!accessToken || !url || !anonKey) return null;
  const response = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  });
  if (!response.ok) return null;
  const user = await response.json();
  return isAdminEmail(user?.email) ? user : null;
}

async function refreshSupabaseSession(refreshToken) {
  const { url, anonKey } = getSupabaseConfig();
  if (!refreshToken || !url || !anonKey) return null;
  const response = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
    cache: 'no-store',
  });
  if (!response.ok) return null;
  const session = await response.json();
  if (!session?.access_token) return null;
  const user = session.user && isAdminEmail(session.user.email)
    ? session.user
    : await verifySupabaseUser(session.access_token);
  if (!user) return null;
  return { ...session, user };
}

export async function resolveAdminSession(req) {
  if (!configured() || !authConfigured()) return null;

  const bearer = req?.headers?.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (bearer) {
    const user = await verifySupabaseUser(bearer);
    return user ? { user, accessToken: bearer, refreshed: null } : null;
  }

  let accessToken = '';
  let refreshToken = '';
  if (req) {
    const parsed = parseCookieHeader(req.headers.get('cookie'));
    accessToken = parsed[ADMIN_ACCESS_COOKIE] || '';
    refreshToken = parsed[ADMIN_REFRESH_COOKIE] || '';
  } else {
    const store = await cookies();
    accessToken = store.get(ADMIN_ACCESS_COOKIE)?.value || '';
    refreshToken = store.get(ADMIN_REFRESH_COOKIE)?.value || '';
  }

  if (accessToken) {
    const user = await verifySupabaseUser(accessToken);
    if (user) return { user, accessToken, refreshed: null };
  }

  if (refreshToken) {
    const refreshed = await refreshSupabaseSession(refreshToken);
    if (refreshed) return { user: refreshed.user, accessToken: refreshed.access_token, refreshed };
  }

  return null;
}

export async function requireAdminSession(req) {
  return resolveAdminSession(req);
}

export async function authorized(req) {
  return Boolean(await resolveAdminSession(req));
}

function isHttpsRequest(req) {
  const proto = req?.headers?.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';
  return typeof req?.url === 'string' && req.url.startsWith('https://');
}

export function applyAdminCookies(res, session, req) {
  const secure = isHttpsRequest(req);
  res.cookies.set(ADMIN_ACCESS_COOKIE, session.access_token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure,
    maxAge: Number(session.expires_in) > 0 ? Number(session.expires_in) : 3600,
  });
  if (session.refresh_token) {
    res.cookies.set(ADMIN_REFRESH_COOKIE, session.refresh_token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure,
      maxAge: 60 * 60 * 24 * 7,
    });
  }
  return res;
}

export function clearAdminCookies(res, req) {
  const secure = isHttpsRequest(req);
  res.cookies.set(ADMIN_ACCESS_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', secure, maxAge: 0 });
  res.cookies.set(ADMIN_REFRESH_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', secure, maxAge: 0 });
  return res;
}

export function jsonWithSession(data, session, req, status = 200) {
  const res = NextResponse.json(data, { status });
  if (session?.refreshed) applyAdminCookies(res, session.refreshed, req);
  return res;
}

export function error(status, message) {
  return NextResponse.json({ error: message }, { status });
}
