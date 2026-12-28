import { placeFor } from '../core/merchants.ts';
import { countsAsSpent, inMonth } from '../core/money.ts';
import { sheetFor, type Made, type Sheet, type Tip } from './forAI.ts';
import type { Ledger } from './now.ts';
import { learn } from './traits.ts';
import { isSoon, type Way } from './ways.ts';

/** What AI would be told about these ways. A habit they removed isn't told to anyone. */
export function noteFor(l: Ledger & { forgotten?: string[] }, ways: Way[], now: Date): Made | undefined {
  const traits = learn(l.spends, l.skips, l.categories).filter((t) => !l.forgotten?.includes(t.id));
  return sheetFor(l, ways.map((w) => ({ id: w.id, kind: w.kind, about: w.about, saves: w.saves, soon: isSoon(w) })), traits, now);
}

/** AI's order for the ways it chose, and ours for the rest. Money that leaves within two days still comes before all. */
export function inOrder(ways: Way[], tips: Tip[]): Way[] {
  const at = (w: Way) => { const i = tips.findIndex((t) => t.id === w.id); return i < 0 ? tips.length : i; };
  return ways.map((w, i) => ({ w, i })).sort((a, b) => Number(isSoon(b.w)) - Number(isSoon(a.w)) || at(a.w) - at(b.w) || a.i - b.i).map((x) => x.w);
}

type Told = Sheet['places'][number];
export type Swap = { name: string; tag: string; amount: number; share: number; last: Date } & Pick<Told, 'paid' | 'days' | 'hours'>;
/** One of their own shops and what the note says in its place: one a way is about, or else the largest. */
export function swapIn(l: Pick<Ledger, 'spends'>, made: Made, now: Date): Swap | undefined {
  const { sheet, key } = made;
  const p = sheet.ways.flatMap((w) => sheet.places.filter((x) => x.tag === w.about)).sort((a, b) => b.spent.share - a.spent.share)[0] ?? sheet.places[0];
  if (!p) return undefined;
  const name = key.names[p.tag];
  const last = l.spends.filter((s) => inMonth(s.at, now) && countsAsSpent(s) && placeFor(s)?.name === name).map((s) => s.at).sort().at(-1);
  return last ? { name, tag: p.tag, amount: key.amounts[p.spent.tag], share: p.spent.share, last: new Date(last), paid: p.paid, days: p.days, hours: p.hours } : undefined;
}
