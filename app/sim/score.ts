import { rupees } from '../src/core/format.ts';
import { placeFor } from '../src/core/merchants.ts';
import type { Payment } from '../src/core/money.ts';
import { paidOf } from '../src/core/share.ts';
import { splitOf } from '../src/core/where.ts';
import { FIRST, JOINED, type Paid } from './life.ts';
import { match } from './match.ts';
import { counted, END, type Lived } from './months.ts';
import { squash } from './shops.ts';

/** Each is a part of a whole, so people can be added up. */
export type Part = [n: number, of: number];
export type Scores = Record<'found' | 'false' | 'amount' | 'budget' | 'place' | 'left', Part>;
export const TITLE: Record<keyof Scores, string> = { found: 'Found', false: 'False', amount: 'Amount', budget: 'Budget', place: 'Place', left: 'Left over' };
export const LESS = new Set(['false', 'left']);
export type Miss = { what: string; about: string; rupees: number; times: number; message: string; who: string };

const samePlace = (shown: string, really: string) => {
  const [a, b] = [shown, really].map(squash);
  return a === b || (Math.min(a.length, b.length) >= 3 && (a.includes(b) || b.includes(a)));
};

export function score({ person, rows, categories, seen, moves }: Lived): { scores: Scores; misses: Miss[]; months: string; left: string[]; cash: string } {
  const { pairs, missed, extra } = match(seen, rows);
  const misses: Miss[] = [];
  const miss = (what: string, about: string, cost: number, message = '') => { misses.push({ what, about, rupees: cost, times: 1, message, who: person.who }); };
  const text = (p: Paid) => p.messages[0]?.text ?? '';
  const nearest = (row: Payment) => {
    const near = person.inbox.filter((m) => Math.abs(m.at - Date.parse(row.at)) < 86_400_000);
    return near.sort((a, b) => Math.abs(a.at - Date.parse(row.at)) - Math.abs(b.at - Date.parse(row.at))).find((m) => squash(m.text).includes(String(paidOf(row)))) ?? near[0];
  };
  for (const p of missed) miss('missed', `${p.place} by ${p.by}`, p.paid, text(p));
  const movedAs = (x: Payment) => person.moved.find((m) => Math.round(m.amount) === paidOf(x) && Math.abs(m.at - Date.parse(x.at)) < 36 * 3_600_000);
  // An investment, a loan and insurance have a row that no total counts. Only one that is counted as spending is wrong.
  const apart = new Set(extra.filter((x) => { const m = movedAs(x); return !counted(x) && (m?.why === 'invested' || m?.apart); }));
  const wrong = extra.filter((x) => x.amount > 0 && !apart.has(x));
  for (const x of wrong) {
    const moved = movedAs(x);
    const twice = pairs.find((p) => Math.round(p.of.paid) === paidOf(x) && Math.abs(p.of.at - Date.parse(x.at)) < 36 * 3_600_000);
    miss(moved ? `not spending (${moved.why})` : twice ? 'counted twice' : 'not a payment', moved ? moved.why : twice?.of.place ?? x.merchant, x.amount, moved?.messages[0].text ?? nearest(x)?.text);
  }
  let amount = 0;
  for (const { of, row } of pairs) if (Math.abs(row.amount - of.mine) <= 1) amount++; else miss(`amount ${rupees(row.amount)}, really ${rupees(of.mine)}`, `${of.place}${of.refunded ? ', refunded' : of.people ? ', shared' : ''}`, Math.abs(row.amount - of.mine), of.messages.at(-1)?.text);
  // Budgets and names count from the first month they had the app. Nothing shows them the months before.
  const joined = new Date(+new Date(`${FIRST}T00:00:00`) + JOINED * 86_400_000);
  const since = +new Date(joined.getFullYear(), joined.getMonth(), 1);
  const readable = pairs.filter(({ of }) => of.named && of.at >= since);
  let budget = 0;
  for (const { of, row } of readable) {
    const wanted = moves.get(of.place) ?? of.budget;
    if (row.categoryId === wanted) budget++; else miss(`budget ${row.categoryId}, really ${wanted}`, `${of.place} as "${row.merchant}"`, of.mine, text(of));
  }
  const fromMessages = readable.filter(({ row }) => ['sms', 'statement', 'upi_lite'].includes(row.source));
  let place = 0;
  for (const { of, row } of fromMessages) { const shown = placeFor(row)?.name ?? row.merchant; if (samePlace(shown, of.place)) place++; else miss(`shown as "${shown}"`, of.place, of.mine, text(of)); }
  const splits = [joined, new Date(END)].map((t) => splitOf(rows, categories, new Date(t.getFullYear(), t.getMonth() + 1, 0, 23)));
  const all = splits.flat().reduce((n, r) => n + r.total, 0);
  const left = splits.flat().filter((r) => r.id === 'unsorted').reduce((n, r) => n + r.total, 0);
  // The number they look at: what the app says two months cost, against what it really was.
  const months = [joined, new Date(END)].map((t) => {
    const mine = (iso: number) => { const d = new Date(iso); return d.getMonth() === t.getMonth(); };
    const real = seen.filter((p) => mine(p.at)).reduce((n, p) => n + p.mine, 0);
    const app = rows.filter((r) => r.source !== 'plan' && !apart.has(r) && mine(Date.parse(r.at))).reduce((n, r) => n + r.amount, 0);
    return `${rupees(app)} for ${rupees(real)}`;
  }).join(', ');
  const unsorted = splits.flatMap((x) => x.filter((r) => r.id === 'unsorted').flatMap((r) => r.places)).sort((a, b) => b.total - a.total);
  const [out, told] = [(p: Paid) => p.by === 'atm', (p: Paid) => p.by === 'cash'].map((of) => seen.filter((p) => p.at >= since && of(p)).reduce((n, p) => n + p.mine, 0));
  return { scores: { found: [pairs.length, seen.length], false: [wrong.length, pairs.length + wrong.length], amount: [amount, pairs.length], budget: [budget, readable.length], place: [place, fromMessages.length], left: [left, all] }, misses, months, left: unsorted.map((x) => `${x.name} ${rupees(x.total)}`), cash: told && out ? `${rupees(out)} taken out as cash is counted, and so is the ${rupees(told)} of it they told the app about` : '' };
}
