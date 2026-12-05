import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE_URL || 'http://localhost:3001';
const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
const results = [];
mkdirSync('artifacts/desktop', { recursive: true });
mkdirSync('artifacts/mobile', { recursive: true });

for (const viewport of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }, { name: 'small', width: 320, height: 700 }]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  const errors = [];
  await page.addInitScript(() => { window.__metrics = { lcp: 0, cls: 0 }; new PerformanceObserver(list => { for (const entry of list.getEntries()) window.__metrics.lcp = entry.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver(list => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__metrics.cls += entry.value; }).observe({ type: 'layout-shift', buffered: true }); });
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(`${request.url()} ${request.failure()?.errorText}`));
  await page.goto(base + '/?guest=Minh', { waitUntil: 'networkidle' });
  await page.locator('.intro').screenshot({ path: `artifacts/${viewport.name === 'small' ? 'mobile' : viewport.name}/intro${viewport.name === 'small' ? '-320' : ''}.png` });
  if (viewport.name === 'desktop') { await page.locator('.envelope').click({ force: true }); await page.waitForTimeout(600); await page.locator('.intro').screenshot({ path: 'artifacts/desktop/envelope-opening.png' }); }
  else { await page.locator('.intro-cta').click(); }
  await page.locator('.cover').waitFor();
  for (const section of ['cover', 'letter', 'journey', 'day', 'rsvp', 'final']) {
    await page.locator(`#${section}`).scrollIntoViewIfNeeded();
    await page.waitForTimeout(section === 'final' ? 1800 : 500);
    if (viewport.name !== 'small') await page.locator(`#${section}`).screenshot({ path: `artifacts/${viewport.name}/${section}.png` });
  }
  await page.locator('#rsvp').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Sẽ tham dự' }).click();
  await page.locator('#wish').fill('Chúc mừng ngày tốt nghiệp!');
  await page.getByRole('button', { name: 'Gửi phản hồi' }).click();
  if (viewport.name !== 'small') await page.locator('#rsvp').screenshot({ path: `artifacts/${viewport.name}/rsvp-success.png` });
  await page.getByRole('button', { name: 'Xem thẻ lưu niệm' }).click();
  if (viewport.name !== 'small') await page.locator('.guest-pass').screenshot({ path: `artifacts/${viewport.name}/guest-pass.png` });
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Lưu thành ảnh' }).click()]);
  results.push({ viewport: viewport.name, overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), curtainRevealed: await page.locator('#final').evaluate(e => e.classList.contains('visible') && getComputedStyle(e.querySelector('.final-v3-drape-left')).transform !== 'none'), demoNotice: await page.getByRole('status').last().textContent(), passDownload: download.suggestedFilename(), metrics: await page.evaluate(() => ({ ...window.__metrics, dcl: performance.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd, transferKB: Math.round(performance.getEntriesByType('resource').reduce((n, r) => n + (r.transferSize || 0), 0) / 1024) })), errors });
  await page.close();
}

const invalid = await browser.newPage();
await invalid.goto(base + '/invite/not-a-token', { waitUntil: 'networkidle' });
await invalid.locator('.intro-cta').click();
await invalid.locator('.cover').waitFor();
results.push({ invalidInvite: await invalid.locator('.invite-error').textContent(), submitDisabled: await invalid.locator('.submit').isDisabled() });
await invalid.close();
const admin = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await admin.goto(base + '/admin', { waitUntil: 'networkidle' });
await admin.screenshot({ path: 'artifacts/desktop/admin-login.png' });
results.push({ adminLoginVisible: await admin.getByRole('button', { name: 'Đăng nhập' }).isVisible() });
await admin.close();

const api = await browser.newPage();
const unauthorized = await api.request.get(base + '/api/admin');
results.push({ unauthorizedAdminStatus: unauthorized.status() });
await api.close();

const reduced = await browser.newPage({ reducedMotion: 'reduce' });
await reduced.goto(base, { waitUntil: 'networkidle' });
await reduced.locator('.envelope').focus();
await reduced.keyboard.press('Enter');
results.push({ reducedMotionKeyboardOpen: await reduced.locator('.cover').isVisible() });
await reduced.close();

for (const width of [375, 430, 768, 1024, 1920]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.locator('.intro-cta').click();
  await page.locator('.cover').waitFor();
  results.push({ width, overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth) });
  await page.close();
}

const vietnamese = await browser.newPage({ viewport: { width: 390, height: 844 } });
await vietnamese.goto(base + '/?guest=' + encodeURIComponent('Nguyễn Ánh'), { waitUntil: 'networkidle' });
await vietnamese.locator('.intro-cta').click();
await vietnamese.locator('.cover').waitFor();
await vietnamese.locator('#letter').scrollIntoViewIfNeeded();
await vietnamese.locator('#letter').screenshot({ path: 'artifacts/mobile/vietnamese-name.png' });
results.push({ vietnameseName: await vietnamese.locator('.letter h2').innerText(), vietnameseSerif: await vietnamese.locator('.letter h2').evaluate(el => getComputedStyle(el).fontFamily), fontLoaded: await vietnamese.evaluate(async () => { await document.fonts.load('600 32px "Noto Serif"', 'Nguyễn Ánh'); return document.fonts.check('600 32px "Noto Serif"', 'Nguyễn Ánh'); }), overflow: await vietnamese.evaluate(() => document.documentElement.scrollWidth > innerWidth) });
await vietnamese.close();

console.log(JSON.stringify(results, null, 2));
await browser.close();
