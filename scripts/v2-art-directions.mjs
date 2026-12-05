import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE_URL || 'http://localhost:3000';
const shared = `
  :root{--charcoal:#151412;--ivory:#FAF7F0;--champagne:#E4D9C8;--amber:#D69A50;--crimson:#922D35;--serif:'Fraunces',Georgia,serif}
  .eyebrow,.section-index{font-size:12px!important;letter-spacing:.12em!important}
  .letter-copy{font-size:20px!important;line-height:1.8!important}
  .letter-copy p{line-height:1.8!important}
`;
const directions = {
  modern: `
    .cover{display:grid!important;grid-template-columns:43% 57%!important;background:#FAF7F0!important;min-height:100svh}
    .cover-side{position:relative;z-index:2;padding:6vw 4vw!important;justify-content:space-between!important}
    .cover h1{font-size:clamp(90px,11vw,180px)!important;font-weight:700!important;letter-spacing:-.08em!important;line-height:.8!important}
    .cover h1 em{color:#922D35}.cover-photo{margin:3vw 3vw 3vw 0;min-height:750px;box-shadow:25px 25px 0 #E4D9C8}
    .cover-bottom h2{font-size:clamp(38px,4vw,64px)!important}.cover-date{font-size:clamp(70px,10vw,150px)!important}
    .letter{background:#E4D9C8!important;min-height:0!important;padding:90px 7vw!important;grid-template-columns:200px minmax(0,800px) 1fr!important}
    .letter-inner{border-left:4px solid #922D35;padding:15px 0 15px 5vw!important}.letter h2{font-family:'Noto Serif',serif!important;font-size:clamp(60px,7vw,95px)!important}
    .day{background:#151412!important;color:#FAF7F0!important}.day h2{font-weight:700!important}.day-date{color:#D69A50!important}.day-details{border-color:#E4D9C8!important}.day-details p{font-family:'Noto Serif',serif!important}.countdown{border-color:#E4D9C8!important}.count-unit{border-color:#E4D9C8!important}
    @media(max-width:760px){.cover{display:flex!important;flex-direction:column-reverse!important}.cover-photo{height:56svh!important;min-height:430px!important;margin:0!important;box-shadow:none!important}.cover-side{min-height:0!important;padding:30px 6vw 45px!important}.cover h1{font-size:19vw!important}.cover-bottom{margin-top:35px!important}.letter{display:block!important;padding:70px 6vw!important}.letter-inner{padding-left:25px!important}.day{padding:70px 6vw!important}}
  `,
  cinematic: `
    .cover{display:block!important;min-height:100svh!important;background:#151412!important;color:#FAF7F0!important;overflow:hidden}
    .cover-photo{position:absolute!important;inset:0 0 0 43%!important;min-height:100%!important;filter:saturate(.75);animation:none!important}
    .cover-photo:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#151412 0%,#15141244 30%,transparent 75%),linear-gradient(0deg,#15141244,transparent 40%)}
    .cover-side{position:relative;z-index:2;width:67%;min-height:100svh;padding:5vw 4vw!important;text-shadow:0 2px 30px #0008}
    .cover h1{font-size:clamp(95px,11vw,180px)!important;font-weight:700!important;line-height:.77!important}.cover h1 em{color:#E4D9C8}.cover-bottom{border-color:#E4D9C8!important}.cover-bottom h2{font-size:clamp(45px,5vw,70px)!important}.cover-date{color:#D69A50!important}.cover-scroll{border-color:#E4D9C8!important}
    .letter{background:#151412!important;color:#FAF7F0!important;min-height:0!important;padding:70px 7vw!important}.letter-inner{background:#E4D9C8;color:#151412;padding:65px 8vw!important;box-shadow:20px 20px 0 #922D35}.letter h2{font-family:'Noto Serif',serif!important;font-size:clamp(55px,6vw,95px)!important}
    .day{background:#922D35!important;color:#FAF7F0!important}.day h2{font-weight:700!important}.day-date{color:#FAF7F0!important}.day-details{border-color:#FAF7F0!important}.day-details p{font-family:'Noto Serif',serif!important}.countdown{border-color:#FAF7F0!important}.count-unit{border-color:#FAF7F0!important}
    @media(max-width:760px){.cover{min-height:100svh!important}.cover-photo{inset:0!important;height:100%!important;min-height:100%!important}.cover-photo img{object-position:52% 22%!important}.cover-photo:after{background:linear-gradient(0deg,#151412 4%,#151412aa 36%,transparent 75%)}.cover-side{width:100%;min-height:100svh;padding:35px 6vw!important;justify-content:flex-end!important}.cover-side>.eyebrow{margin-bottom:auto}.cover h1{font-size:17vw!important}.cover-bottom{margin-top:30px!important}.cover-bottom h2{font-size:35px!important}.cover-scroll{margin-top:22px!important}.letter{display:block!important;padding:60px 6vw!important}.letter-inner{padding:45px 7vw!important;box-shadow:8px 8px 0 #922D35}.day{padding:70px 6vw!important}}
  `,
  personal: `
    .cover{background:#E4D9C8!important;color:#151412!important;grid-template-columns:1.2fr .8fr!important;padding:2vw!important;gap:2vw!important}
    .cover-side{background:#FAF7F0;padding:5vw!important;border:1px solid #922D35!important}.cover-title{text-align:center}.cover h1{font-weight:600!important;font-size:clamp(75px,8vw,130px)!important}.cover h1 em{color:#922D35}.cover-bottom{border-color:#922D35!important}.cover-photo{min-height:800px;border:12px solid #FAF7F0!important;box-shadow:0 18px 35px #15141233}.cover-photo img{object-position:center 20%!important}
    .letter{background:#FAF7F0!important;min-height:0!important;padding:90px 8vw!important}.letter-inner{padding:55px 70px!important;border:1px solid #D69A50!important;background:linear-gradient(135deg,#fffdf9,#FAF7F0);box-shadow:0 15px 35px #15141218}.letter h2{font-family:'Noto Serif',serif!important;font-size:clamp(55px,6vw,90px)!important}
    .day{background:#E4D9C8!important}.day-grid{grid-template-columns:1fr!important;text-align:center!important}.day-date{justify-content:center!important}.day-details{max-width:780px;width:100%;justify-self:center;text-align:center}.countdown{max-width:900px;margin:auto}.count-note{text-align:center!important}
    @media(max-width:760px){.cover{display:flex!important;flex-direction:column!important;padding:12px!important;gap:12px!important}.cover-side{padding:30px 5vw!important;min-height:450px!important}.cover h1{font-size:15vw!important}.cover-photo{height:70svh!important;min-height:550px!important;border-width:8px!important}.letter{display:block!important;padding:45px 5vw!important}.letter-inner{padding:45px 7vw!important}.day{padding:70px 6vw!important}}
  `,
};
const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
for (const [direction, css] of Object.entries(directions)) {
  for (const viewport of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const directory = `artifacts/v2/exploration/directions/${direction}/${viewport.name}`;
    mkdirSync(directory, { recursive: true });
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    await page.goto(base + '/?guest=' + encodeURIComponent('Nguyễn Ánh'), { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Bỏ qua hiệu ứng' }).click();
    await page.addStyleTag({ content: shared + css });
    for (const id of ['cover', 'letter', 'day']) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await page.locator(`#${id}`).screenshot({ path: `${directory}/${id}.png` });
    }
    console.log(JSON.stringify({ direction, viewport: viewport.name, overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth) }));
    await page.close();
  }
}
await browser.close();
