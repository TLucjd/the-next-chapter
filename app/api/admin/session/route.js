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
    return error(503, 'Máy chủ thiếu cấu hình Supabase hoặc ADMIN_EMAILS');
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
    return error(503, 'Máy chủ thiếu cấu hình Supabase hoặc ADMIN_EMAILS');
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
    if (!response.ok) {
      const authError = await response.json().catch(() => ({}));
      const code = authError.error_code || authError.code;
      if (response.status === 401 && authError.message === 'Invalid API key') {
        return error(502, 'SUPABASE_ANON_KEY không hợp lệ hoặc không khớp SUPABASE_URL trên Vercel');
      }
      if (code === 'invalid_credentials') return error(401, 'Email hoặc mật khẩu không đúng');
      if (code === 'email_not_confirmed') return error(403, 'Email chưa được xác nhận trong Supabase');
      if (response.status === 429) return error(429, 'Thử đăng nhập quá nhiều lần. Vui lòng đợi rồi thử lại');
      const safeCode = typeof code === 'string' && /^[a-z_]{1,40}$/.test(code) ? code : 'unknown';
      console.error('Supabase Auth sign-in failed', { status: response.status, code: safeCode });
      return error(502, `Supabase từ chối xác thực (HTTP ${response.status}, ${safeCode}). Kiểm tra cấu hình API trên Vercel`);
    }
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
