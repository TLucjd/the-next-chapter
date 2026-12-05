import { NextResponse } from 'next/server';
import { db } from '../../../lib/db';
import { configured, error, getGuest, toPublicGuest, validToken } from '../../../lib/server';
import { statuses } from '../../../lib/event';

export async function GET(req) {
  if (!configured()) return error(503, 'Database chưa được cấu hình');
  try {
    const guest = await getGuest(new URL(req.url).searchParams.get('token'));
    if (!guest) return error(404, 'Thiệp mời không tồn tại hoặc đã hết hiệu lực');
    return NextResponse.json(toPublicGuest(guest));
  } catch {
    return error(503, 'Không thể tải thiệp mời');
  }
}

export async function POST(req) {
  if (!configured()) return error(503, 'Database chưa được cấu hình');
  try {
    const body = await req.json();
    if (!validToken(body.token)) return error(400, 'Token không hợp lệ');
    const guest = await getGuest(body.token);
    if (!guest) return error(404, 'Thiệp mời không tồn tại hoặc đã hết hiệu lực');
    const path = `guests?token=eq.${encodeURIComponent(body.token)}`;

    if (body.action === 'open') {
      const now = new Date().toISOString();
      await db(path, 'PATCH', { opened_at: guest.opened_at || now, last_opened_at: now }, 'return=minimal');
      await db('invitation_events', 'POST', { token: body.token, event_type: 'opened' }, 'return=minimal').catch(() => {});
      return NextResponse.json({ ok: true });
    }

    if (body.action !== 'rsvp' || !statuses.includes(body.status) || typeof body.wish !== 'string' || body.wish.length > 1000) {
      return error(400, 'Phản hồi không hợp lệ');
    }

    const allowed = await db('rpc/consume_invite_limit', 'POST', { p_token: body.token });
    if (allowed !== true) return error(429, 'Bạn đã gửi quá nhiều lần. Vui lòng thử lại sau.');

    const now = new Date().toISOString();
    const cleanWish = body.wish.trim();
    await db(path, 'PATCH', { status: body.status, wish: cleanWish, responded_at: now }, 'return=minimal');
    await db('invitation_events', 'POST', { token: body.token, event_type: 'responded' }, 'return=minimal').catch(() => {});
    return NextResponse.json({ ok: true, status: body.status, wish: cleanWish, responded_at: now });
  } catch {
    return error(503, 'Không thể lưu phản hồi');
  }
}
