import { isNameless } from './details.ts';
import { bookOf, groupOf, isSpent, monthOf, outside, type Entry } from './book.ts';
import { keptApart, NO_BUDGET, placeOf, type Kind } from './merchants.ts';
import type { Category, Spend } from './types.ts';

export { looseOf, type Loose } from './book.ts';

export type WherePlace = { name: string; total: number; count: number; last: string };
export type Where = { kind: Kind; total: number; count: number; places: WherePlace[] }[];

const largest = (a: { total: number }, b: { total: number }) => b.total - a.total;

const inMonth = (spends: Spend[], now: Date) => (bookOf(spends).months.get(monthOf(now)) ?? []).filter((e) => e.ts <= +now);

/** All money already paid this month, including repeat charges and only our share of split bills. */
export const whereItWent = (spends: Spend[], now: Date): Where => byKind(inMonth(spends, now).filter((e) => e.paid));
/** Regular payments are kept out, as they are from the month's total everywhere else. */
export const spentWhere = (spends: Spend[], now: Date): Where => byKind(inMonth(spends, now).filter(isSpent));

function byKind(entries: Entry[]): Where {
  const groups = new Map<Kind, Map<string, WherePlace>>();
  for (const { s, ts, key, name, kind = 'local' } of entries) {
    const places = groups.get(kind) ?? new Map<string, WherePlace>();
    groups.set(kind, places);
    const row = places.get(key) ?? { name, total: 0, count: 0, last: s.at };
    row.total += s.amount;
    row.count++;
    if (ts > Date.parse(row.last)) row.last = s.at;
    places.set(key, row);
  }
  return Array.from(groups, ([kind, rows]) => {
    const places = [...rows.values()].sort(largest);
    const total = places.reduce((sum, row) => sum + row.total, 0);
    const count = places.reduce((sum, row) => sum + row.count, 0);
    return { kind, total, count, places };
  }).sort(largest);
}

/** Rent to a person or an electricity bill would hide everything they chose to buy, so these stand apart. */
const APART: Kind[] = ['person', 'cash', 'bills', 'invest', 'insurance', 'loan'];
const chosen = (rows: Where): Where => rows.filter((r) => !APART.includes(r.kind));

/** The shops and apps that got the most. A payee we can't place isn't named as one. */
export const topPlaces = (rows: Where): (WherePlace & { kind: Kind })[] =>
  chosen(rows).filter((r) => r.kind !== 'local').flatMap((r) => r.places.map((p) => ({ ...p, kind: r.kind }))).sort((a, b) => b.total - a.total);

/** The same for one budget. */
export const mostOf = (id: string, spends: Spend[], categories: Category[], now: Date): SplitPlace[] =>
  splitOf(spends, categories, now).find((x) => x.id === id)?.places.filter((p) => p.kind && p.kind !== 'local' && !APART.includes(p.kind)) ?? [];

/** `from` is every spelling the bank used, so all of them move together. */
export type SplitPlace = WherePlace & { kind?: Kind; from: string[]; by?: 'ai' | 'you'; /** Its payments, so a list of them always adds up to `total`. */ ids: string[] };
/** `id` is a budget's id, or a `Loose`. */
export type Split = { id: string; total: number; count: number; places: SplitPlace[] }[];

/** Nobody knows yet what this was, so it may belong to any budget. */
export const isUnsorted = (s: Spend): boolean => s.categoryId === NO_BUDGET && !s.repeats && !keptApart(s) && outside(s) === 'unsorted';

/** The month by what it went on, and in each part where. A budget the person chose always wins over what the name says. */
export const splitOf = (spends: Spend[], categories: Category[], now: Date) => split(spends, categories, now, false);
export const apartOf = (spends: Spend[], now: Date) => split(spends, [], now, true);

function split(spends: Spend[], categories: Category[], now: Date, apart: boolean): Split {
  const groups = new Map<string, Map<string, SplitPlace>>();
  for (const e of inMonth(spends, now)) {
    if (apart ? !(e.paid && e.apart) : !isSpent(e)) continue;
    const { s, key, name, kind } = e;
    const id = e.apart ?? groupOf(e, categories);
    const places = groups.get(id) ?? new Map<string, SplitPlace>();
    groups.set(id, places);
    const row = places.get(key) ?? { name, kind, total: 0, count: 0, last: s.at, from: [], ids: [], ...(s.place && { by: s.place.by }) };
    places.set(key, row);
    row.total += s.amount;
    row.count++;
    if (s.at > row.last) row.last = s.at;
    row.ids.push(s.id);
    if (!row.from.includes(s.merchant)) row.from.push(s.merchant);
  }
  const rows = Array.from(groups, ([id, by]) => {
    const places = [...by.values()].sort(largest);
    return { id, total: places.reduce((n, x) => n + x.total, 0), count: places.reduce((n, x) => n + x.count, 0), places };
  });
  const order = ['goal', 'invest', 'loan', 'insurance', 'subscription'];
  if (apart) return rows.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  // What isn't sorted yet closes the list, however much it is.
  return rows.sort((a, b) => Number(a.id === 'unsorted') - Number(b.id === 'unsorted') || largest(a, b));
}

/** The payments of one month to the place this one went to: which of them it is, in the order they were made, and what they come to. */
export function againAt(s: Spend, spends: Spend[], categories: Category[]): { group: string; name: string; nth: number; of: number; total: number } | undefined {
  const month = new Date(s.at);
  month.setMonth(month.getMonth() + 1, 0);
  month.setHours(23, 59, 59, 999);
  for (const { id, places } of [...splitOf(spends, categories, month), ...apartOf(spends, month)]) {
    const p = places.find((x) => x.ids.includes(s.id));
    if (!p) continue;
    if (isNameless(p.name)) return undefined;
    const earlier = spends.filter((x) => p.ids.includes(x.id) && (x.at < s.at || (x.at === s.at && p.ids.indexOf(x.id) < p.ids.indexOf(s.id)))).length;
    return { group: id, name: p.name, nth: earlier + 1, of: p.count, total: p.total };
  }
}

/** Written without the dot below, which people and speech readers leave out as often as not. */
const SPOKEN: [RegExp, string][] = [
  [/अमे(ज|जॉ)न|\u0972मे[झज]ॉन/, 'amazon'], [/फ्लिपकार्ट/, 'flipkart'], [/मि(ं|न्)त्रा/, 'myntra'], [/[उऊ]बर/, 'uber'], [/ओला(?=\s|$)/, 'ola'],
  [/[जझ]ोम[ैॅेा]टो/, 'zomato'], [/स्वि(ग्)?ग[ीि](?!.*इ[ंन])/, 'swiggy'], [/[जझ]ेप्टो/, 'zepto'], [/र[ैॅ]पिडो/, 'rapido'], [/नायका/, 'nykaa'], [/ड[ॉो]मिनो[जझ]/, 'dominos'], [/डी ?मार्ट/, 'dmart'],
  [/नेट ?फ्लिक्स/, 'netflix'], [/स्प[ॉो]टिफ[ाॅ]?[यई]/, 'spotify'], [/य[ूु] ?ट[्]?य[ूु]ब/, 'youtube'], [/हॉट ?स्टार/, 'hotstar'],
];
/** The brand named in a question. Marathi joins its endings to the name: "झोमॅटोवर". */
export function brandIn(said: string): string | undefined {
  const bare = said.normalize('NFD').replace(/\u093c/g, '').normalize('NFC');
  const spoken = SPOKEN.find(([r]) => r.test(bare))?.[1];
  const place = placeOf(spoken ?? said.replace(/(?:वरून|वर|मध्ये|साठी|कडे|ला)(?=[\s?।.,]|$)/g, ''));
  return place?.sure ? place.name : undefined;
}
