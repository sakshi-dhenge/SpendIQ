/**
 * A sum the model asks for, such as "{total}/4" or "{goal.left}/5000". It says what to work out and never the result, so it
 * can't get one wrong. The phone fills in the amounts and does the arithmetic.
 */

/** What may stand in a sum. `total` and `count` are of its own payments, `left` and `limit` of its budget or of the whole month. */
/** A bill divided between people, and small enough for paise to matter. */
export const sharesOut = (sum: string, value: number) => sum.includes('/') && value < 10_000;
export const SUM_SLOTS = ['total', 'count', 'left', 'limit', 'goal', 'goal.left', 'goal.saved', 'goal.months', 'days.left'] as const;
export type SumSlot = (typeof SUM_SLOTS)[number];
export const isSlot = (s: string): s is SumSlot => (SUM_SLOTS as readonly string[]).includes(s);
/** A slot, or the id of an earlier result, such as {c1}. */
const PART = /\{[a-z.]+\d*\}|\d+(?:\.\d+)?|[-+*/()]/g;
const LONGEST = 120;

/** The parts of a sum, or nothing when something else stands in it. */
const partsOf = (said: string) => { const sum = said.replace(/(?<=\d),(?=\d)/g, ''); const parts = sum.match(PART) ?? []; return sum.length <= LONGEST && parts.join('') === sum.replace(/\s/g, '') ? parts : []; };
export const slotsIn = (sum: string) => partsOf(sum).filter((p) => p[0] === '{').map((p) => p.slice(1, -1));
export const numbersIn = (sum: string) => partsOf(sum).filter((p) => /^\d/.test(p)).map(Number);

/** The same sum with the brackets that hold no slot worked out: "{c1}/(5+1)" is a sixth of it, and reads and draws as one. */
export function folded(sum: string): string {
  const next = sum.replace(/\s/g, '').replace(/\((\{[^{}]+\}|\d+(?:\.\d+)?)\)/g, '$1').replace(/\(([^(){}]+)\)/g, (all, inner: string) => {
    const n = workOut(inner, () => undefined);
    return n !== undefined && Number.isInteger(n * 100) ? String(n) : all;
  });
  return next === sum ? sum : folded(next);
}

/** Undefined for a sum that isn't one, or that comes to nothing. */
export function workOut(sum: string, valueOf: (slot: string) => number | undefined): number | undefined {
  const parts = partsOf(sum);
  let i = 0;
  const one = (): number => {
    const p = parts[i++] ?? '';
    if (p === '(') { const n = all(); return parts[i++] === ')' ? n : NaN; }
    const slot = p.slice(1, -1);
    return p[0] === '{' ? valueOf(slot) ?? NaN : /^\d/.test(p) ? Number(p) : NaN;
  };
  const product = () => { let n = one(); while (parts[i] === '*' || parts[i] === '/') n = parts[i++] === '*' ? n * one() : n / one(); return n; };
  const all = (): number => { let n = product(); while (parts[i] === '+' || parts[i] === '-') n = parts[i++] === '+' ? n + product() : n - product(); return n; };
  const n = all();
  return parts.length > 2 && i === parts.length && Number.isFinite(n) && n > 0 ? n : undefined;
}

/** What it is made of, to read: "₹1,608 ÷ 4". */
export const written = (sum: string, show: (slot: string) => string, number: (n: number) => string) => partsOf(sum)
  .map((p) => (p[0] === '{' ? show(p.slice(1, -1)) : /^\d/.test(p) ? number(Number(p)) : p === '/' ? ' ÷ ' : p === '*' ? ' × ' : p === '+' ? ' + ' : p === '-' ? ' − ' : p)).join('');

const SPLIT = /\bsplit\b|\bper (?:head|person)\b|\bmy share\b|\beach (?:owe|pay)s?\b|\bhow much (?:do|does|did|should|will) (?:they|everyone|each|we) .*\b(?:owe|pay|give)\b|\bdivide\b|\bshare\b.*\b(?:with|between|among)\b|\bbaa?nt\w*|\bvaa?t(?:un|oon)\b|बाँट|बांट|वाट(?:ून|ा|प)|विभाग/i;
/** Whether they ask to share a bill with others. */
export const asksSplit = (heard: string) => SPLIT.test(heard);
/** One word for all of them, whoever is asking counted in: "तिघांत", "हम चारों में", "hum teeno". */
const GROUPS: [RegExp, number][] = [[/\bdon(?:o|on)\b|\bdogh\w*|दोनों|दोघ/i, 2], [/\bteen(?:o|on)\b|\btigh\w*|तीनों|तिघ/i, 3], [/\bcha+r(?:o|on)\b|\bcha?u?gh\w+|चारों|चौघ/i, 4]];
export const groupIn = (heard: string): number | undefined => GROUPS.find(([r]) => r.test(heard))?.[1];
/** One amount shared out, or taken several times, as `lit` of `all` equal blocks. */
export function blocksIn(sum: string): { lit: number; all: number } | undefined {
  const [first, how, by, ...more] = partsOf(sum);
  const n = Number(by);
  if (more.length || first?.[0] === '(' || !(Number.isInteger(n) && n >= 2 && n <= 24)) return undefined;
  return how === '/' ? { lit: 1, all: n } : how === '*' ? { lit: n, all: n } : undefined;
}
