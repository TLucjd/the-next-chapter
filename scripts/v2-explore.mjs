import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const base = process.env.BASE_URL || 'http://localhost:3000';
const fonts = [
  ['playfair', 'playfair-display', 'Playfair Display'],
  ['cormorant', 'cormorant-garamond', 'Cormorant Garamond'],
  ['fraunces', 'fraunces', 'Fraunces'],
];
function fontCss(packageName) {
  return ['latin-600.css', 'vietnamese-600.css', 'latin-600-italic.css', 'vietnamese-600-italic.css'].map(file => {
    const root = join('node_modules', '@fontsource', packageName);
    let css = readFileSync(join(root, file), 'utf8');
    return css.replace(/url\(\.\/files\/([^)]*)\)/g, (_, name) => `url(data:font/${name.endsWith('woff2') ? 'woff2' : 'woff'};base64,${readFileSync(join(root, 'files', name)).toString('base64')})`);
  }).join('\n');
}
const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
for (const [key, packageName, family] of fonts) {
  for (const viewport of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const directory = `artifacts/v2/exploration/typography/${key}/${viewport.name}`;
    mkdirSync(directory, { recursive: true });
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    await page.goto(base + '/?guest=' + encodeURIComponent('Nguyễn Ánh'), { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Bỏ qua hiệu ứng' }).click();
    await page.addStyleTag({ content: fontCss(packageName) + `\n:root{--serif:'${family}'}h1,h2,h3{font-weight:600!important}.letter h2,.signature-wrap strong,.milestones h3,.day-details p{font-family:'${family}'!important;font-weight:600!important;line-height:1.25!important}.letter h2{font-size:clamp(55px,7vw,110px)!important}` });
    await page.evaluate(async family => { await document.fonts.load(`600 60px "${family}"`, 'Nguyễn Ánh'); await document.fonts.ready; }, family);
    for (const id of ['cover', 'letter', 'day']) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await page.locator(`#${id}`).screenshot({ path: `${directory}/${id}.png` });
    }
    console.log(JSON.stringify({ family, viewport: viewport.name, loaded: await page.evaluate(family => document.fonts.check(`600 60px "${family}"`, 'Nguyễn Ánh'), family), overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth) }));
    await page.close();
  }
}
await browser.close();
