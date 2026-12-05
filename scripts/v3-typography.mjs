import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const base = process.env.BASE_URL || 'http://localhost:3001';
const fonts = [
  ['playfair', 'playfair-display', 'Playfair Display'],
  ['fraunces', 'fraunces', 'Fraunces'],
  ['be-vietnam-pro', 'be-vietnam-pro', 'Be Vietnam Pro'],
];
function fontCss(packageName) {
  return ['latin-600.css', 'vietnamese-600.css', 'latin-600-italic.css', 'vietnamese-600-italic.css'].map(file => {
    const root = join('node_modules', '@fontsource', packageName);
    const css = readFileSync(join(root, file), 'utf8');
    return css.replace(/url\(\.\/files\/([^)]*)\)/g, (_, name) => `url(data:font/${name.endsWith('woff2') ? 'woff2' : 'woff'};base64,${readFileSync(join(root, 'files', name)).toString('base64')})`);
  }).join('\n');
}
const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
for (const [key, packageName, family] of fonts) {
  for (const viewport of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const directory = `artifacts/v3/typography/${key}/${viewport.name}`;
    mkdirSync(directory, { recursive: true });
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    await page.goto(base + '/?guest=' + encodeURIComponent('Nguyễn Ánh'), { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Bỏ qua hiệu ứng/ }).click();
    await page.addStyleTag({ content: fontCss(packageName) + `\n.cover-v3-back,.cover-v3-front,.cover-v3-year,.letter h2,.day h2{font-family:'${family}'!important;font-weight:600!important}.letter h2{line-height:1.3!important}` });
    await page.evaluate(async family => { await document.fonts.load(`600 60px "${family}"`, 'Nguyễn Ánh'); await document.fonts.ready; }, family);
    await page.waitForTimeout(900);
    for (const id of ['letter', 'day']) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await page.locator(`#${id}`).screenshot({ path: `${directory}/${id}.png` });
    }
    console.log(JSON.stringify({ family, viewport: viewport.name, loaded: await page.evaluate(family => document.fonts.check(`600 60px "${family}"`, 'Nguyễn Ánh'), family), overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth) }));
    await page.close();
  }
}
await browser.close();
