// Measures cold-cache load speed on laptop (1440x900) and phone (390x844, 4x CPU) over 10 Mbit/s + 60 ms RTT.
// Run via vm-try.sh: SLOT=faster sh $T/vm-try.sh shot app/sim/speed.mjs /private/tmp/claude-506/speed-out
import { writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';

const { chromium } = await import(process.env.PW_CORE || 'playwright-core');

const { BASE, CHROME, OUT } = process.env;
if (!BASE || !CHROME || !OUT) throw Error('BASE, CHROME and OUT must be set');
const origin = new URL(BASE).origin;
const RUNS = Number(process.env.RUNS || 5);
const PRECOMPRESSED = new Set(['.webp', '.png', '.jpg', '.jpeg', '.woff2', '.ico']);

const br = (buf, quality) =>
  brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: quality } }).length;

const wireCache = new Map();
const wireOf = (url, buf) => {
  const key = new URL(url).pathname;
  const hit = wireCache.get(key);
  if (hit) return hit;
  const ext = extname(key).toLowerCase();
  const sz = PRECOMPRESSED.has(ext)
    ? { raw: buf.length, br5: buf.length, br11: buf.length }
    : { raw: buf.length, br5: br(buf, 5), br11: br(buf, 11) };
  wireCache.set(key, sz);
  return sz;
};

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

const PROFILES = [
  {
    name: 'laptop',
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    cpu: 1,
    cta: 'Set up my month',
    afterClick: async (page) => {
      await page.getByText('Set up my month', { exact: true }).first().waitFor({ state: 'hidden', timeout: 8000 });
    },
  },
  {
    name: 'phone',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    cpu: 4,
    cta: 'Start with my own month',
    afterClick: async (page) => {
      await page.waitForFunction(() => location.pathname === '/setup', null, { timeout: 8000 });
    },
  },
];

const browser = await chromium.launch({ executablePath: CHROME });

async function measureOnce(profile) {
  const ctx = await browser.newContext({
    viewport: profile.viewport,
    deviceScaleFactor: profile.deviceScaleFactor,
    reducedMotion: 'reduce',
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 60,
    downloadThroughput: (10 * 1000 * 1000) / 8,
    uploadThroughput: (10 * 1000 * 1000) / 8,
  });
  if (profile.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });

  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (u.includes('/v1/') || !u.startsWith(origin + '/')) return route.abort();
    return route.continue();
  });

  const files = new Map();
  let collecting = true;
  page.on('response', async (res) => {
    if (!collecting) return;
    const u = res.url();
    if (!u.startsWith(origin + '/')) return;
    try {
      const buf = await res.body();
      files.set(u, wireOf(u, buf));
    } catch {}
  });

  await page.addInitScript((ctaText) => {
    window.__perf = { fcp: null, longTasks: 0, longTaskCount: 0, ctaVisible: null };
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (e.name === 'first-contentful-paint' && window.__perf.fcp === null) window.__perf.fcp = e.startTime;
        }
      }).observe({ type: 'paint', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          window.__perf.longTasks += e.duration;
          window.__perf.longTaskCount += 1;
        }
      }).observe({ type: 'longtask', buffered: true });
    } catch {}
    const check = () => {
      if (window.__perf.ctaVisible !== null) return;
      const root = document.getElementById('root');
      if (!root) return;
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        if (n.nodeValue && n.nodeValue.trim() === ctaText) {
          const el = n.parentElement;
          if (el) {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            if (r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0) {
              window.__perf.ctaVisible = performance.now();
              return;
            }
          }
        }
      }
    };
    const mo = new MutationObserver(() => requestAnimationFrame(check));
    addEventListener('DOMContentLoaded', () => {
      check();
      const root = document.getElementById('root');
      if (root) mo.observe(root, { childList: true, subtree: true, characterData: true, attributes: true });
    });
  }, profile.cta);

  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  const btn = page.getByText(profile.cta, { exact: true }).first();
  await btn.waitFor({ state: 'visible', timeout: 30000 });
  const visibleAt = await page.evaluate(() => window.__perf.ctaVisible ?? performance.now());

  // Stop counting initial-load bytes before we tap and potentially trigger a new route.
  await page.waitForTimeout(100);
  collecting = false;

  const beforeLong = await page.evaluate(() => ({
    fcp: window.__perf.fcp,
    longTasks: window.__perf.longTasks,
    longTaskCount: window.__perf.longTaskCount,
  }));

  // Click as soon as visible; if an early shell ignores it, retry until the tap takes effect.
  let tappedAt = null;
  for (let i = 0; i < 40; i++) {
    try {
      await btn.click({ timeout: 2000 });
    } catch {}
    try {
      await Promise.race([
        profile.afterClick(page),
        new Promise((_, rej) => setTimeout(() => rej(new Error('wait')), 1500)),
      ]);
      tappedAt = await page.evaluate(() => performance.now());
      break;
    } catch {}
  }
  if (tappedAt === null) throw Error(`CTA "${profile.cta}" did not respond on ${profile.name}`);

  const total = { raw: 0, br5: 0, br11: 0 };
  const breakdown = [];
  for (const [u, sz] of files) {
    total.raw += sz.raw;
    total.br5 += sz.br5;
    total.br11 += sz.br11;
    breakdown.push({ path: new URL(u).pathname, ...sz });
  }
  breakdown.sort((a, b) => b.br5 - a.br5);

  await ctx.close();
  return {
    fcp: Math.round(beforeLong.fcp ?? 0),
    visible: Math.round(visibleAt),
    tappable: Math.round(tappedAt - 100), // subtract the 100ms byte-settle wait before tapping
    longTasks: Math.round(beforeLong.longTasks),
    longTaskCount: beforeLong.longTaskCount,
    rawKB: +(total.raw / 1024).toFixed(1),
    br5KB: +(total.br5 / 1024).toFixed(1),
    br11KB: +(total.br11 / 1024).toFixed(1),
    errors,
    breakdown,
  };
}

async function takeShot(profile) {
  const ctx = await browser.newContext({
    viewport: profile.viewport,
    deviceScaleFactor: profile.deviceScaleFactor,
    reducedMotion: 'reduce',
  });
  const page = await ctx.newPage();
  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (u.includes('/v1/') || !u.startsWith(origin + '/')) return route.abort();
    return route.continue();
  });
  await page.goto(BASE + '/');
  await page.getByText(profile.cta, { exact: true }).first().waitFor({ state: 'visible', timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${profile.name}.png` });
  await ctx.close();
}

const report = {};
try {
  for (const profile of PROFILES) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await measureOnce(profile));
    report[profile.name] = {
      median: {
        fcp: median(runs.map((r) => r.fcp)),
        visible: median(runs.map((r) => r.visible)),
        tappable: median(runs.map((r) => r.tappable)),
        longTasks: median(runs.map((r) => r.longTasks)),
        rawKB: median(runs.map((r) => r.rawKB)),
        br5KB: median(runs.map((r) => r.br5KB)),
        br11KB: median(runs.map((r) => r.br11KB)),
      },
      errors: runs.flatMap((r) => r.errors),
      runs: runs.map(({ breakdown, ...r }) => r),
      files: runs[0].breakdown,
    };
    await takeShot(profile);
  }
  writeFileSync(`${OUT}/speed.json`, JSON.stringify(report, null, 2));
  for (const name of Object.keys(report)) {
    const m = report[name].median;
    console.log(`${name}: raw=${m.rawKB}KB br5=${m.br5KB}KB br11=${m.br11KB}KB FCP=${m.fcp}ms visible=${m.visible}ms tappable=${m.tappable}ms long=${m.longTasks}ms errs=${report[name].errors.length}`);
    for (const f of report[name].files.slice(0, 8)) {
      console.log(`  ${f.br5} br5 (${f.raw} raw) ${f.path}`);
    }
  }
} finally {
  await browser.close();
}
