import { bookOf } from '../../core/book.ts';
import { range } from '../../core/ask.ts';
import { rupees, shortDate } from '../../core/format.ts';
import { dayKey } from '../../core/money.ts';
import type { Money } from '../../core/screen.ts';
import { plain } from '../../core/subscriptions.ts';
import { financeWord, isThing, matching } from '../../core/things.ts';
import { spelled } from '../../core/when.ts';
import { brandIn } from '../../core/where.ts';
import type { Period } from '../../i18n/plan.ts';
import { maskName } from '../names.ts';
import { namesIn, type ToolCtx, type World } from './context.ts';
import { categoryWords } from '../../i18n/words.ts';

/** Turns what a call says into the payments it is about, and puts right what a model or a microphone often gets wrong. */

export type Filters = {
  period?: string; from?: string; to?: string; budget?: string; names?: string[]; without?: string[]; above?: number; below?: number;
  days?: Money['days']; time?: Money['time'];
};
/** `notes` tell the model what was read another way, so that it can say so. */
export type Which = { of: Money; notes: string[] } | { problem: string };

const tight = (s: string) => plain(spelled(s)).replace(/ /g, '');
/** How many letters must change to make one word of the other. */
export function lettersApart(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
const mayDiffer = (n: number) => (n <= 4 ? 1 : n <= 7 ? 2 : 3);

export type Found = { budget: string } | { name: string; was?: string } | { near: string[] };
/** The budget or the place somebody means by a word: as it is written, by what it begins with, or the nearest they have paid. */
export function placeSaid(said: string, l: Pick<World, 'spends' | 'categories'>): Found {
  const key = plain(spelled(said));
  const budget = l.categories.find((c) => c.id === said || plain(c.name) === key);
  if (budget) return { budget: budget.id };
  const places = new Map<string, { name: string; count: number }>();
  for (const e of bookOf(l.spends).rows) if (e.paid) { const p = places.get(e.key) ?? { name: e.name, count: 0 }; p.count++; places.set(e.key, p); }
  const exact = places.get(key);
  if (exact) return { name: exact.name };
  const word = tight(said);
  const heard = new Set(matching(said, l.spends));
  const [only, ...others] = [...new Set(bookOf(l.spends).rows.flatMap((e) => (e.paid && heard.has(e.s) ? [e.key] : [])))];
  if (financeWord(said) || isThing(key) || brandIn(said) || others.length) return { name: said };
  // "Rapid" finds Rapido already, and he should still call it by its name.
  if (only) return lettersApart(word, tight(only)) <= mayDiffer(word.length) ? { name: places.get(only)!.name, was: said } : { name: said };
  const all = [...places].map(([k, p]) => ({ ...p, key: tight(k) })).sort((a, b) => b.count - a.count);
  const starts = word.length >= 4 ? all.filter((p) => p.key.startsWith(word)) : [];
  if (starts.length === 1) return { name: starts[0].name, was: said };
  const close = all.map((p) => ({ p, d: lettersApart(word, p.key) })).filter((x) => x.p.key.length > 2 && x.d <= Math.min(mayDiffer(word.length), mayDiffer(x.p.key.length)) && x.d < word.length / 2).sort((a, b) => a.d - b.d || b.p.count - a.p.count)[0];
  return close ? { name: close.p.name, was: said } : { near: all.slice(0, 8).map((p) => p.name) };
}

/** Words that are in many names and say nothing about which one is meant. */
const COMMON = /^(plan|membership|subscription|mutual|fund|life|finance|store|shop|market|payment|bank|corner|stall|weekly|monthly|music plan|hdfc|icici|axis|sbi|kotak|the|and|for|tea)$/;
const WRITTEN: [RegExp, string][] = [[/म्यू?[ज]़?ि?क/g, 'music'], [/क्लाउड/g, 'cloud'], [/स्टोरेज/g, 'storage'], [/जिम/g, 'gym'], [/स्ट्रीमिंग/g, 'streaming']];
/** The places and charges they name by one word of it: "the music plan and cloud storage". */
export function placesIn(heard: string, names: string[]): string[] {
  const said = new Set(plain(spelled(WRITTEN.reduce((s, [r, w]) => s.replace(r, w), heard))).split(' '));
  return names.filter((n) => plain(n).split(' ').some((w) => w.length > 2 && !COMMON.test(w) && said.has(w)));
}

const PERIODS: Period[] = ['today', 'yesterday', 'this_week', 'last_week', 'this_month', 'last_month'];
const midnight = (key: string) => new Date(`${key}T00:00:00`);
/** A stretch with a name goes by its name, because only then is it held against the month before it. */
function stretch(f: Filters, now: Date): Pick<Money, 'period' | 'span'> | { problem: string } {
  if (f.period !== 'custom') return { period: PERIODS.find((p) => p === f.period) ?? 'this_month' };
  const [from, asked] = [f.from!, f.to!];
  const today = dayKey(now);
  if (from > today) return { problem: `${from} is still to come. look reads the past. Use status for what is left and for bills.` };
  const to = asked > today ? today : asked;
  for (const period of ['this_month', 'last_month', 'today', 'yesterday', 'last_week'] as const) {
    const [start, end] = range(period, undefined, now);
    const last = dayKey(new Date(+end - 1));
    if (dayKey(start) === from && (to === last || (period === 'this_month' && to === today))) return { period };
  }
  return { period: 'this_month', span: { from, to } };
}

export function which(f: Filters, ctx: Pick<ToolCtx, 'l' | 'now' | 'talk'>): Which {
  const { l, now } = ctx;
  const when = stretch(f, now);
  if ('problem' in when) return when;
  const notes: string[] = [];
  const hide = (s: string) => maskName(s, l.spends, ctx.talk.names);
  let budget = f.budget;
  if (budget && !l.categories.some((c) => c.id === budget)) {
    const found = placeSaid(budget, l);
    if (!('budget' in found)) return { problem: `There is no budget "${budget}". The ids are ${l.categories.map((c) => c.id).join(', ')}. A shop goes in names.` };
    budget = found.budget;
  }
  const names: string[] = [];
  for (const said of f.names ?? []) {
    const found = placeSaid(said, l);
    if ('near' in found) return { problem: `They never paid "${hide(said)}". Places they pay: ${found.near.map(hide).join(', ')}. Ask which one they mean, or say there is no such payment.` };
    if ('budget' in found) { if (f.names!.length === 1 && !budget) budget = found.budget; else names.push(said); continue; }
    if (found.was) notes.push(`Read "${hide(found.was)}" as ${hide(found.name)}.`);
    names.push(found.name);
  }
  const without = (f.without ?? []).map((said) => { const found = placeSaid(said, l); return 'name' in found ? found.name : said; });
  return {
    notes,
    of: { ...when, ...(budget && { budget }), ...(names.length && { names }), ...(without.length && { without }), ...(f.above && { above: f.above }), ...(f.below && { below: f.below }), ...(f.days && { days: f.days }), ...(f.time && { time: f.time }) },
  };
}

const days = ([from, end]: [Date, Date], now: Date): [Date, Date] => [from, new Date(Math.min(+end - 1, +now))];
/** "1 to 28 Dec", which every result says, so an amount is never quoted for other days. */
export function datesOf(of: Money, now: Date): string {
  const [a, b] = days(range(of.period, of.span, now), now);
  if (dayKey(a) === dayKey(b)) return shortDate(a, 'en-IN');
  return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() ? `${a.getDate()} to ${shortDate(b, 'en-IN')}` : `${shortDate(a, 'en-IN')} to ${shortDate(b, 'en-IN')}`;
}
/** How many days it covers so far. */
export const daysOf = (of: Money, now: Date) => { const [a, b] = days(range(of.period, of.span, now), now); return Math.max(1, Math.round((+midnight(dayKey(b)) - +midnight(dayKey(a))) / 86_400_000) + 1); };
/** What a slice of payments is, in the words of the call. */
export function labelOf(of: Money, ctx: Pick<ToolCtx, 'l' | 'talk' | 'lang' | 'heard'>): string {
  const c = ctx.l.categories.find((x) => x.id === of.budget);
  const hide = (s: string) => maskName(s, ctx.l.spends, ctx.talk.names);
  return [
    of.names?.map(hide).join(' and ') ?? (of.budget ? `${c ? categoryWords(namesIn(ctx), c).name : of.budget} budget` : 'All spending'),
    of.without && `without ${of.without.map(hide).join(' and ')}`, of.above && `above ${rupees(of.above)}`, of.below && `below ${rupees(of.below)}`, of.days, of.time && (of.time === 'night' ? 'at night' : `in the ${of.time}`),
  ].filter(Boolean).join(', ');
}
