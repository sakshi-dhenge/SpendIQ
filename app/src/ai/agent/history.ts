import { bookOf, groupOf, isSpent, type Entry } from '../../core/book.ts';
import { isCard } from '../../core/banks.ts';
import { monthShort, rupees } from '../../core/format.ts';
import { paidOf } from '../../core/share.ts';
import { payeeOf, type ToolCtx } from './context.ts';
import { bank, cardName, day, partOf } from './facts.ts';
import { ALL, placeKey, type Fact } from './meaning.ts';
import type { Sheet } from './sheet.ts';

/**
 * All that they paid, small enough to read whole before every question: each budget and each place by month, and the latest payments one by
 * one. Nobody has to guess from the words of a question which part of it is needed, and every sum in it is worked out here.
 */
const [MONTHS, PLACES, ROWS, LONG] = [4, 70, 70, 860];
const sum = (all: Entry[]) => Math.round(all.reduce((n, e) => n + e.s.amount, 0));
/** Short pieces put together into lines that are not too long to send. */
function packed(head: string, pieces: string[]): string[] {
  const lines: string[] = [];
  for (const x of pieces) { const last = lines.length - 1; if (last >= 0 && lines[last].length + x.length + 2 < LONG) lines[last] += `; ${x}`; else lines.push(`${head}: ${x}`); }
  return lines;
}
export function historySheet(ctx: ToolCtx): Sheet {
  const { l, now } = ctx;
  const facts: Fact[] = [];
  const all = bookOf(l.spends).rows.filter((e) => (e.paid || e.s.refunded) && e.ts <= +now).sort((a, b) => b.ts - a.ts);
  if (!all.length) return { lines: [], facts };
  const months = [...new Set(all.map((e) => e.day.slice(0, 7)))].slice(0, MONTHS);
  const named = (m: string) => { const d = new Date(`${m}-01T00:00:00`); return `${monthShort(d, 'en-IN')}${d.getFullYear() === now.getFullYear() ? '' : ` ${d.getFullYear()}`}`; };
  const byMonth = (rows: Entry[], mine: Pick<Fact, 'of' | 'names'>) => {
    facts.push({ amount: sum(rows), is: 'spent', ...mine });
    return months.flatMap((m) => { const some = rows.filter((e) => e.day.startsWith(m)); if (!some.length) return []; facts.push({ amount: sum(some), is: 'spent', ...mine, month: m }); return [`${named(m)} ${rupees(sum(some))}${some.length > 1 ? ` in ${some.length}` : ''}`]; }).join(', ');
  };
  const grouped = (of: (e: Entry) => string) => { const out = new Map<string, Entry[]>(); for (const e of all) out.set(of(e), [...(out.get(of(e)) ?? []), e]); return [...out].sort((a, b) => sum(b[1]) - sum(a[1])); };
  const groups = grouped((e) => e.apart ?? groupOf(e, l.categories)).flatMap(([id, rows]) => { const name = KEPT[id] ?? partOf(id, ctx); const line = byMonth(rows, { of: id === 'subscription' ? 'plan' : id, names: [name] }); return line ? [`${name} ${line}`] : []; });
  const places = grouped((e) => e.key).slice(0, PLACES).flatMap(([, rows]) => {
    const e = rows[0];
    const name = payeeOf(ctx, e.s.id);
    const line = byMonth(rows, { of: placeKey(e.name), names: [...new Set([name, e.name])] });
    return line ? [`${name} (${e.apart ? KEPT[e.apart] ?? e.apart : partOf(groupOf(e, l.categories), ctx)}${e.s.item ? `, ${e.s.item}` : ''}) ${line}`] : [];
  });
  const from = (e: Entry) => (e.s.account ? isCard(e.s.account) || e.s.card ? `, ${cardName(e.s.account)}` : `, ${bank(e.s.account)}` : '');
  const rows = all.slice(0, ROWS).map((e) => {
    const name = payeeOf(ctx, e.s.id);
    facts.push({ amount: Math.round(e.s.amount), is: 'spent', of: placeKey(e.name), names: [...new Set([name, e.name])], month: e.day.slice(0, 7), part: 'one' });
    return `${day(e.day)} ${name} ${rupees(e.s.amount)}${from(e)}${e.s.refunded ? ` (${rupees(paidOf(e.s))} paid, ${rupees(e.s.refunded.amount)} came back)` : ''}`;
  });
  const everything = byMonth(all.filter(isSpent), { of: ALL });
  return { lines: [
    ...(everything ? [`spent in all, by month, without loans, investing and insurance: ${everything}`] : []),
    ...packed('what each part took, by month', groups), ...packed('every place and person, by month', places),
    ...packed(`payments one by one, newest first${all.length > ROWS ? `, the last ${ROWS} of ${all.length}` : ', all of them'}`, rows),
  ], facts };
}
const KEPT: Record<string, string> = { loan: 'loans and EMIs', invest: 'investing', insurance: 'insurance', subscription: 'subscriptions', goal: 'paid for a goal' };
