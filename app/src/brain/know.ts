import { dayKey, goalState, hasGoal, toGoal } from '../core/money.ts';
import { moneyNow } from '../core/moneyNow.ts';
import { mayStop, standing, upcoming } from '../core/repeats.ts';
import { homeCopy } from '../i18n/home.ts';
import { insightWords } from '../i18n/insights.ts';
import type { DayFact } from './found/types.ts';
import { cantWait, insightsOf } from './insights/index.ts';
import { nowCards, tells, type Ledger } from './now.ts';

/** One thing worth knowing. It asks for nothing, and a tap leads to where it lives. */
export type Known = { id: string; /** The day it is about. An insight without one wears the picture of its rule. */ on?: Date; insight?: string; title: string; note: string; amount?: number; /** Still to come, and close. */ soon?: boolean; go?: string; /** The one chosen for today. */ daily?: true };

const DAY = 86_400_000;
const NOBODY_TOLD: NonNullable<Ledger['told']> = [];
/** Tomorrow's renewal can be stopped, so that one is something to do. */
const RENEWAL = { from: 2, until: 14 };

/** The goal has its own line, and what is free to save is one of the facts. */
export const SAID_ALREADY = ['free', 'ahead'];
/** Said together by the row that leads to `ways`, so none of them is said again under it. */
export const IN_WAYS = ['orders', 'cabs', 'twice'];
/** After this many days on Home it has been read, and waits behind the newer ones. */
const FRESH_DAYS = 3;
/** A new month is news again. */
export const seenKey = (id: string, now: Date) => `seen-${id}-${dayKey(now).slice(0, 7)}`;

/**
 * What was chosen for today, then news, then what their payments show, then what is coming. The goal is not among them: it is
 * always there. `lead` is from `found/day.ts`, and without one this is the phone's own order.
 */
export function knownOf(l: Ledger, now: Date, lead?: DayFact): Known[] {
  const say = homeCopy[l.profile.lang].known;
  const told: Known[] = nowCards(l, now).filter(tells).map((k) => (k.kind === 'kept'
    ? { id: k.id, on: now, title: k.title.replace(/[.।]$/, ''), note: k.body }
    : { id: k.id, on: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), title: k.title, note: `${k.why}. ${k.body}`, soon: true, go: '/repeats' }));
  const next = upcoming(l.spends, now).find((u) => u.inDays >= RENEWAL.from && u.inDays <= RENEWAL.until && mayStop(u, l.profile.rent) && standing(u, l.choices) === 'open');
  const coming: Known[] = next ? [{ id: `renews-${next.key}`, on: next.on, title: say.renews(next.merchant), note: say.every[next.every], amount: next.amount, go: '/repeats' }] : [];
  const all = insightsOf(l, now);
  const found = all.filter((x) => !cantWait(x) && !SAID_ALREADY.includes(x.kind) && x.kind !== 'found' && x.id !== lead?.id).map((x): Known & { old: boolean } => {
    const { title, note } = insightWords(x, l.profile.lang);
    const since = l.said?.[seenKey(x.id, now)];
    // Its last sentence says what it means for them. The numbers behind it are a tap away.
    return { id: x.id, title, note: note.split(/(?<=[.।]) /).at(-1)!.replace(/[.।]$/, ''), go: x.go, ...(x.kind === 'refund' && x.on ? { on: new Date(`${x.on}T00:00:00`) } : { insight: x.kind }), old: !!since && now.getTime() - Date.parse(`${since}T00:00:00`) > FRESH_DAYS * DAY };
  });
  const its = lead && all.find((x) => x.id === lead.id);
  const first: Known[] = lead ? [{ id: lead.id, title: lead.title, note: lead.note, daily: true, ...(its ? { insight: its.kind, go: its.go } : { go: '/ways' }) }] : [];
  return [...first, ...told, ...found.filter((x) => x.insight === undefined), ...found.filter((x) => x.insight && !x.old), ...coming, ...found.filter((x) => x.insight && x.old)];
}

/** The goal as one line: how much sooner their skips have made it, or how it stands against its plan. While the month is short it only waits. */
export function goalKnown(l: Pick<Ledger, 'goal' | 'skips' | 'profile' | 'spends' | 'categories' | 'told' | 'choices'> & { goalElsewhere?: boolean }, now: Date): Known | undefined {
  if (!hasGoal(l.goal)) return undefined;
  const g = goalState(l.goal, l.skips, now);
  const say = homeCopy[l.profile.lang];
  const mine = l.skips.filter((s) => new Date(s.at) >= new Date(`${l.goal.startedOn}T00:00:00`) && toGoal(s) > 0);
  const sooner = mine.length ? goalState(l.goal, l.skips.filter((s) => !mine.includes(s)), now).daysLeft - g.daysLeft : 0;
  const plan = new Date(`${l.goal.startedOn}T00:00:00`);
  plan.setDate(plan.getDate() + l.goal.planDays);
  const short = (moneyNow({ ...l, told: l.told ?? NOBODY_TOLD }, now, l.choices).free?.free ?? 0) < 0;
  return { id: 'goal', on: g.arrivesOn, title: l.goal.name, note: g.left > 0 && short ? say.known.goalWaits : g.left > 0 && sooner > 0 ? say.known.skipped(mine.length, sooner) : g.left > 0 ? say.known.goal(g.saved, Math.round((plan.getTime() - g.arrivesOn.getTime()) / DAY)) : say.goalDone, go: '/goal' };
}
