import { cantWait, insightsOf } from '../brain/insights/index.ts';
import { habitsOn, leavingTomorrow, nowCards, type Ledger, type NowCard } from '../brain/now.ts';
import { recapOf } from '../brain/recap/index.ts';
import { storyOf } from '../brain/story.ts';
import { accountsNow } from '../core/accounts.ts';
import { longDate, monthName, rupees } from '../core/format.ts';
import { fits, pricesOf, spareFor } from '../core/jobs.ts';
import { categoryState, coverFor, dayKey, hasGoal } from '../core/money.ts';
import { comesFirst } from '../core/moneyNow.ts';
import { mayStop, standing, upcoming } from '../core/repeats.ts';
import { accountCopy } from '../i18n/accounts.ts';
import { insightWords } from '../i18n/insights.ts';
import { nudgeCopy } from '../i18n/nudges.ts';
import { planCopy } from '../i18n/plan.ts';
import { productName } from '../i18n/shopping.ts';
import { recapCopy } from '../i18n/recap.ts';
import { storyCopy } from '../i18n/story.ts';
import { categoryWords } from '../i18n/words.ts';

/**
 * Two kinds of notification. What they asked for always arrives, at its own time. What we think of has to earn its place:
 * Home must be showing it at that hour, and there are at most two in any seven days, never two days running.
 */
export const OURS = { inAWeek: 2, daysApart: 2, daysAhead: 7 };
/** Silent from 10 pm to 8 am. */
const QUIET = { from: 22, to: 8 };

export type Nudge = {
  id: string;
  /** What it is about, and by its first word which of the two kinds it is. */
  about: string;
  when: Date;
  title: string;
  body: string;
  route: string;
};

/** A nudge that was handed to the phone, kept so that a new plan remembers what was already said. */
export type NudgeLog = { id: string; about: string; at: string };

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const at = (day: Date, hour: number, minute = 0) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
const dayNumber = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
/** Opens the conversation with this as her first words. `openerFor` in `ai/agent/run.ts` finds the payments behind it. */
const talkOf = (about: string) => `/ask?begin=${encodeURIComponent(about)}`;
const nudge = (about: string, when: Date, route: string, line: { title: string; body: string }): Nudge => ({ id: `${dayKey(when)}:${about}`, about, when, route, ...line });

/** Everything they set up, each at the one time it is due. */
function askedFor(l: Ledger, now: Date): Nudge[] {
  const { lang } = l.profile;
  const t = nudgeCopy(lang);
  const out: Nudge[] = [];
  const words = (id: string) => categoryWords(lang, l.categories.find((c) => c.id === id) ?? { id: 'other', name: 'Other' });

  // Paying a card late costs the most of anything here, so nobody has to ask for this one.
  for (const { account, bill } of accountsNow(l.told ?? [], l.spends, now).cards) {
    if (!bill) continue;
    const due = new Date(`${bill.due}T00:00:00`);
    const about = `bill-${account}-${bill.due}`;
    out.push(nudge(about, at(addDays(due, -2), 10), talkOf(about), { title: accountCopy[lang].nudge.title(bill.left, longDate(due, lang)), body: accountCopy[lang].nudge.body }));
  }

  // Plans without a time are kept at 6 pm, so an hour ahead is 5 pm for those.
  for (const s of l.spends.filter((x) => x.source === 'plan')) {
    const on = new Date(s.at);
    const early = new Date(on.getTime() - 3_600_000);
    const when = on.getHours() <= QUIET.to ? at(on, QUIET.to) : early.getHours() >= QUIET.from ? at(on, QUIET.from - 1) : early;
    out.push(nudge(`plan-${s.id}`, when, '/', t.plan(s.amount, s.merchant ? planCopy[lang].forItem(s.merchant) : words(s.categoryId).for)));
  }

  // Everything put off to one day comes in one message.
  const held = new Map<string, NonNullable<Ledger['jobs']>['watches']>();
  for (const w of l.jobs?.watches ?? []) if (w.from && !w.told) held.set(w.from, [...(held.get(w.from) ?? []), w]);
  for (const [day, all] of held) {
    const when = at(new Date(`${day}T00:00:00`), 11);
    const found = all.map((w) => ({ w, price: pricesOf(w, when, !!l.demo).at(-1) })).filter(({ w, price }) => (price ? fits(w, price.price, spareFor(w.item, price.price, l, when), when) : !comesFirst(0, l, when)));
    if (!found.length) continue;
    const prices = found.flatMap(({ price }) => (price ? [price] : []));
    // A price with no name beside it would be a riddle, so they are only given when every thing has one.
    const shown = prices.length === found.length ? prices : [];
    out.push(nudge(`watch-${found.map(({ w }) => w.id).join('+')}`, when, '/helper', t.watch(found.map(({ w }) => productName(w.item.query, lang)), shown.map((p) => rupees(p.price / 100)), shown.some((p) => p.sample))));
  }

  for (const w of l.wishes) {
    const ready = new Date(new Date(w.readyAt).getTime() + 60_000);
    const when = ready.getHours() < QUIET.to ? at(ready, 9) : ready.getHours() >= QUIET.from || (ready.getHours() === QUIET.from - 1 && ready.getMinutes() === 59) ? at(addDays(ready, 1), 9) : ready;
    out.push(nudge(`wish-${w.id}`, when, '/helper', t.wish(w.item, w.amount)));
  }
  return out;
}

/** As soon as the phone may speak. */
function soon(now: Date): Date {
  const hour = now.getHours();
  return hour < QUIET.to ? at(now, QUIET.to) : hour >= QUIET.from ? at(addDays(now, 1), QUIET.to) : new Date(now.getTime() + 5 * 60_000);
}

/** "Tell me when food passes 3,000": once in a month, when it has. */
function reached(l: Ledger, now: Date, sent: NudgeLog[]): Nudge[] {
  const { lang } = l.profile;
  return (l.tells ?? []).flatMap(({ categoryId, amount }) => {
    const c = l.categories.find((x) => x.id === categoryId);
    const about = `tell-${dayKey(now).slice(0, 7)}-${amount}-${categoryId}`;
    const when = soon(now);
    // On the last night of a month it would arrive in the next one, about money that starts again.
    if (!c || when.getMonth() !== now.getMonth() || categoryState(c, l.spends, now).spent < amount || sent.some((n) => n.about === about)) return [];
    return [nudge(about, when, talkOf(about), nudgeCopy(lang).reached(categoryWords(lang, c), amount))];
  });
}

/** Money that is lost by waiting is told once, as soon as the phone may speak: paid twice, or too little in the bank for what leaves. */
function losing(l: Ledger, now: Date, sent: NudgeLog[]): Nudge[] {
  const when = soon(now);
  return insightsOf(l, now).filter(cantWait).flatMap((x) => {
    const about = `costs-${x.id}-${x.on?.slice(0, 7)}`;
    const { title, note } = insightWords(x, l.profile.lang);
    return sent.some((n) => n.about === about) ? [] : [nudge(about, when, talkOf(about), { title, body: note })];
  });
}

/** What we could say on one day, the most valuable kind first: a finished month, then a charge, then a budget. */
function ourIdeas(l: Ledger, day: Date): (Nudge & { rank: number })[] {
  const { lang } = l.profile;
  const t = nudgeCopy(lang);
  const words = (id: string) => categoryWords(lang, l.categories.find((c) => c.id === id)!);
  const card = (when: Date, is: (k: NowCard) => boolean) => nowCards(l, when, true).find(is);
  const out: (Nudge & { rank: number })[] = [];

  const ten = at(day, 10);
  const sweep = ten.getDate() <= 5 && hasGoal(l.goal) && !l.quiet?.includes('goal') ? card(ten, (k) => k.kind === 'sweep') : undefined;
  if (sweep) out.push({ rank: 0, ...nudge(`month-${sweep.id}`, ten, '/', t.month(monthName(addDays(ten, -ten.getDate()), lang), l.goal.name)) });

  // The month that just ended is told once, on its first morning, and comes before anything else of ours that day.
  const recap = ten.getDate() === 1 && !!recapOf(l, ten, 1);
  if (recap || (ten.getDate() === 1 && storyOf(l, ten, 1, lang))) out.push({ rank: -1, ...nudge(`story-${dayKey(addDays(ten, -1)).slice(0, 7)}`, ten, recap ? '/recap?back=1' : '/story?back=1', (recap ? recapCopy : storyCopy)[lang].nudge(monthName(addDays(ten, -1), lang))) });

  // Late enough to be on the phone, early enough to stop tomorrow's charge.
  const four = at(day, 16);
  const asked = upcoming(l.spends, four).some((u) => u.inDays <= 1 && standing(u, l.choices) === 'asking');
  const next = asked ? undefined : leavingTomorrow(l, four)[0];
  const debit = next && mayStop(next, l.profile.rent) ? next : undefined;
  const charge = debit && `debit-${debit.merchant}-${dayKey(debit.on)}`;
  if (debit && charge) out.push({ rank: 1, ...nudge(charge, four, talkOf(charge), t.debit(debit.merchant, debit.amount)) });

  // An unseen change can wait until evening. A familiar time of day alone can wait for Home.
  const evening = at(day, 18);
  if (l.found?.day === dayKey(day) && !l.found.seen && l.found.claim.shape !== 'cluster') {
    const x = insightsOf(l, evening).find(x => x.kind === 'found');
    if (x) {
      const { title, note } = insightWords(x, lang);
      const about = `costs-${x.id}-notice`;
      out.push({ rank: 2, ...nudge(about, evening, talkOf(about), { title, body: note }) });
    }
  }

  // A budget comes up only just ahead of a habit of theirs.
  for (const { about, ahead } of habitsOn(l, at(day, 12))) {
    if (!ahead || l.quiet?.includes(about)) continue;
    const c = l.categories.find((x) => x.id === about);
    if (!c) continue;
    const s = categoryState(c, l.spends, ahead);
    if (s.tone === 'ok') continue;
    const k = card(ahead, (x) => x.about === about && (x.kind === 'over' || x.kind === 'risk_hour'));
    if (!k) continue;
    const cover = coverFor(about, l.categories, l.spends, ahead);
    const line = cover ? t.over(words(about), cover.amount, words(cover.from.id)) : s.left > 0 ? t.tight(words(about), s.left) : t.used(words(about));
    out.push({ rank: 2, ...nudge(`budget-${about}`, ahead, talkOf(`budget-${about}`), line) });
  }
  return out;
}
const isOurs = (about: string) => /^(story-|month-|debit-|budget-|costs-found:)/.test(about);

/** The coming notifications. `sent` is what the phone has already said. Most weeks have hardly any, and none is fine. */
export function planNudges(l: Ledger, now: Date, sent: NudgeLog[] = []): Nudge[] {
  const out = [...askedFor(l, now), ...losing(l, now, sent), ...reached(l, now, sent)].filter((n) => n.when > now);
  const said = sent.map((n) => ({ about: n.about, day: dayNumber(new Date(n.at)) }));
  /** A day that already brings something they asked for doesn't need our ideas too. */
  const taken = new Set([...out.map((n) => dayNumber(n.when)), ...said.filter((x) => !isOurs(x.about)).map((x) => x.day)]);
  const ours = said.filter((x) => isOurs(x.about));
  const ideas = Array.from({ length: OURS.daysAhead }, (_, i) => ourIdeas(l, addDays(now, i))).flat().filter((n) => n.when > now);
  for (const { rank: _, ...n } of ideas.sort((a, b) => a.rank - b.rank || a.when.getTime() - b.when.getTime())) {
    const day = dayNumber(n.when);
    if (taken.has(day) || ours.some((x) => Math.abs(x.day - day) < (x.about === n.about ? 7 : OURS.daysApart))) continue;
    const days = [...ours.map((x) => x.day), day].sort((a, b) => a - b);
    if (days.some((d, i) => days[i + OURS.inAWeek] - d < 7)) continue;
    ours.push({ about: n.about, day });
    out.push(n);
  }
  return out.sort((a, b) => a.when.getTime() - b.when.getTime());
}

/** The nudge that fits this moment best, for "Show me a nudge". It ignores the clock but not the facts. */
export function nudgeForNow(l: Ledger, now: Date): Nudge | undefined {
  const away = (n: Nudge) => Math.abs(n.when.getTime() - now.getTime());
  // A wish that is ready stays worth a word until they decide. Nothing else is raised on another day than its own.
  const asked = askedFor({ ...l, wishes: l.wishes.filter((w) => new Date(w.readyAt) <= now) }, now).filter((n) => n.about.startsWith('wish-') || dayKey(n.when) === dayKey(now));
  return [...asked, ...ourIdeas(l, now)].sort((a, b) => away(a) - away(b))[0];
}
