import { numberWord, saidPrices, tokens } from '../services/parse.ts';

/**
 * A sum the model asks for, such as "{total}/4" or "{goal.left}/5000". It says what to work out and never the result, so it
 * can't get one wrong. The phone fills in the amounts and does the arithmetic.
 */

/** What may stand in a sum. `total` and `count` are of its own payments, `left` and `limit` of its budget or of the whole month. */
export const SUM_SLOTS = ['total', 'count', 'left', 'limit', 'goal', 'goal.left', 'goal.saved', 'goal.months', 'days.left'] as const;
export type SumSlot = (typeof SUM_SLOTS)[number];
export const isSlot = (s: string): s is SumSlot => (SUM_SLOTS as readonly string[]).includes(s);
/** A slot, or the id of an earlier result, such as {c1}. */
const PART = /\{[a-z.]+\d*\}|\d+(?:\.\d+)?|[-+*/()]/g;
const LONGEST = 120;

/** The parts of a sum, or nothing when something else stands in it. */
const partsOf = (sum: string) => { const parts = sum.match(PART) ?? []; return sum.length <= LONGEST && parts.join('') === sum.replace(/\s/g, '') ? parts : []; };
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

/** Days and weeks in a month and a year, and per cent. */
const CALENDAR = [30, 31, 52, 100, 365];
/** Whether every number in it is theirs. "With 14 friends" is 15 people, and up to a dozen is a count of people or months. */
export function maySum(sum: string, heard: string, earlier: string[] = []): boolean {
  const said = new Set([...saidPrices(heard), ...tokens(heard.toLowerCase()).flatMap((w) => numberWord(w) ?? []), ...earlier.flatMap(numbersIn)]);
  return slotsIn(sum).every(isSlot) && workOut(sum, () => 1) !== undefined
    && numbersIn(sum).every((n) => said.has(n) || said.has(n - 1) || (Number.isInteger(n) && n > 0 && n <= 12) || CALENDAR.includes(n));
}

/** What it is made of, to read: "₹1,608 ÷ 4". */
export const written = (sum: string, show: (slot: string) => string, number: (n: number) => string) => partsOf(sum)
  .map((p) => (p[0] === '{' ? show(p.slice(1, -1)) : /^\d/.test(p) ? number(Number(p)) : p === '/' ? ' ÷ ' : p === '*' ? ' × ' : p === '+' ? ' + ' : p === '-' ? ' − ' : p)).join('');

/** One amount shared out, or taken several times, as `lit` of `all` equal blocks. */
export function blocksIn(sum: string): { lit: number; all: number } | undefined {
  const [first, how, by, ...more] = partsOf(sum);
  const n = Number(by);
  if (more.length || first?.[0] === '(' || !(Number.isInteger(n) && n >= 2 && n <= 24)) return undefined;
  return how === '/' ? { lit: 1, all: n } : how === '*' ? { lit: n, all: n } : undefined;
}
