import { randomUUID } from 'node:crypto';
import { db } from '../../../lib/db';
import { error, jsonWithSession, requireAdminSession, validToken } from '../../../lib/server';
import { categories, statuses } from '../../../lib/event';

function parseOptionalExpiry(value) {
  if (value === undefined) return { provided: false, value: undefined };
  if (value === null || value === '') return { provided: true, value: null };
  if (typeof value !== 'string') return { invalid: true };
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) return { invalid: true };
  return { provided: true, value: new Date(ms).toISOString() };
}

export async function GET(req) {
  const session = await requireAdminSession(req);
  if (!session) return error(401, 'Không có quyền truy cập');
  try {
    const rows = await db('guests?select=*&order=created_at.desc');
    return jsonWithSession(rows || [], session, req);
  } catch {
    return error(503, 'Không thể tải danh sách');
  }
}

export async function POST(req) {
  const session = await requireAdminSession(req);
  if (!session) return error(401, 'Không có quyền truy cập');
  try {
    const body = await req.json();
    if (body.action === 'create') {
      const name = String(body.name || '').trim();
      if (!name || name.length > 100 || !categories.includes(body.category)) {
        return error(400, 'Thông tin khách không hợp lệ');
      }
      const expiry = parseOptionalExpiry(body.expires_at);
      if (expiry.invalid) return error(400, 'Thời hạn thiệp không hợp lệ');
      const payload = {
        token: randomUUID(),
        name,
        category: body.category,
        salutation: String(body.salutation || '').trim().slice(0, 120) || null,
        message: String(body.message || '').trim().slice(0, 3000) || null,
        ...(expiry.provided ? { expires_at: expiry.value } : {}),
      };
      const created = await db('guests', 'POST', payload);
      return jsonWithSession(created?.[0] || {}, session, req);
    }

    if (body.action === 'update') {
      const patch = {};
      if (typeof body.name === 'string' && body.name.trim() && body.name.trim().length <= 100) {
        patch.name = body.name.trim();
      }
      if (categories.includes(body.category)) patch.category = body.category;
      if (typeof body.salutation === 'string' && body.salutation.length <= 120) {
        patch.salutation = body.salutation.trim() || null;
      }
      if (typeof body.message === 'string' && body.message.length <= 3000) {
        patch.message = body.message.trim() || null;
      }
      if (statuses.includes(body.status) || body.status === null) patch.status = body.status;
      if (body.revoked === true) patch.revoked_at = new Date().toISOString();
      if (body.revoked === false) patch.revoked_at = null;
      const expiry = parseOptionalExpiry(body.expires_at);
      if (expiry.invalid) return error(400, 'Thời hạn thiệp không hợp lệ');
      if (expiry.provided) patch.expires_at = expiry.value;
      if (body.regenerate === true) patch.token = randomUUID();

      if (!validToken(body.token) || !Object.keys(patch).length) {
        return error(400, 'Thay đổi không hợp lệ');
      }

      const updated = await db(`guests?token=eq.${encodeURIComponent(body.token)}`, 'PATCH', patch);
      if (!updated?.length) return error(404, 'Không tìm thấy khách mời');

      if (patch.token) {
        await db(`invite_limits?token=eq.${encodeURIComponent(patch.token)}`, 'DELETE', undefined, 'return=minimal').catch(() => {});
      }
      return jsonWithSession(updated[0], session, req);
    }

    return error(400, 'Thao tác không hợp lệ');
  } catch {
    return error(503, 'Không thể lưu thay đổi');
  }
}
