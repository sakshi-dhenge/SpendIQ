import { placeOf, type Kind } from './merchants.ts';
import { inMonth } from './money.ts';
import { plain } from './subscriptions.ts';
import type { Spend } from './types.ts';

export type WherePlace = { name: string; total: number; count: number; last: string };
export type Where = { kind: Kind; total: number; count: number; places: WherePlace[] }[];

const largest = (a: { total: number }, b: { total: number }) => b.total - a.total;

/** All money already paid this month, including repeat charges and only our share of split bills. */
export function whereItWent(spends: Spend[], now: Date): Where {
  const groups = new Map<Kind, Map<string, WherePlace>>();
  for (const s of spends) {
    if (s.source === 'plan' || s.amount <= 0 || !inMonth(s.at, now)) continue;
    const match = placeOf(s.merchant);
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
export const spentWhere = (spends: Spend[], now: Date): Where => whereItWent(spends.filter((s) => !s.repeats), now);

/** Rent to a person or an electricity bill would hide everything they chose to buy, so these stand apart. */
const APART: Kind[] = ['person', 'cash', 'bills', 'finance'];
export const chosen = (rows: Where): Where => rows.filter((r) => !APART.includes(r.kind));
export const apart = (rows: Where): Where => rows.filter((r) => APART.includes(r.kind));

/** The shops and apps that got the most. A payee we can't place isn't named as one. */
export const topPlaces = (rows: Where): (WherePlace & { kind: Kind })[] =>
  chosen(rows).filter((r) => r.kind !== 'local').flatMap((r) => r.places.map((p) => ({ ...p, kind: r.kind }))).sort((a, b) => b.total - a.total);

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
