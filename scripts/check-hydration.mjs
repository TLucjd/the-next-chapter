import { chromium } from 'playwright';

const base = process.env.BASE_URL || 'http://localhost:3000';
const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });

for (const injected of [false, true]) {
  const page = await browser.newPage();
  const warnings = [];
  page.on('console', message => {
    if (message.type() === 'error' && /hydrated|hydration|server rendered HTML/i.test(message.text())) warnings.push(message.text());
  });
  page.on('pageerror', error => warnings.push(error.message));
  if (injected) {
    await page.route(base + '/', async route => {
      const response = await route.fetch();
      const html = await response.text();
      const modified = html.replace(/<html([^>]*)>/, '<html$1 class="mdl-js">');
      if (modified === html) throw Error('Could not inject test class');
      await route.fulfill({ response, body: modified });
    });
  }
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.locator('.intro').waitFor();
  await page.waitForTimeout(300);
  const hasInjectedClass = await page.locator('html').evaluate(el => el.classList.contains('mdl-js'));
  console.log(JSON.stringify({ injected, hasInjectedClass, hydrationWarnings: warnings.length }));
  if (injected !== hasInjectedClass || warnings.length) throw Error(`Hydration regression: ${warnings.join('\n')}`);
  await page.close();
}

await browser.close();
