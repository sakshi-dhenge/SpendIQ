import type { Ledger } from '../now.ts';
import { ahead } from './ahead.ts';
import { baskets } from './baskets.ts';
import { bigOne } from './bigOne.ts';
import { cabs } from './cabs.ts';
import { double } from './double.ts';
import { fees } from './fees.ts';
import { free } from './free.ts';
import { month } from './month.ts';
import { orders } from './orders.ts';
import { partPaid } from './partPaid.ts';
import { priceUp } from './priceUp.ts';
import { refund } from './refund.ts';
import { short } from './short.ts';
import { twice } from './twice.ts';
import type { Insight, Rule } from './types.ts';

export type { Insight, Rule } from './types.ts';

/** Waiting a day with these can cost money, so they come before everything else, in this order. */
const CANT_WAIT: Rule[] = [double, short, partPaid];
/** Among these, what frees more money comes first, and then the order here. */
const CAN_WAIT: Rule[] = [fees, twice, priceUp, orders, bigOne, free, month, baskets, cabs, refund, ahead];
export const RULES: Rule[] = [...CANT_WAIT, ...CAN_WAIT];
export const cantWait = (x: Insight) => CANT_WAIT.some((r) => r.kind === x.kind);

/** Two rules can see one thing: many food orders, and more spent on food. */
const sameThing = (a: Insight, b: Insight) => !!a.about && a.about === b.about && a.proof.some((id) => b.proof.includes(id));

/** Every true and useful thing in their own payments, the most urgent first and then what saves most. */
export function insightsOf(l: Ledger, now: Date): Insight[] {
  const look = (rules: Rule[]) => rules.flatMap((r) => r.look(l, now));
  // `sort` keeps the order of what is equal.
  const all = [...look(CANT_WAIT), ...look(CAN_WAIT).sort((a, b) => (b.saves ?? 0) - (a.saves ?? 0))];
  // Some are about nothing with a name of its own, so the id or the kind can be silenced too.
  const heard = all.filter((x) => ![x.about, x.id, x.kind].some((k) => k && l.quiet?.includes(k)));
  return heard.filter((x, i) => !heard.slice(0, i).some((y) => sameThing(x, y)));
}
