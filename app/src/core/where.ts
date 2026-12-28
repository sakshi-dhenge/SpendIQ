import { keptApart, NO_BUDGET, placeFor, placeOf, type Kind } from './merchants.ts';
import { countsAsSpent, inMonth } from './money.ts';
import { plain } from './subscriptions.ts';
import type { Category, Spend } from './types.ts';

export type WherePlace = { name: string; total: number; count: number; last: string };
export type Where = { kind: Kind; total: number; count: number; places: WherePlace[] }[];

const largest = (a: { total: number }, b: { total: number }) => b.total - a.total;

/** All money already paid this month, including repeat charges and only our share of split bills. */
export function whereItWent(spends: Spend[], now: Date): Where {
  const groups = new Map<Kind, Map<string, WherePlace>>();
  for (const s of spends) {
    if (s.source === 'plan' || s.amount <= 0 || !inMonth(s.at, now)) continue;
    const match = placeFor(s);
    const kind = match?.kind ?? 'local';
    const name = match?.name ?? (s.merchant.trim() || 'Unknown payee');
    const places = groups.get(kind) ?? new Map<string, WherePlace>();
    groups.set(kind, places);
    const key = plain(name) || name;
    const row = places.get(key) ?? { name, total: 0, count: 0, last: s.at };
    row.total += s.amount;
    row.count++;
    if (Date.parse(s.at) > Date.parse(row.last)) row.last = s.at;
    places.set(key, row);
  }
  return Array.from(groups, ([kind, rows]) => {
    const places = [...rows.values()].sort(largest);
    const total = places.reduce((sum, row) => sum + row.total, 0);
    const count = places.reduce((sum, row) => sum + row.count, 0);
    return { kind, total, count, places };
  }).sort(largest);
}

/** Regular payments are kept out, as they are from the month's total everywhere else. */
export const spentWhere = (spends: Spend[], now: Date): Where => whereItWent(spends.filter(countsAsSpent), now);

/** Rent to a person or an electricity bill would hide everything they chose to buy, so these stand apart. */
const APART: Kind[] = ['person', 'cash', 'bills', 'invest', 'insurance', 'loan'];
const chosen = (rows: Where): Where => rows.filter((r) => !APART.includes(r.kind));

/** The shops and apps that got the most. A payee we can't place isn't named as one. */
export const topPlaces = (rows: Where): (WherePlace & { kind: Kind })[] =>
  chosen(rows).filter((r) => r.kind !== 'local').flatMap((r) => r.places.map((p) => ({ ...p, kind: r.kind }))).sort((a, b) => b.total - a.total);

/** What money went on when no budget covers it. `unsorted` is a payee nothing could place yet. */
export type Loose = 'health' | 'fun' | 'bills' | 'people' | 'cash' | 'local' | 'unsorted';
/** `from` is every spelling the bank used, so all of them move together. */
export type SplitPlace = WherePlace & { kind?: Kind; from: string[]; by?: 'ai' | 'you'; /** Its payments, so a list of them always adds up to `total`. */ ids: string[] };
/** `id` is a budget's id, or one of the above. */
export type Split = { id: string; total: number; count: number; places: SplitPlace[] }[];

const BUDGET: Partial<Record<Kind, string>> = { food_app: 'food', eating_out: 'food', quick: 'groceries', grocery: 'groceries', online: 'shopping', store: 'shopping', cab: 'travel', travel: 'travel', fuel: 'travel' };
const LOOSE: Partial<Record<Kind, Loose>> = { health: 'health', fun: 'fun', subscription: 'bills', bills: 'bills', person: 'people', cash: 'cash' };

export const looseOf = (s: Spend): Loose | undefined => { const at = placeFor(s); return (at && LOOSE[at.kind]) ?? (s.place ? 'local' : undefined); };
/** Where a payment goes that has no budget of its own. */
function outside(s: Spend): string {
  const none = s.categoryId === NO_BUDGET && s.needsReview === false;
  const at = placeFor(s);
  return (!none && at && BUDGET[at.kind]) || (looseOf(s) ?? (none ? 'local' : 'unsorted'));
}
/** Nobody knows yet what this was, so it may belong to any budget. */
export const isUnsorted = (s: Spend): boolean => s.categoryId === NO_BUDGET && !s.repeats && !keptApart(s) && outside(s) === 'unsorted';

/** The month by what it went on, and in each part where. A budget the person chose always wins over what the name says. */
export const splitOf = (spends: Spend[], categories: Category[], now: Date) => split(spends, categories, now, false);
export const apartOf = (spends: Spend[], now: Date) => split(spends, [], now, true);

function split(spends: Spend[], categories: Category[], now: Date, apart: boolean): Split {
  const groups = new Map<string, Map<string, SplitPlace>>();
  for (const s of spends) {
    if (!inMonth(s.at, now) || s.source === 'plan' || s.amount <= 0) continue;
    const group = keptApart(s);
    if (apart ? !group : !countsAsSpent(s)) continue;
    const at = placeFor(s);
    const id = group ?? (categories.some((c) => c.id === s.categoryId) ? s.categoryId : outside(s));
    const name = at?.name ?? (s.merchant.trim() || 'Unknown payee');
    const places = groups.get(id) ?? new Map<string, SplitPlace>();
    groups.set(id, places);
    const key = plain(name) || name;
    const row = places.get(key) ?? { name, kind: at?.kind, total: 0, count: 0, last: s.at, from: [], ids: [], ...(s.place && { by: s.place.by }) };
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
  const order = ['invest', 'loan', 'insurance', 'subscription'];
  if (apart) return rows.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  // What isn't sorted yet closes the list, however much it is.
  return rows.sort((a, b) => Number(a.id === 'unsorted') - Number(b.id === 'unsorted') || largest(a, b));
}

/** Written without the dot below, which people and speech readers leave out as often as not. */
const SPOKEN: [RegExp, string][] = [
  [/अमे(ज|जॉ)न|\u0972मे[झज]ॉन/, 'amazon'], [/फ्लिपकार्ट/, 'flipkart'], [/मि(ं|न्)त्रा/, 'myntra'], [/[उऊ]बर/, 'uber'], [/ओला(?=\s|$)/, 'ola'],
  [/[जझ]ोम[ैॅेा]टो/, 'zomato'], [/स्वि(ग्)?ग[ीि](?!.*इ[ंन])/, 'swiggy'], [/[जझ]ेप्टो/, 'zepto'], [/र[ैॅ]पिडो/, 'rapido'], [/नायका/, 'nykaa'], [/ड[ॉो]मिनो[जझ]/, 'dominos'], [/डी ?मार्ट/, 'dmart'],
];
/** The brand named in a question. Marathi joins its endings to the name: "झोमॅटोवर". */
export function brandIn(said: string): string | undefined {
  const bare = said.normalize('NFD').replace(/\u093c/g, '').normalize('NFC');
  const spoken = SPOKEN.find(([r]) => r.test(bare))?.[1];
  const place = placeOf(spoken ?? said.replace(/(?:वरून|वर|मध्ये|साठी|कडे|ला)(?=[\s?।.,]|$)/g, ''));
  return place?.sure ? place.name : undefined;
}
