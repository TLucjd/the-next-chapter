import { NextResponse } from 'next/server';
import { db } from '../../../lib/db';
import { error, getPublicEvent, jsonWithSession, requireAdminSession } from '../../../lib/server';

function validCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export async function GET() {
  return NextResponse.json(await getPublicEvent());
}

export async function PUT(req) {
  const session = await requireAdminSession(req);
  if (!session) return error(401, 'Không có quyền truy cập');
  try {
    const body = await req.json();
    if (!validCalendarDate(body.date) || (body.time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(body.time))) {
      return error(400, 'Ngày hoặc giờ không hợp lệ');
    }
    if (body.mapUrl && !/^https:\/\//i.test(body.mapUrl)) {
      return error(400, 'Link bản đồ phải dùng HTTPS');
    }
    if (body.audioUrl && !/^(https:\/\/|\/[^/])/i.test(body.audioUrl)) {
      return error(400, 'Link audio không hợp lệ');
    }
    const row = {
      id: 1,
      date: body.date,
      time: body.time || null,
      venue: String(body.venue || '').trim().slice(0, 200) || null,
      address: String(body.address || '').trim().slice(0, 300) || null,
      map_url: String(body.mapUrl || '').trim().slice(0, 1000) || null,
      audio_url: String(body.audioUrl || '').trim().slice(0, 1000) || null,
      updated_at: new Date().toISOString(),
    };
    await db('event_settings?on_conflict=id', 'POST', row, 'resolution=merge-duplicates,return=representation');
    return jsonWithSession({ ok: true }, session, req);
  } catch {
    return error(503, 'Không thể lưu sự kiện');
  }
}
