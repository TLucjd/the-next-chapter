'use client';

import { useEffect, useMemo, useState } from 'react';
import { categories, defaultEvent } from '../../lib/event';
import './admin.css';

const categoryNames = {
  friend: 'Bạn bè',
  close_friend: 'Bạn thân',
  family: 'Gia đình',
  teacher: 'Thầy cô',
  colleague: 'Đồng nghiệp',
};
const statusNames = { yes: 'Tham dự', maybe: 'Chưa chắc', no: 'Không tham dự' };
const empty = { name: '', category: 'friend', salutation: '', message: '' };

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === ',' && !quoted) {
      row.push(field);
      field = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      if (row.some(value => value.trim())) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  row.push(field);
  if (row.some(value => value.trim())) rows.push(row);
  return rows;
}

function formatTimestamp(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export default function AdminClient({
  initialAdmin = null,
  initialGuests = [],
  initialEvent = defaultEvent,
  authReady = true,
}) {
  const [admin, setAdmin] = useState(initialAdmin);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rows, setRows] = useState(initialGuests);
  const [event, setEvent] = useState(initialEvent);
  const [form, setForm] = useState(empty);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [notice, setNotice] = useState(
    !initialAdmin && !authReady
      ? 'Máy chủ chưa có cấu hình Supabase. Trên Vercel, thêm SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY và ADMIN_EMAILS vào Environment Variables (Production), rồi redeploy.'
      : ''
  );
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('chapter-admin-token');
    }
  }, []);

  const filtered = useMemo(
    () =>
      rows.filter(
        g =>
          (filter === 'all' || (filter === 'pending' ? !g.status : g.status === filter)) &&
          (categoryFilter === 'all' || g.category === categoryFilter) &&
          g.name.toLowerCase().includes(query.toLowerCase())
      ),
    [rows, filter, categoryFilter, query]
  );

  const stats = {
    total: rows.length,
    opened: rows.filter(g => g.opened_at).length,
    yes: rows.filter(g => g.status === 'yes').length,
    maybe: rows.filter(g => g.status === 'maybe').length,
    no: rows.filter(g => g.status === 'no').length,
    pending: rows.filter(g => !g.status).length,
    wishes: rows.filter(g => g.wish).length,
  };

  async function api(path, body, method = 'POST') {
    const response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(data.error || 'Thao tác không thành công');
      err.status = response.status;
      throw err;
    }
    return data;
  }

  async function load() {
    try {
      const [guestRows, eventData] = await Promise.all([
        api('/api/admin', undefined, 'GET'),
        fetch('/api/event', { credentials: 'same-origin' }).then(r => r.json()).catch(() => null),
      ]);
      setRows(guestRows);
      if (eventData) setEvent(eventData);
      setNotice('');
    } catch (e) {
      setNotice(e.message);
      if (e.status === 401) {
        setAdmin(null);
        setRows([]);
      }
    }
  }

  async function login(e) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const data = await api('/api/admin/session', { email, password }, 'POST');
      setAdmin({ email: data.email || email.trim() });
      setPassword('');
      await load();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function create(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/api/admin', { action: 'create', ...form });
      setForm(empty);
      await load();
      setNotice('Đã tạo khách mời.');
    } catch (e) {
      if (e.status === 401) setAdmin(null);
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function update(guest, patch) {
    setBusy(true);
    try {
      await api('/api/admin', { action: 'update', token: guest.token, ...patch });
      await load();
      setEditing('');
      setNotice('Đã cập nhật.');
    } catch (e) {
      if (e.status === 401) setAdmin(null);
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveEvent(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/api/event', event, 'PUT');
      setNotice('Đã lưu thông tin sự kiện.');
    } catch (e) {
      if (e.status === 401) setAdmin(null);
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  function exportCsv() {
    const header = ['name', 'category', 'status', 'wish', 'opened_at', 'last_opened_at', 'responded_at', 'link'];
    const csv = [
      header,
      ...filtered.map(g => [
        g.name,
        g.category,
        g.status || '',
        g.wish || '',
        g.opened_at || '',
        g.last_opened_at || '',
        g.responded_at || '',
        `${location.origin}/invite/${g.token}`,
      ]),
    ]
      .map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(','))
      .join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
    link.download = 'the-next-chapter-guests.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  async function importCsv(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = parseCsv((await file.text()).replace(/^\uFEFF/, ''));
    const headers = parsed.shift()?.map(value => value.trim().toLowerCase()) || [];
    const nameIndex = headers.indexOf('name');
    if (nameIndex < 0) {
      setNotice('CSV cần cột name.');
      return;
    }
    const guests = parsed
      .slice(0, 500)
      .map(row => ({
        name: row[nameIndex]?.trim(),
        category: row[headers.indexOf('category')] || 'friend',
        salutation: row[headers.indexOf('salutation')] || '',
        message: row[headers.indexOf('message')] || '',
      }))
      .filter(row => row.name);
    if (!guests.length) {
      setNotice('CSV không có khách hợp lệ.');
      return;
    }
    if (!confirm(`Tạo ${guests.length} khách từ CSV?`)) return;
    setBusy(true);
    let count = 0;
    for (const guest of guests) {
      try {
        await api('/api/admin', { action: 'create', ...guest });
        count++;
      } catch {}
    }
    await load();
    setNotice(`Đã tạo ${count}/${guests.length} khách.`);
    setBusy(false);
    e.target.value = '';
  }

  async function logout() {
    await fetch('/api/admin/session', { method: 'DELETE', credentials: 'same-origin' }).catch(() => {});
    setAdmin(null);
    setRows([]);
    setNotice('');
  }

  if (!admin) {
    return (
      <main className="admin-login">
        <form onSubmit={login}>
          <p>THE NEXT CHAPTER / ADMIN</p>
          <h1>Guest management.</h1>
          <label>
            Email quản trị
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </label>
          <label>
            Mật khẩu
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </label>
          <button disabled={busy}>Đăng nhập</button>
          <p role="status">{notice}</p>
        </form>
      </main>
    );
  }

  return (
    <main className="admin">
      <header>
        <div>
          <small>THE NEXT CHAPTER / PRIVATE · {admin.email}</small>
          <h1>Guest management.</h1>
        </div>
        <button onClick={logout}>Đăng xuất</button>
      </header>
      <p className="admin-notice" role="status">
        {notice}
      </p>
      <div className="stats">
        {Object.entries(stats).map(([key, value]) => (
          <div key={key}>
            <strong>{value}</strong>
            <span>
              {
                {
                  total: 'Tổng khách',
                  opened: 'Đã mở',
                  yes: 'Tham dự',
                  maybe: 'Chưa chắc',
                  no: 'Không tham dự',
                  pending: 'Chờ phản hồi',
                  wishes: 'Lời chúc',
                }[key]
              }
            </span>
          </div>
        ))}
      </div>
      <div className="admin-columns">
        <section>
          <h2>Tạo khách mời</h2>
          <form onSubmit={create} className="admin-form">
            <label>
              Tên
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={100} />
            </label>
            <label>
              Nhóm
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {categories.map(c => (
                  <option key={c} value={c}>
                    {categoryNames[c]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cách xưng hô
              <input
                value={form.salutation}
                onChange={e => setForm({ ...form, salutation: e.target.value })}
                maxLength={120}
                placeholder="Nếu khác tên khách"
              />
            </label>
            <label>
              Lời mời riêng
              <textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} maxLength={3000} />
            </label>
            <button disabled={busy}>Tạo thiệp mời</button>
          </form>
        </section>
        <section>
          <h2>Thông tin sự kiện</h2>
          <form onSubmit={saveEvent} className="admin-form">
            <label>
              Ngày
              <input type="date" value={event.date || ''} onChange={e => setEvent({ ...event, date: e.target.value })} required />
            </label>
            <label>
              Giờ
              <input type="time" value={event.time || ''} onChange={e => setEvent({ ...event, time: e.target.value })} />
            </label>
            <label>
              Địa điểm
              <input value={event.venue || ''} onChange={e => setEvent({ ...event, venue: e.target.value })} />
            </label>
            <label>
              Địa chỉ
              <input value={event.address || ''} onChange={e => setEvent({ ...event, address: e.target.value })} />
            </label>
            <label>
              Google Maps URL
              <input type="url" value={event.mapUrl || ''} onChange={e => setEvent({ ...event, mapUrl: e.target.value })} />
            </label>
            <label>
              Audio URL (tùy chọn)
              <input
                type="text"
                placeholder="https://... hoặc /music.mp3"
                value={event.audioUrl || ''}
                onChange={e => setEvent({ ...event, audioUrl: e.target.value })}
              />
            </label>
            <button disabled={busy}>Lưu sự kiện</button>
          </form>
        </section>
      </div>
      <section className="guest-list">
        <div className="list-head">
          <h2>Danh sách khách</h2>
          <div>
            <button onClick={exportCsv}>Xuất CSV</button>
            <label className="import-label">
              Nhập CSV
              <input type="file" accept=".csv,text/csv" onChange={importCsv} hidden />
            </label>
          </div>
        </div>
        <div className="filters">
          <input
            placeholder="Tìm tên khách…"
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
          <select
            value={categoryFilter}
            onChange={e => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Mọi nhóm</option>
            {categories.map(c => (
              <option key={c} value={c}>
                {categoryNames[c]}
              </option>
            ))}
          </select>
          <select
            value={filter}
            onChange={e => {
              setFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Mọi phản hồi</option>
            <option value="pending">Chưa phản hồi</option>
            {Object.keys(statusNames).map(s => (
              <option key={s} value={s}>
                {statusNames[s]}
              </option>
            ))}
          </select>
        </div>
        <p>{filtered.length} khách</p>
        <div className="guest-rows">
          {filtered.slice((page - 1) * 20, page * 20).map(g => (
            <article key={g.token}>
              <div>
                <h3>{g.name}</h3>
                <p>
                  {categoryNames[g.category] || g.category} · {statusNames[g.status] || 'Chưa phản hồi'} ·{' '}
                  {g.opened_at ? `Đã mở (${formatTimestamp(g.last_opened_at || g.opened_at)})` : 'Chưa mở'}
                  {g.responded_at ? ` · Phản hồi (${formatTimestamp(g.responded_at)})` : ''}
                  {g.revoked_at && ' · Đã thu hồi'}
                </p>
                {g.wish && <blockquote>“{g.wish}”</blockquote>}
              </div>
              <div className="row-actions">
                <button
                  onClick={() =>
                    navigator.clipboard.writeText(`${location.origin}/invite/${g.token}`).then(() => setNotice('Đã sao chép link.'))
                  }
                >
                  Sao chép link
                </button>
                <a href={`/invite/${g.token}`} target="_blank" rel="noopener noreferrer">
                  Xem thiệp ↗
                </a>
                <button onClick={() => setEditing(editing === g.token ? '' : g.token)}>Sửa</button>
                <button disabled={busy} onClick={() => update(g, { revoked: !g.revoked_at })}>
                  {g.revoked_at ? 'Khôi phục' : 'Thu hồi'}
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    if (confirm(`Tạo lại token cho ${g.name}? Link cũ sẽ hết hiệu lực.`)) update(g, { regenerate: true });
                  }}
                >
                  Tạo lại link
                </button>
              </div>
              {editing === g.token && <EditGuest guest={g} onSave={patch => update(g, patch)} busy={busy} />}
            </article>
          ))}
        </div>
        {filtered.length > 20 && (
          <div className="pagination">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>
              ← Trước
            </button>
            <span>
              {page} / {Math.ceil(filtered.length / 20)}
            </span>
            <button disabled={page >= Math.ceil(filtered.length / 20)} onClick={() => setPage(page + 1)}>
              Tiếp →
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

function EditGuest({ guest, onSave, busy }) {
  const [form, setForm] = useState({
    name: guest.name,
    category: guest.category,
    salutation: guest.salutation || '',
    message: guest.message || '',
    status: guest.status,
  });
  return (
    <form
      className="edit-guest"
      onSubmit={e => {
        e.preventDefault();
        onSave(form);
      }}
    >
      <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={100} />
      <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
        {categories.map(c => (
          <option key={c} value={c}>
            {categoryNames[c]}
          </option>
        ))}
      </select>
      <input
        value={form.salutation}
        onChange={e => setForm({ ...form, salutation: e.target.value })}
        placeholder="Cách xưng hô"
      />
      <textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Lời mời riêng" />
      <select value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value || null })}>
        <option value="">Chưa phản hồi</option>
        {Object.keys(statusNames).map(s => (
          <option key={s} value={s}>
            {statusNames[s]}
          </option>
        ))}
      </select>
      <button disabled={busy}>Lưu thay đổi</button>
    </form>
  );
}
