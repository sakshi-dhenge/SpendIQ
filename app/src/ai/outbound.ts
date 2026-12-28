import type { Request, SearchRequest } from './agent/types.ts';
import type { Sheet } from '../brain/forAI.ts';
import type { Fact } from '../core/about.ts';
import type { Ledger } from '../core/ask.ts';
import { bookOf, groupOf, isSpent, monthOf } from '../core/book.ts';
import { leftOver, payeeKey } from '../core/learned.ts';
import type { Kind } from '../core/merchants.ts';
import { categoryState, dayKey, fromMail, goalState, hasGoal } from '../core/money.ts';
import { monthsOf } from '../core/months.ts';
import { draw, type Money, type Screen } from '../core/screen.ts';
import { plain } from '../core/subscriptions.ts';
import { digits, spelled } from '../core/when.ts';
import type { ShopFacts } from '../core/shopping.ts';
import type { Lang, Spend } from '../core/types.ts';
import { merchantName, type CategoryHint, type DocumentKind, type ShopAsk } from '../services/types.ts';
import { knowsFor } from './knows.ts';
import { everyone, maskWords, newNames, whoIs, type Names } from './names.ts';
import { spokenText } from './spoken.ts';
import { MOST, type Brief, type Closer, type Out, type Question, type Row } from './wire.ts';

/**
 * The only door to our server. Everything that leaves the phone is made here, and `services/live.ts` takes nothing else.
 * Shops, dates, amounts, budgets and the goal may go. People, health places and payees we don't recognise go as tags.
 * Email addresses, phone numbers, UPI IDs and account digits never go, and neither do balances and pay.
 */

const PRIVATE = /@|\p{Nd}{6}/u;
/** The last look at every piece of text, whichever part of the app wrote it. The server refuses the same. */
function sealed<T>(value: T): Out<T> {
  const check = (x: unknown): void => {
    if (typeof x === 'string' && PRIVATE.test(x)) throw new Error('Held back: it may say who somebody is');
    if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { check(k); check(v); }
  };
  check(value);
  return value as Out<T>;
}

/** What they said, without who it is about. */
export const mask = (heard: string, spends: Spend[], names: Names): Out<string> => sealed(maskWords(heard, spends, names).trim().slice(0, MOST.heard));

/** Everything in a brief that comes from their payments. It stays the same through a conversation, so {p1} is one shop. */
export type Month = Omit<Brief, 'knows'>;
/**
 * This month beside the last one, both up to today's date. When the last month wasn't seen whole it is missing from `months`,
 * and every `last` is 0.
 */
export function monthFor(l: Ledger, now: Date, names: Names): Month {
  const { rows, months: byMonth } = bookOf(l.spends);
  const months = monthsOf(l.spends, now);
  const upTo = (ago: number) => (ago && !months[ago]?.whole ? [] : byMonth.get(monthOf(now) - ago) ?? []).filter((e) => isSpent(e) && Number(e.day.slice(8)) <= now.getDate());
  const [mine, before] = [upTo(0), upTo(1)];
  const total = (all: typeof rows) => Math.round(all.reduce((n, e) => n + e.s.amount, 0));
  const places = new Map<string, { now: typeof rows; last: typeof rows }>();
  for (const [of, all] of [['now', mine], ['last', before]] as const) for (const e of all) {
    const p = places.get(e.key) ?? { now: [], last: [] };
    p[of].push(e);
    places.set(e.key, p);
  }
  const start = new Date(`${l.goal.startedOn}T00:00:00`);
  return {
    today: dayKey(now),
    budgets: l.categories.slice(0, MOST.budgets).map((c, i) => {
      const { spent, left } = categoryState(c, l.spends, now);
      return { ref: `b${i + 1}` as const, id: c.id, name: c.name, limit: Math.round(c.limit), spent: Math.round(spent), left: Math.round(left), last: total(before.filter((e) => e.s.categoryId === c.id)) };
    }),
    places: [...places.values()].map((p) => ({ e: (p.now[0] ?? p.last[0])!, now: total(p.now), times: p.now.length, last: total(p.last), lastTimes: p.last.length }))
      .sort((a, b) => b.now + b.last - a.now - a.last).slice(0, MOST.places)
      .map(({ e, ...sums }, i) => ({ ref: `p${i + 1}` as const, who: whoIs(e, l.spends, names), kind: e.kind ?? ('local' satisfies Kind), ...budgetOf(e, l), ...sums })),
    months: months.filter((m) => m.whole).slice(0, MOST.months).map((m) => ({ month: dayKey(m.at).slice(0, 7), spent: Math.round(m.spent) })),
    ...(hasGoal(l.goal) && { goal: { ...(l.goal.name.trim() && { name: maskWords(l.goal.name, l.spends, names) }), target: Math.round(l.goal.target), saved: goalState(l.goal, l.skips, now).saved, by: dayKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + Math.round(l.goal.planDays))) } }),
  };
}
export const briefFor = (l: Ledger, facts: Fact[], now: Date, names: Names, heard = '', month = monthFor(l, now, names)): Out<Brief> => sealed({ ...month, knows: knowsFor(facts, l, heard, now, names) });
const budgetOf = (e: Parameters<typeof groupOf>[0], l: Ledger) => { const id = groupOf(e, l.categories); return l.categories.some((c) => c.id === id) ? { budget: id } : {}; };

/** What a tool found, for the model: names as tags, and nothing in it that says who somebody is. */
export const resultOut = (text: string, spends: Spend[], names: Names): Out<string> =>
  sealed(maskWords(text.replace(/\S*@\S*/g, ''), spends, names, false).replace(/\p{Nd}{6,}/gu, '').trim());
/** Everything in it was masked where it was made. This is the last look at all of it together. */
export const requestFor = (r: Request): Out<Request> => sealed({ ...r, heard: r.heard.slice(0, MOST.heard) });
/**
 * A question for the web holds the question and never the person. Undefined when it names somebody, or a shop they paid
 * or an amount that they didn't bring up themselves. A year is no amount.
 */
export function searchOut(query: string, lang: Lang, heard: string, spends: Spend[]): Out<SearchRequest> | undefined {
  const text = query.normalize('NFC').trim();
  const said = ` ${plain(spelled(heard))} `;
  if (!text || PRIVATE.test(text) || maskWords(text, spends, newNames()) !== digits(text)) return undefined;
  const amounts = [...digits(text).matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, '')));
  if (amounts.some((n) => n >= 100 && !(n >= 1990 && n < 2100) && !new RegExp(`(?<!\\d)${n}(?!\\d)`).test(digits(heard).replace(/,/g, '')))) return undefined;
  const words = ` ${plain(spelled(text))} `;
  if (bookOf(spends).rows.some((e) => e.key.length > 3 && words.includes(` ${e.key} `) && !said.includes(` ${e.key} `))) return undefined;
  return sealed({ query: text.slice(0, 120), lang });
}

/** One thing they said earlier, already masked, and her sentence with its slots as they came. */
export type Turn = NonNullable<Question['before']>[number];
export const questionFor = (heard: Out<string>, lang: Lang, brief: Out<Brief>, last?: Out<Screen>, before: Turn[] = []): Out<Question> =>
  sealed({ heard, lang, brief, ...(before.length && { before }), ...(last && { last }) });

/** A place is new only when we had seen some weeks without it. On the first day of a ledger every place would be. */
const NEW_AFTER = 30 * 86_400_000;

/** The payments a question needs, the latest first, and which payment each row is. */
export function rowsFor(money: Money, l: Ledger, now: Date, names: Names): { rows: Row[]; ids: string[] } {
  const list = draw({ as: 'list', of: money, order: 'latest' }, l, now);
  const ids = (list?.as === 'list' ? list.ids : []).slice(0, MOST.rows);
  const { byId, rows } = bookOf(l.spends);
  const first = new Map<string, number>();
  let began = Infinity;
  for (const e of rows) if (e.paid) { first.set(e.key, Math.min(first.get(e.key) ?? Infinity, e.ts)); began = Math.min(began, e.ts); }
  return { ids, rows: ids.map((id, n) => {
    const e = byId.get(id)!;
    const at = new Date(e.ts);
    const budget = l.categories.find((c) => c.id === budgetOf(e, l).budget)?.name;
    return { n, ...(e.ts === first.get(e.key) && e.ts - began >= NEW_AFTER && { new: true as const }), day: e.day, ...(e.part !== 'no_time' && { time: `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}` }), who: whoIs(e, l.spends, names), kind: e.kind ?? 'local', ...(budget && { budget }), amount: Math.round(e.s.amount) };
  }) };
}
export const closerFor = (heard: Out<string>, lang: Lang, rows: Row[]): Out<Closer> => sealed({ heard, lang, rows });

/**
 * Names of shops nothing could place, to be sorted. They are paid by card, since people are paid by UPI, and a name from an
 * email or from messages they no longer let us read isn't sent.
 */
export function namesToSort(spends: Spend[], now: Date, seen: ReadonlySet<string>, readsMessages: boolean): Out<string>[] {
  return leftOver(spends.filter((s) => !fromMail(s) && (readsMessages || s.source !== 'sms')), now).map((r) => r.merchant).filter((m) => merchantName(m) && !seen.has(payeeKey(m))).map(sealed);
}
/** The note for a tip already holds only the fixed words of `brain/forAI.ts`. */
export const sheetOut = (sheet: Sheet): Out<Sheet> => sealed(sheet);

export const jsonOut = (value: Out<object>): Out<string> => JSON.stringify(value) as Out<string>;
export const placesOut = (names: Out<string>[]): Out<string> => jsonOut(sealed({ names: [...new Set(names)] }));
type Upload = Blob | { uri: string };
function form(fields: Record<string, unknown>, file?: { name: string; part: Upload }): Out<FormData> {
  const out = new FormData();
  for (const [name, value] of Object.entries(sealed(fields))) out.append(name, typeof value === 'string' ? value : JSON.stringify(value));
  if (file) out.append(file.name, file.part as Blob);
  return out as Out<FormData>;
}
const hints = (cats: CategoryHint[]) => cats.map(({ id, name }) => ({ id, name }));
export const purchaseOut = (words: Out<string>, lang: Lang, cats: CategoryHint[]) => form({ text: words, lang, categories: hints(cats) });
export const answerOut = (words: Out<string>, lang: Lang, asked: string) => form({ text: words, lang, asked });
const TERMS = 40;
/** The names of their budgets and of the shops they use most, so a recording is written down with the right spelling. Nobody hidden is in it. */
export function termsOut({ spends, categories }: Pick<Ledger, 'spends' | 'categories'>): Out<string[]> {
  const { shown } = everyone(spends);
  const shops = new Map<string, { name: string; n: number }>();
  for (const e of bookOf(spends).rows) if (e.paid && shown.has(e.key) && e.kind !== 'cash') { const x = shops.get(e.key) ?? { name: e.name, n: 0 }; x.n++; shops.set(e.key, x); }
  const names = [...shops.values()].sort((a, b) => b.n - a.n).map((x) => x.name);
  return sealed([...new Set([...categories.map((c) => c.name), ...names])].filter((x) => x.length <= 40 && !/[@\p{N}\p{C}]/u.test(x)).slice(0, TERMS));
}
/** The recording goes as it is, whoever they talk about in it. The app says so before the first one. */
export const clipOut = (clip: Upload, lang: Lang, terms: Out<string[]>) => form({ lang, ...(terms.length && { terms }) }, { name: 'audio', part: clip });
/** A file they chose goes whole, because reading it is what they asked for. */
export const fileOut = (file: Upload, kind: DocumentKind, cats: CategoryHint[]) => form({ lang: 'en-IN', categories: hints(cats), kind }, { name: 'file', part: file });
export function shopOut(ask: ShopAsk, lang: Lang, facts: ShopFacts, spends: Spend[], names: Names) {
  const hide = (s: string) => maskWords(s, spends, names);
  const packs = facts.usualPacks && Object.fromEntries(Object.entries(facts.usualPacks).map(([k, v]) => [hide(k), v]));
  const what = ask.kind === 'text' ? { text: mask(ask.text, spends, names) }
    : { job: { ...ask.job, items: ask.job.items.map(({ assumedPack: _, ...item }) => ({ ...item, query: hide(item.query) })) } };
  return form({ ...what, lang, facts: { ...facts, ...(packs && { usualPacks: packs }) } });
}

/**
 * A line to be read aloud, with its amounts rounded and in words. Nothing comes back when it says who somebody is, or holds a
 * number we can't say: then the phone's own voice reads it, and it goes nowhere.
 */
export function voiceOut(text: string, lang: Lang, spends: Spend[]): Out<{ text: string; lang: Lang }> | undefined {
  const words = spokenText(text, lang);
  if (!words || maskWords(words, spends, newNames(), false) !== words.normalize('NFC')) return undefined;
  return sealed({ text: words, lang });
}
