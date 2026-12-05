import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
const concepts = {
  editorial: `
    background:#eee9db;color:#151412;
    .concept-surface{background:radial-gradient(circle at 78% 35%,#fff9e8 0%,transparent 47%),repeating-linear-gradient(90deg,#15141205 0 1px,transparent 1px 5px)}
    .concept-back{top:12%;left:3%;font:700 clamp(130px,18vw,300px)/.8 Fraunces,serif;letter-spacing:-.09em;color:#d5c6ab}
    .concept-person{left:32%;width:54%;height:105%;bottom:-5%;}
    .concept-front{bottom:6%;left:4%;font:700 clamp(100px,12vw,190px)/.78 Fraunces,serif;letter-spacing:-.09em;color:#1d1a17;text-shadow:2px 3px #eee9db}
    .concept-year{right:3%;top:5%;writing-mode:vertical-rl;font:700 100px/.8 Fraunces,serif;color:#922d35}
    .concept-info{left:5%;top:5%;border-top:2px solid #151412;padding-top:16px;color:#151412}
    .concept-date{right:5%;bottom:8%;border-top:2px solid #151412;padding-top:12px;color:#151412}
    @media(max-width:700px){.concept-back{top:16%;font-size:32vw}.concept-person{left:0;width:100%;height:83%;bottom:0}.concept-front{bottom:17%;font-size:19vw}.concept-year{right:3%;top:7%;font-size:45px}.concept-info{top:3%;left:5%}.concept-date{bottom:4%;right:5%;}}
  `,
  spotlight: `
    background:#141310;color:#f8f0df;
    .concept-surface{background:radial-gradient(ellipse at 53% 35%,#c57e3b9c 0%,#30251b 30%,#141310 68%)}
    .concept-back{top:22%;left:3%;font:700 clamp(105px,13vw,220px)/.8 Fraunces,serif;letter-spacing:-.08em;color:transparent;-webkit-text-stroke:2px #f4e0be8a}
    .concept-person{left:28%;width:49%;height:105%;bottom:-5%;filter:drop-shadow(0 22px 30px #0008)}
    .concept-front{bottom:8%;left:5%;font:700 clamp(98px,11vw,170px)/.8 Fraunces,serif;letter-spacing:-.08em;color:#fff6e9;text-shadow:0 10px 30px #0009}
    .concept-year{right:4%;top:5%;font:700 84px/.9 Fraunces,serif;color:#d69a50}
    .concept-info{left:5%;top:5%;color:#f8f0df}
    .concept-date{right:5%;bottom:6%;color:#f8f0df}
    @media(max-width:700px){.concept-surface{background:radial-gradient(ellipse at 52% 37%,#bc75498a 0%,#25201a 45%,#141310 82%)}.concept-back{top:30%;font-size:22vw}.concept-person{left:0;width:100%;height:80%;bottom:0}.concept-front{bottom:19%;font-size:19vw}.concept-year{top:7%;font-size:46px}.concept-info{top:4%;left:5%}.concept-date{bottom:4%;right:5%}}
  `,
  poster: `
    background:#922d35;color:#fff7e8;
    .concept-surface{background:linear-gradient(100deg,#5b1822 0%,#922d35 40%,#aa3740 100%)}
    .concept-back{top:2%;left:2%;font:700 clamp(210px,32vw,480px)/.9 Fraunces,serif;letter-spacing:-.1em;color:#f5d7b6}
    .concept-person{left:33%;width:55%;height:105%;bottom:-5%;filter:drop-shadow(-20px 25px 15px #3c121899)}
    .concept-front{bottom:7%;left:3%;font:700 clamp(90px,12vw,180px)/.77 Fraunces,serif;letter-spacing:-.08em;color:#fff7e8;text-shadow:3px 4px #922d35}
    .concept-year{right:3%;top:5%;writing-mode:vertical-rl;font:700 32px/1 'Be Vietnam Pro',sans-serif;letter-spacing:.23em;color:#fff7e8}
    .concept-info{left:5%;top:5%;color:#fff7e8}
    .concept-date{right:5%;bottom:5%;background:#151412;padding:15px 20px;color:#fff7e8}
    @media(max-width:700px){.concept-back{top:13%;font-size:43vw}.concept-person{left:0;width:100%;height:80%;bottom:0}.concept-front{bottom:18%;font-size:18vw}.concept-year{top:5%;font-size:17px}.concept-info{top:4%;left:5%}.concept-date{bottom:4%;right:5%;padding:9px 13px}}
  `,
};

for (const [name, styling] of Object.entries(concepts)) {
  for (const size of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, reducedMotion: 'reduce' });
    await page.goto('http://localhost:3000/?guest=Minh', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Bỏ qua hiệu ứng/ }).click();
    await page.locator('#cover').waitFor();
    await page.locator('#cover').evaluate(el => { el.innerHTML = `<div class="concept-surface"></div><div class="concept-back">${el.dataset.concept || 'THE NEXT'}</div><div class="concept-year">2026</div><div class="concept-person"><img src="/portrait-cutout-v2.webp" alt="" /></div><div class="concept-info">FPT UNIVERSITY<br/>GRADUATION SPECIAL EDITION</div><div class="concept-front">CHAPTER.</div><div class="concept-date">20 DECEMBER 2026<br/>HUỲNH TẤN LỰC</div>`; });
    await page.addStyleTag({ content: `#cover{position:relative;display:block;width:100%;height:${size.height}px;min-height:0;overflow:hidden;padding:0;${styling}} #cover>*{position:absolute;z-index:1}#cover .concept-surface{inset:0;z-index:0}#cover .concept-person{z-index:2}#cover .concept-person img{width:100%;height:100%;object-fit:contain;object-position:bottom}#cover .concept-front{z-index:3;white-space:nowrap}#cover .concept-back{z-index:1;white-space:nowrap}#cover .concept-year{z-index:1}#cover .concept-info,#cover .concept-date{z-index:4;font:600 12px/1.6 'Be Vietnam Pro',sans-serif;letter-spacing:.1em}@media(max-width:700px){#cover .concept-info,#cover .concept-date{font-size:9px}}` });
    await page.locator('#cover img').waitFor();
    const directory = `artifacts/v3/concepts/${name}`;
    mkdirSync(directory, { recursive: true });
    await page.locator('#cover').screenshot({ path: `${directory}/${size.name}.png` });
    await page.close();
  }
}
await browser.close();
