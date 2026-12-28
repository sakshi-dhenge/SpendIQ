import { isCard } from '../core/banks.ts';
import { goalState, hasGoal } from '../core/money.ts';
import { mustPay, standing, upcoming } from '../core/repeats.ts';
import { homeCopy } from '../i18n/home.ts';
import { nowCards, tells, type Ledger } from './now.ts';

/** One thing worth knowing. It asks for nothing, and a tap leads to where it lives. */
export type Known = { id: string; on: Date; title: string; note: string; amount?: number; /** Still to come, and close. */ soon?: boolean; go?: string };

const DAY = 86_400_000;
const REFUND_DAYS = 3;
/** Tomorrow's renewal can be stopped, so that one is something to do. */
const RENEWAL = { from: 2, until: 14 };

/** News first, then what is coming, each by its day. The goal is not among them: it is always there. */
export function knownOf(l: Ledger, now: Date): Known[] {
  const say = homeCopy[l.profile.lang].known;
  const told: Known[] = nowCards(l, now).filter(tells).map((k) => (k.kind === 'kept'
    ? { id: k.id, on: now, title: k.title.replace(/[.।]$/, ''), note: k.body }
    : { id: k.id, on: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), title: k.title, note: `${k.why}. ${k.body}`, soon: true, go: '/repeats' }));
  const refunds: Known[] = l.spends.flatMap((s) => (s.refunded?.ids ?? []).flatMap((id) => {
    const [at, amount] = id.split('-').map(Number);
    if (!(at <= now.getTime() && at > now.getTime() - REFUND_DAYS * DAY)) return [];
    return [{ id: `refund-${id}`, on: new Date(at), title: say.refund(s.merchant), note: !s.account ? say.back : isCard(s.account) ? say.onCard : say.inBank, amount, go: `/payment?id=${encodeURIComponent(s.id)}` }];
  }));
  const next = upcoming(l.spends, now).find((u) => u.inDays >= RENEWAL.from && u.inDays <= RENEWAL.until && !mustPay(u, l.profile.rent) && standing(u, l.choices) === 'open');
  const coming: Known[] = next ? [{ id: `renews-${next.key}`, on: next.on, title: say.renews(next.merchant), note: say.every[next.every], amount: next.amount, go: '/repeats' }] : [];
  const byDay = (a: Known, b: Known) => a.on.getTime() - b.on.getTime();
  return [...refunds.sort((a, b) => byDay(b, a)), ...told.sort(byDay), ...coming];
}

/** The goal as one line: how many days ahead of its plan it is, and what it has. */
export function goalKnown(l: Pick<Ledger, 'goal' | 'skips' | 'profile'>, now: Date): Known | undefined {
  if (!hasGoal(l.goal)) return undefined;
  const g = goalState(l.goal, l.skips, now);
  const say = homeCopy[l.profile.lang];
  const plan = new Date(`${l.goal.startedOn}T00:00:00`);
  plan.setDate(plan.getDate() + l.goal.planDays);
  return { id: 'goal', on: g.arrivesOn, title: l.goal.name, note: g.left > 0 ? say.known.goal(g.saved, Math.round((plan.getTime() - g.arrivesOn.getTime()) / DAY)) : say.goalDone, go: '/goal' };
}
