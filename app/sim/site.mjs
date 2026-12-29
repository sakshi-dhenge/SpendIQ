// Run on the local web export with vm-try.sh (see sim/README.md).
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const { BASE, CHROME, OUT } = process.env;
if (new URL(BASE).hostname !== 'localhost') throw Error('Use a local build with no coach server');
const browser = await chromium.launch({ executablePath: CHROME });

const gallery = ['home', 'shop', 'save', 'goal', 'plan', 'story', 'calendar', 'dark'];
const site = ['shop', 'upi', 'ask', 'goal', 'story', 'calendar'];
const originals = new Map();

// Keep the original 2× pixels. The illustrated story needs more compression than text.
async function webp(page, name) {
  const png = await page.screenshot();
  const source = 'data:image/png;base64,' + png.toString('base64');
  if (gallery.includes(name)) originals.set(name, source);
  if (gallery.includes(name) && !site.includes(name)) return;
  const data = await page.evaluate(async ({src, collage}) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    canvas.getContext('2d').drawImage(img, 0, 0);
    for (let quality = 90; quality >= 30; quality -= 5) {
      const url = canvas.toDataURL('image/webp', quality / 100);
      if (collage || url.length < 80000) return url.split(',')[1];
    }
    throw Error('Image exceeds 60 KB');
  }, { src: source, collage: name === 'look' });
  const file = Buffer.from(data, 'base64');
  console.log(name, file.length);
  writeFileSync(OUT + '/' + name + '.webp', file);
}

async function screen(name, route, expected) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
    colorScheme: name === 'dark' ? 'dark' : 'light', reducedMotion: 'reduce',
  });
  await p.route('**/*', (r) => r.request().url().startsWith(BASE + '/') ? r.continue() : r.abort());
  if (route === '/') {
    await p.addInitScript(() => {
      localStorage.setItem('spendiq-person', JSON.stringify({ state: { id: 'sample', met: true }, version: 0 }));
    });
  }
  await p.goto(BASE + route);
  if (name === 'dark') {
    await p.getByText(expected).first().waitFor({ timeout: 12000 });
    await p.evaluate(() => { const s = JSON.parse(localStorage.spendiq); s.state.profile.look = 'dark'; localStorage.spendiq = JSON.stringify(s); });
    await p.reload();
  }
  await p.getByText(expected).first().waitFor({ timeout: 12000 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(1200); // Let the chart and the selected story page settle.
  await webp(p, name);
  if (name === 'shop') {
    await p.getByText('View cart').click();
    await p.waitForTimeout(550); // The shop ignores a second tap for 450 ms.
    await p.getByText(/Pay\s+₹500/).first().click();
    await p.getByText(/Paying\s+Swiggy/).waitFor();
    await p.getByLabel(/SpendIQ.*₹840.*Before you pay/i).waitFor();
    await webp(p, 'upi');
  }
  await p.close();
}

// Use the full-resolution captures to keep the README clear even on a wide screen.
async function overview() {
  const p = await browser.newPage({ viewport: { width: 2204, height: 2258 } });
  await p.setContent(`
    <style>
      body { margin:64px; background:#eef1f6; display:grid; grid-template-columns:repeat(4,480px); gap:52px; }
      img { width:480px; height:1039px; border-radius:44px; box-shadow:0 14px 44px #28345029; }
    </style>
    ${gallery.map((name) => `<img src="${originals.get(name)}" alt="${name}">`).join('')}`);
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await webp(p, 'look');
  await p.close();
}

// Bake the two layers of Backdrop into one small picture per theme.
const asset = (name) => 'data:image/webp;base64,' + readFileSync(name + '.webp', 'base64');
async function sky(name) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await p.setContent(`<body style="background: url(${asset(name + '-clouds')}) center/118.46% 100%, url(${asset(name)}) center/100% 100%">`);
  await webp(p, name);
  await p.close();
}

async function share() {
  const p = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  // Use the same fonts as the app, already loaded by the export.
  await p.goto(BASE + '/shop');
  await p.getByText(/View\s+cart/).first().waitFor();
  await p.evaluate(({ sky, shop }) => {
    document.body.innerHTML = `
      <style>
        body { margin:0; color:#14161c; background:url(${sky}) center/100% 100%; font:28px/1.35 Figtree_400Regular; }
        main { margin:64px; width:600px; }
        header { font:36px Figtree_600SemiBold; letter-spacing:-1px; }
        h1 { font:78px/1.03 Figtree_600SemiBold; letter-spacing:-4px; margin:60px 0 32px; }
        img { position:absolute; right:72px; top:48px; width:390px; border:12px solid #101211; border-radius:56px; box-shadow:0 32px 72px #181c3840; }
      </style>
      <main><header>SpendIQ</header><h1>Your budget<br>speaks up<br>before you pay.</h1>
      Try the Swiggy demo.<br>Ask Chanakya in 11 languages.</main>
      <img src="${shop}" alt="">`;
    return document.images[0].decode();
  }, { sky: asset(OUT + '/evening'), shop: asset(OUT + '/shop') });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: OUT + '/share.jpg', quality: 80 });
  await p.close();
}

try {
  await sky('evening');
  await Promise.all([
    screen('home', '/', 'Free to save'),
    screen('dark', '/', 'Free to save'),
    screen('goal', '/goal', 'by 26 Feb'),
    screen('calendar', '/calendar', 'Where it went'),
  ]);
  const ask = (name, question, expected) => screen(name, '/ask?q=' + encodeURIComponent(question), expected);
  await Promise.all([
    screen('story', '/recap?look=story&page=5', '6 orders'),
    ask('save', 'How can I save more?', 'One fewer food order'),
    ask('plan', '31 ko dosto ke saath dinner, 1200', 'Make these changes'),
  ]);
  await Promise.all([
    screen('shop', '/shop', '₹840 left for food'),
    ask('ask', 'Swiggy vs Zomato', 'From 10 payments'),
  ]);
  await overview();
  await share();
} finally {
  await browser.close();
}
