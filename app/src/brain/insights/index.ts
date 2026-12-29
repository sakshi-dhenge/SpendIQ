import { dayKey } from '../../core/money.ts';
import { verified } from '../found/prove.ts';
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
import { visits } from './visits.ts';

export type { Insight, Rule } from './types.ts';

/** Waiting a day with these can cost money, so they come before everything else, in this order. */
const CANT_WAIT: Rule[] = [double, short, partPaid];
/** Among these, what frees more money comes first, and then the order here. */
const CAN_WAIT: Rule[] = [fees, twice, priceUp, orders, visits, bigOne, free, month, baskets, cabs, refund, ahead];
export const RULES: Rule[] = [...CANT_WAIT, ...CAN_WAIT];
export const cantWait = (x: Insight) => CANT_WAIT.some((r) => r.kind === x.kind);

/** Two rules can see one thing: many food orders, and more spent on food. Money that came back is always news of its own. */
const sameThing = (a: Insight, b: Insight) => a.kind !== 'refund' && b.kind !== 'refund' && !!a.about && a.about === b.about && a.proof.some((id) => b.proof.includes(id));

type CachedInsights = {
  at: number;
  found: Ledger['found'];
  categories: Ledger['categories'];
  skips: Ledger['skips'];
  goal: Ledger['goal'];
  joinedOn: Ledger['joinedOn'];
  profile: Ledger['profile'];
  told: Ledger['told'];
  payday: Ledger['payday'];
  choices: Ledger['choices'];
  quiet: Ledger['quiet'];
  visits: Ledger['visits'];
  goalElsewhere: boolean;
  result: Insight[];
};
const insightsCache = new WeakMap<Ledger['spends'], CachedInsights[]>();

/** Every true and useful thing in their own payments, the most urgent first and then what saves most. */
export function insightsOf(l: Ledger, now: Date): Insight[] {
  const at = +now;
  const goalElsewhere = !!(l as { goalElsewhere?: boolean }).goalElsewhere;
  const list = insightsCache.get(l.spends);
  const hit = list?.find((c) =>
    c.at === at && c.found === l.found && c.categories === l.categories && c.skips === l.skips && c.goal === l.goal &&
    c.joinedOn === l.joinedOn && c.profile === l.profile && c.told === l.told && c.payday === l.payday &&
    c.choices === l.choices && c.quiet === l.quiet && c.visits === l.visits && c.goalElsewhere === goalElsewhere);
  if (hit) return hit.result;

  const look = (rules: Rule[]) => rules.flatMap((r) => r.look(l, now));
  // `sort` keeps the order of what is equal.
  const all = [...look(CANT_WAIT), ...look(CAN_WAIT).sort((a, b) => (b.saves ?? 0) - (a.saves ?? 0))];
  // Some are about nothing with a name of its own, so the id or the kind can be silenced too.
  const heard = all.filter((x) => ![x.about, x.id, x.kind].some((k) => k && l.quiet?.includes(k)));
  const result = heard.filter((x, i) => !heard.slice(0, i).some((y) => sameThing(x, y)));

  if (l.found?.claim && l.found.day === dayKey(now)) {
    const [today] = verified(l, now, result, [l.found.claim]);
    if (today) result.push(today.insight);
  }
  const entry: CachedInsights = {
    found: l.found,
    at, categories: l.categories, skips: l.skips, goal: l.goal, joinedOn: l.joinedOn,
    profile: l.profile, told: l.told, payday: l.payday, choices: l.choices, quiet: l.quiet, visits: l.visits, goalElsewhere, result,
  };
  if (!list) insightsCache.set(l.spends, [entry]);
  else {
    if (list.length >= 8) list.shift();
    list.push(entry);
  }
  return result;
}
