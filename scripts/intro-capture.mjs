import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE_URL || 'http://localhost:3000';
const label = process.argv[2] || 'pass1';
const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
for (const viewport of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
  const dir = `artifacts/v4/intro/${label}/${viewport.name}`;
  mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({ viewport });
  await page.goto(base + '/?guest=' + encodeURIComponent('Nguyễn Ánh'), { waitUntil: 'networkidle' });
  await page.locator('.intro').screenshot({ path: `${dir}/closed.png` });
  await page.locator('.envelope').click({ timeout: 7000 });
  await page.waitForTimeout(350);
  await page.locator('.intro').screenshot({ path: `${dir}/seal.png` });
  await page.waitForTimeout(650);
  await page.locator('.intro').screenshot({ path: `${dir}/flap.png` });
  await page.waitForTimeout(650);
  await page.locator('.intro').screenshot({ path: `${dir}/letter.png` });
  await page.locator('#cover').waitFor({ timeout: 5000 });
  console.log(JSON.stringify({ viewport: viewport.name, opened: true, overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth) }));
  await page.close();
}
await browser.close();
