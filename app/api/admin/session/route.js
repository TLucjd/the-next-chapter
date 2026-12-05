import { NextResponse } from 'next/server';
import { getSupabaseConfig } from '../../../../lib/db';
import {
  ADMIN_ACCESS_COOKIE,
  applyAdminCookies,
  authConfigured,
  clearAdminCookies,
  configured,
  error,
  isAdminEmail,
  resolveAdminSession,
} from '../../../../lib/server';

export async function GET(req) {
  if (!configured() || !authConfigured()) {
    return error(503, 'Admin chưa được cấu hình');
  }
  const session = await resolveAdminSession(req);
  if (!session) {
    const res = NextResponse.json({ authenticated: false }, { status: 401 });
    if (req.headers.get('cookie')?.includes(ADMIN_ACCESS_COOKIE)) clearAdminCookies(res, req);
    return res;
  }
  const res = NextResponse.json({ authenticated: true, email: session.user.email });
  if (session.refreshed) applyAdminCookies(res, session.refreshed, req);
  return res;
}

export async function POST(req) {
  if (!configured() || !authConfigured()) {
    return error(503, 'Admin chưa được cấu hình');
  }
  try {
    const { email, password } = await req.json();
    if (typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || password.length > 256) {
      return error(400, 'Thông tin đăng nhập không hợp lệ');
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password || !isAdminEmail(normalizedEmail)) {
      return error(401, 'Đăng nhập không hợp lệ');
    }
    const { url, anonKey } = getSupabaseConfig();
    const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normalizedEmail, password }),
      cache: 'no-store',
    });
    if (!response.ok) return error(401, 'Đăng nhập không hợp lệ');
    const session = await response.json();
    const userEmail = session.user?.email || normalizedEmail;
    if (!session.access_token || !isAdminEmail(userEmail)) {
      return error(401, 'Đăng nhập không hợp lệ');
    }
    const res = NextResponse.json({
      authenticated: true,
      email: userEmail,
      expires_in: session.expires_in,
    });
    return applyAdminCookies(res, session, req);
  } catch {
    return error(503, 'Không thể đăng nhập');
  }
}

export async function DELETE(req) {
  try {
    const session = await resolveAdminSession(req);
    const { url, anonKey } = getSupabaseConfig();
    if (session?.accessToken && url && anonKey) {
      await fetch(`${url}/auth/v1/logout`, {
        method: 'POST',
        headers: { apikey: anonKey, Authorization: `Bearer ${session.accessToken}` },
        cache: 'no-store',
      }).catch(() => {});
    }
  } catch {
    // Best-effort remote logout; always clear local cookies.
  }
  return clearAdminCookies(NextResponse.json({ ok: true }), req);
}
