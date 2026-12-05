export const defaultEvent = {
  date: '2026-12-20',
  time: '08:00',
  venue: 'Trung tâm Hội nghị tỉnh Gia Lai',
  address: '01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai',
  mapUrl: 'https://www.google.com/maps/dir/?api=1&destination=01%20Nguy%E1%BB%85n%20T%E1%BA%A5t%20Th%C3%A0nh%2C%20ph%C6%B0%E1%BB%9Dng%20Quy%20Nh%C6%A1n%2C%20t%E1%BB%89nh%20Gia%20Lai',
  audioUrl: '',
};
export const categories = ['friend', 'close_friend', 'family', 'teacher', 'colleague'];
export const statuses = ['yes', 'maybe', 'no'];
export function countdownParts(event, now = Date.now()) {
  const target = Date.parse(`${event.date}T${event.time || '00:00'}:00+07:00`);
  const seconds = Math.max(0, Math.floor((target - now) / 1000));
  return [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
}
