import type { Card, Source, Turn } from '../../ai/agent/types.ts';
import type { Drawn } from '../../core/screen.ts';

/** What an answer rests on: the payments, the sums and the pages. It is the line under every answer, and the sheet behind it. */
export type Proof = { payments: string[]; sums: { name: string; amount: number }[][]; /** Something a bank or a card said. */ bank: boolean; pages: Source[] };

/** Every payment a look counted. */
export function idsIn(d: Drawn): string[] {
  switch (d.as) {
    case 'list': case 'sum': case 'forecast': return d.ids;
    case 'split': return d.parts.flatMap((p) => p.ids);
    case 'versus': return d.slices.flatMap((x) => x.ids);
    case 'months': return d.months.flatMap((m) => m.ids);
    case 'repeats': return d.list.flatMap((r) => r.ids);
    case 'odd': return d.found.flatMap((x) => x.ids);
    case 'total': return d.top ? [d.top] : [];
  }
}
const paymentsOf = (c: Card) => (c.is === 'look' ? (c.inside ? idsIn(c.inside) : idsIn(c.drawn)) : c.is === 'answer' ? c.a.whatIf?.is.payments.map((p) => p.id) ?? [] : []);

/** `only` narrows it to the one card an amount in the words came from. */
export function proofOf(turn: Pick<Turn, 'cards' | 'basis' | 'how'>, only?: string): Proof {
  const all = [...turn.cards, ...(turn.basis ?? [])];
  const cards = all.find((x) => x.id === only) ? all.filter((x) => x.id === only) : all;
  const answers = cards.flatMap((x) => (x.is === 'answer' ? [x.a] : []));
  const pages = cards.flatMap((x) => (x.is === 'web' ? x.found : []));
  return {
    payments: [...new Set(cards.flatMap(paymentsOf))],
    sums: answers.flatMap((a) => (a.sum ? [a.sum] : [])),
    // Which card to use is only a sentence, with nothing to draw.
    bank: answers.some((a) => a.here || a.sum) || (cards === all && !!turn.how?.did.some((x) => x.from === 'bank')),
    pages: [...new Map(pages.map((x) => [x.url, x])).values()],
  };
}
/** "sbi.co.in", once for every page of it. */
export const sitesOf = (p: Proof) => [...new Set(p.pages.map((x) => x.site))];
