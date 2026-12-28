import type { AskRoute } from '../../core/ask.ts';
import { digits } from '../../core/when.ts';
import { paidIn, saysNo } from '../../services/paid.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import type { CategoryHint } from '../../services/types.ts';

type Paid = Extract<AskRoute, { kind: 'log' }>;

// Common transcriptions in the other script. The price reader still does all the arithmetic.
const spoken = new Map<string, string>([
  ['vis vees ट्वेंटी ट्वेन्टी', 'twenty'], ['थर्टी', 'thirty'], ['फोर्टी फॉर्टी', 'forty'],
  ['pannas फिफ्टी', 'fifty'], ['सिक्स्टी', 'sixty'], ['सेवेंटी', 'seventy'], ['ainshi aenshi ainsee एटी एइटी', 'eighty'],
  ['navvad नाइंटी', 'ninety'], ['shambhar shambar हंड्रेड', 'hundred'], ['थाउज़ेंड', 'thousand'],
  ['वन', 'one'], ['don टू', 'two'], ['थ्री', 'three'], ['deed', 'dedh'], ['rupe rupye', 'rupees'],
].flatMap(([words, value]) => words.split(' ').map(w => [w, value] as const)));

/** Accept a list only as a whole. Neither half of a comparison or an unfinished list is a payment. */
export function paymentsIn(heard: string, cats: CategoryHint[], now: Date): Paid[] | undefined {
  if (saysNo(heard) || /[?？]|\b(?:maybe|perhaps|compare|versus|vs|or|split|budget|instead|plan|save|tomorrow|shayad|agar)\b|बजट|बजेट|शायद|अगर|कदाचित|उद्या/i.test(heard)) return;
  const text = digits(heard).toLowerCase().replace(/(\d),(?=\d)/g, '$1')
    .replace(/[\p{L}\p{M}]+/gu, w => spoken.get(w) ?? w)
    .replace(/(hundred|thousand) and /g, '$1 ');
  let parts = text.split(/[,;।]|\.(?!\d)|(?:^|\s)(?:and|aur|ani|aani|और|आणि)(?=\s)/).map(s => s.trim()).filter(Boolean);
  if (parts.length === 1 && saidPrices(text).length > 1) {
    // Speech recognition can omit all punctuation in "chai twenty auto eighty".
    const words = text.split(/\s+/);
    const starts = words.flatMap((w, i) => guessCategory(w, cats) ? [i] : []);
    parts = starts.map((start, i) => words.slice(i ? start : 0, starts[i + 1]).join(' '));
  }
  if (parts.length < 2) return;
  const rows: Paid[] = [];
  for (const part of parts) {
    const row = paidIn(part, cats, now);
    if (!row?.categoryId || saidPrices(part).length !== 1) return;
    rows.push(row);
  }
  return rows;
}
