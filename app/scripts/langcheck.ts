// node scripts/langcheck.ts ta: compares src/i18n/ta with the English tables: missing lines, English or Hindi left in, lost numbers.
import { existsSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';


const SCRIPT: Record<string, RegExp> = { bn: /[\u0980-\u09ff]/, ta: /[\u0b80-\u0bff]/, te: /[\u0c00-\u0c7f]/, kn: /[\u0c80-\u0cff]/, ml: /[\u0d00-\u0d7f]/, gu: /[\u0a80-\u0aff]/, pa: /[\u0a00-\u0a7f]/, od: /[\u0b00-\u0b7f]/ };
const code = process.argv[2];
const own = SCRIPT[code];
if (!own) throw new Error(`One of ${Object.keys(SCRIPT).join(', ')}`);
const I18N = join(import.meta.dirname, '../src/i18n');
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : f.name.endsWith('.ts') && !f.name.includes('.test') ? [join(dir, f.name)] : []));
const others = Object.keys(SCRIPT);
const english = files(I18N).filter((f) => !others.includes(relative(I18N, f).split('/')[0]) && !/useCopy|every/.test(f));

let bad = 0;
const say = (at: string, what: string) => { bad++; console.log(`${at}: ${what}`); };
const LATIN = /[A-Za-z]{4,}/g;
/** Words people say in English in every language, and names. */
const FINE = /^(UPI|SMS|EMI|ATM|PDF|SIP|OTP|HDFC|ICICI|Sarvam|SpendIQ|Gmail|Google|WhatsApp|Swiggy|Zomato|Amazon|Android|iPhone|Lite|AutoPay|Autopay|NACH|CIBIL|FASTag|NEFT|IMPS|Shortcuts|Apple|Netflix|Spotify|Uber|Blinkit|Zepto|Flipkart|Myntra|https?|spendiq|YouTube)$/;
function text(at: string, en: string, it: string) {
  if (/[\u0900-\u0963\u0966-\u097f]/.test(it)) say(at, `Hindi left in: ${it}`);
  for (const [k, r] of Object.entries(SCRIPT)) if (k !== code && r.test(it)) say(at, `letters of ${k}: ${it}`);
  const left = (it.match(LATIN) ?? []).filter((w) => !FINE.test(w) && en.includes(w));
  if (!own.test(it) && /[A-Za-z]{4}/.test(en) && left.length) say(at, `still English: ${it}`);
  const n = (s: string) => (s.match(/\d+/g) ?? []).sort().join();
  // An amount said aloud is in words in English, and may be in digits here.
  if (n(en) !== n(it) && !/\bhundred\b/.test(en)) say(at, `numbers differ: "${en}" / "${it}"`);
}
function walk(at: string, en: unknown, it: unknown) {
  if (it === undefined) return say(at, 'missing');
  if (typeof en !== typeof it) return say(at, `is ${typeof it} and not ${typeof en}`);
  if (typeof en === 'string') return text(at, en, it as string);
  if (typeof en === 'function') {
    if (en.length !== (it as () => void).length) console.log(`${at}: note, takes ${(it as () => void).length} and not ${en.length} values`);
    const body = String(it);
    if (/[\u0900-\u0963\u0966-\u097f]/.test(body)) say(at, 'Hindi left in');
    if (!own.test(body) && /[a-z]{4,} [a-z]{3,}/.test(String(en)) && /[`'"][^`'"]*[a-z]{4,} [a-z]{3,}/.test(body)) say(at, `still English: ${body.slice(0, 120)}`);
    return;
  }
  if (Array.isArray(en)) { if (en.length !== (it as unknown[]).length) say(at, `has ${(it as unknown[]).length} and not ${en.length}`); en.forEach((x, i) => (it as unknown[])[i] !== undefined && walk(`${at}[${i}]`, x, (it as unknown[])[i])); return; }
  if (en && typeof en === 'object') for (const [k, v] of Object.entries(en)) walk(`${at}.${k}`, v, (it as Record<string, unknown>)[k]);
}
const all = await import(join(I18N, code, 'index.ts')).catch(() => ({}));
let done = 0, waiting: string[] = [];
for (const f of english) {
  const name = relative(I18N, f);
  const tables = Object.entries(await import(f)).filter(([, v]) => !!v && typeof v === 'object' && 'en-IN' in (v as object));
  if (!tables.length) continue;
  const mine = join(I18N, code, name);
  if (!existsSync(mine)) { waiting.push(name); continue; }
  const words = await import(mine);
  for (const [k] of tables) if (words[k] && !(k in all)) say(name, `${k} isn't in ${code}/index.ts, so the app doesn't show it`);
  for (const [k, v] of tables) walk(`${name} ${k}`, (v as Record<string, unknown>)['en-IN'], words[k]);
  done++;
}
console.log(`${done} files read, ${bad} to look at. Not written yet: ${waiting.join(', ') || 'none'}`);
process.exitCode = bad ? 1 : 0;
