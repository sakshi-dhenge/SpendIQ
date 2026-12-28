import type { Tell } from '../core/about.ts';
import { BILL_KINDS } from '../core/aboutAnswer.ts';
import { dayKey } from '../core/money.ts';
import { wordsOf } from '../core/when.ts';
import { numberWord, saidPrices, tokens } from '../services/parse.ts';
import { MOST } from './wire.ts';

/** What the model says they told us, kept only when they really said it. */
export function checkTold(told: Tell[] | undefined, heard: string, now: Date, categories: { id: string }[]): Tell[] {
  const prices = saidPrices(heard);
  const words = new Set(wordsOf(heard));
  const said = (s: unknown) => typeof s === 'string' && s.length <= 60 && wordsOf(s).length > 0 && wordsOf(s).every((w) => words.has(w));
  const count = (n: number) => tokens(heard.toLowerCase()).some((w) => numberWord(w) === n);
  const isDay = (d: unknown) => Number.isInteger(d) && (d as number) >= 1 && (d as number) <= 31;
  return (Array.isArray(told) ? told : []).slice(0, MOST.knows).filter((t) => {
    if (t.key === 'goal') return said(t.value?.name) && (t.value.amount === undefined || prices.includes(t.value.amount)) && (t.value.by === undefined || (/^\d{4}-\d\d-\d\d$/.test(t.value.by) && t.value.by > dayKey(now)));
    if (t.key === 'payday') return t.value === 'last' || isDay(t.value);
    if (t.key === 'pay') return prices.includes(t.value);
    if (t.key === 'bill') return (BILL_KINDS as readonly string[]).includes(t.subject) && prices.includes(t.value?.amount) && (t.value.day === undefined || isDay(t.value.day));
    // "With three friends" is four people.
    if (t.key === 'splits') return categories.some((c) => c.id === t.subject) && t.value > 1 && (count(t.value) || count(t.value - 1));
    return t.key === 'worth' && (t.value === 'yes' || t.value === 'no') && said(t.subject);
  });
}
