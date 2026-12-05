import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE_URL || 'http://localhost:3000';
const label = process.argv[2] || 'before';
const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
for (const viewport of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
  const directory = `artifacts/v2/${label}/${viewport.name}`;
  mkdirSync(directory, { recursive: true });
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await page.goto(base + '/?guest=' + encodeURIComponent('Nguyễn Ánh'), { waitUntil: 'networkidle' });
  await page.screenshot({ path: `${directory}/01-envelope.png` });
  await page.getByRole('button', { name: 'Bỏ qua hiệu ứng' }).click();
  await page.locator('#cover').waitFor();
  await page.screenshot({ path: `${directory}/full-page.png`, fullPage: true });
  for (const id of ['cover', 'letter', 'journey', 'day', 'rsvp', 'final']) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await page.locator(`#${id}`).screenshot({ path: `${directory}/${id}.png` });
  }
  console.log(JSON.stringify({ viewport: viewport.name, overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), headingFont: await page.locator('#letter h2').evaluate(e => getComputedStyle(e).fontFamily) }));
  await page.close();
}
await browser.close();
