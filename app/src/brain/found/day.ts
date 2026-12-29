import { accountsNow } from '../../core/accounts.ts';
import { bookOf } from '../../core/book.ts';
import { monthName } from '../../core/format.ts';
import { placeFor } from '../../core/merchants.ts';
import { categoryState, dayKey, hasGoal, missingStart, monthState } from '../../core/money.ts';
import { running } from '../../core/repeats.ts';
import { draw } from '../../core/screen.ts';
import type { Lang } from '../../core/types.ts';
import { coachCopy } from '../../i18n/coach.ts';
import { askCopy } from '../../i18n/found.ts';
import { insightWords } from '../../i18n/insights.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { categoryWords } from '../../i18n/words.ts';
import { wayWords, waysCopy } from '../../i18n/ways.ts';
import { cantWait, insightsOf } from '../insights/index.ts';
import { named, nameOf, thisMonth } from '../insights/look.ts';
import type { Insight } from '../insights/types.ts';
import { IN_WAYS, SAID_ALREADY } from '../know.ts';
import type { Ledger } from '../now.ts';
import { waysOf, type Way } from '../ways.ts';
import { firstLineHolds, saidHolds, textOf } from './holds.ts';
import { patternsOf, verified } from './prove.ts';
import { KINDS, type Choice, type Claim, type DayFact, type Line, type Said } from './types.ts';

/**
 * What a day can be made of. The phone works out every fact and every question here, the model chooses among them once a
 * day, and what it chose is looked up again whenever it is shown. A fact that stopped being true is gone the same moment.
 */

/** How often an app was opened stays on the phone. */
const STAYS = ['visits'];
/** A renewal that is close is a thing to do, and has a card of its own. */
const isHabit = (w: Way) => !w.charge;

/** Today's choice, or nothing on any other day and in another language. */
export const choiceNow = (l: Pick<Ledger, 'found' | 'profile'>, now: Date): Choice | undefined => (l.found?.day === dayKey(now) && l.found.lang === l.profile.lang ? l.found : undefined);

export const claimKey = (c: Claim) => [c.shape, c.subject, c.other, c.when].join(':');
const ofInsight = (x: Insight, lang: Lang): DayFact => { const { title, note } = insightWords(x, lang); return { id: x.id, kind: x.kind, title, note, about: x.about }; };
const ofPattern = (x: Insight, claim: Claim, lang: Lang): DayFact => ({ ...ofInsight(x, lang), id: claimKey(claim), kind: claim.shape, claim });
/** An insight and a way to save can have one name: "orders" is both. */
export const wayFact = (id: string) => `way:${id}`;
function ofWay(w: Way, lang: Lang): DayFact {
  const { title, why } = wayWords(w, lang);
  // What it keeps, and where that comes from. The rest is on the page a tap opens.
  return { id: wayFact(w.id), kind: 'way', title, note: textOf({ title: waysCopy[lang].home(w.saves), note: why.split(/(?<=[.।]) /)[0] }, lang), about: w.budget };
}

/** Everything proved that could lead "Good to know" today. What can't wait leads by itself and isn't offered. */
export function factsOf(l: Ledger, now: Date, muted: string[] = []): DayFact[] {
  const { lang } = l.profile;
  const rules = insightsOf(l.found ? { ...l, found: undefined } : l, now);
  const ways = waysOf(l, now).filter(isHabit);
  return [
    ...patternsOf(l, now, rules, muted).map((x) => ofPattern(x.insight, x.claim, lang)),
    ...rules.filter((x) => !cantWait(x) && ![...SAID_ALREADY, ...STAYS, ...(ways.length ? IN_WAYS : [])].includes(x.kind)).map((x) => ofInsight(x, lang)),
    ...ways.map((w) => ofWay(w, lang)),
  ];
}

/** A chosen fact as it stands now. */
function factNow(l: Ledger, now: Date, id: string, claim?: Claim): DayFact | undefined {
  const { lang } = l.profile;
  if (claim) {
    const [x] = verified(l, now, insightsOf({ ...l, found: undefined }, now), [claim]);
    return x && ofPattern(x.insight, claim, lang);
  }
  const x = insightsOf(l, now).find((i) => i.id === id);
  if (x) return ofInsight(x, lang);
  const w = waysOf(l, now).find((i) => wayFact(i.id) === id && isHabit(i));
  return w && ofWay(w, lang);
}

/** Every name her words could wrongly bring in. "Other" is a budget and also a word. */
const namesOf = (l: Ledger) => [...new Set([...bookOf(l.spends).rows.map((e) => e.name), ...l.categories.filter((c) => c.id !== 'other').map((c) => c.name), l.goal.name])].filter((n) => /\p{L}/u.test(n));

/** The fact that leads Home today, in her words while they still fit it, and otherwise in the phone's. */
export function leadOf(l: Ledger, now: Date): (DayFact & { hers: boolean }) | undefined {
  const c = choiceNow(l, now);
  const fact = c?.id ? factNow(l, now, c.id, c.claim) : undefined;
  if (!c || !fact) return undefined;
  const hers = !!c.words && saidHolds(fact, c.words, c.lang, namesOf(l));
  return { ...fact, id: c.id, ...(hers && c.words), hers };
}

/** Where the month stands, for her first line on a day without one of her own. */
function standing(l: Pick<Ledger, 'categories' | 'spends'> & Parameters<typeof draw>[1], now: Date, lang: Lang): Line[] {
  const say = talkCopy[lang].hello;
  const d = draw({ as: 'versus', of: { period: 'this_month' }, than: 'last_month' }, l, now);
  const by = d?.as === 'versus' && d.whole ? d.slices[0].amount - d.slices[1].amount : 0;
  const { left } = monthState(l.categories, l.spends, now);
  return [
    ...(Math.abs(by) >= 100 ? [{ id: 'pace', line: (by < 0 ? say.lighter : say.heavier)(Math.abs(by), monthName(new Date(now.getFullYear(), now.getMonth() - 1, 1), lang)) }] : []),
    ...(!missingStart(l, now) && left > 0 ? [{ id: 'left', line: say.left(left) }] : []),
  ];
}
const unmarked = (s: string) => s.replace(/\*\*/g, '');
export const hellosOf = (l: Ledger, now: Date): Line[] => standing(l, now, l.profile.lang).map((x) => ({ ...x, line: unmarked(x.line) }));

/** Her first line on her own page: one true thing about their month, with its first amount in bold. */
export function helloFor(l: Ledger, now: Date): string | undefined {
  const { lang } = l.profile;
  const own = standing(l, now, lang);
  const c = choiceNow(l, now);
  if (c?.hello) {
    const { id, line, claim } = c.hello;
    const mine = own.find((x) => x.id === id);
    const fact = mine ? undefined : factNow(l, now, id, claim);
    const text = mine ? unmarked(mine.line) : fact && textOf(fact, lang);
    if (text && firstLineHolds(text, line, lang, namesOf(l))) return line.trim().replace(/₹\s?\d[\d,]*/, '**$&**');
  }
  return own[0]?.line;
}

const NEXT_DAYS = 7;
/** What she can answer with their payments, made of what is true today. The first three are what every day can start with. */
export function questionsOf(l: Ledger, now: Date): Line[] {
  const { lang } = l.profile;
  const t = coachCopy[lang].ideas;
  const say = askCopy[lang];
  const words = (id?: string) => { const c = l.categories.find((x) => x.id === id && x.id !== 'other'); return c && categoryWords(lang, c); };
  const states = l.categories.filter((c) => words(c.id) && c.limit > 0).map((c) => ({ c, s: categoryState(c, l.spends, now) })).sort((a, b) => b.s.spent / b.c.limit - a.s.spent / a.c.limit);
  const tight = states.find((x) => x.s.tone !== 'ok');
  const insights = insightsOf(l, now);
  const changed = insights.find((x) => x.kind === 'month' && words(x.about));
  const way = waysOf(l, now).find((w) => isHabit(w) && words(w.budget));
  const paid = new Map<string, number>();
  for (const s of thisMonth(l, now)) if (named(s) && placeFor(s)?.sure && KINDS.some((k) => k === placeFor(s)!.kind)) paid.set(nameOf(s), (paid.get(nameOf(s)) ?? 0) + s.amount);
  const [top] = [...paid].sort((a, b) => b[1] - a[1]);
  const next = running(l.spends, now, l.choices)[0];
  const all: (Line | false | undefined)[] = [
    now.getDate() > 20 ? { id: 'carry', line: t.carry(monthName(new Date(now.getFullYear(), now.getMonth() + 1, 1), lang)) } : { id: 'left', line: t.left },
    { id: 'save', line: t.save },
    { id: 'paid', line: t.paid },
    tight && { id: `where:${tight.c.id}`, line: say.where(words(tight.c.id)!) },
    way && { id: `less:${way.budget}`, line: say.less(words(way.budget)!) },
    changed && { id: `versus:${changed.about}`, line: say.versus(words(changed.about)!) },
    top && { id: `shop:${top[0]}`, line: say.shop(top[0]) },
    accountsNow(l.told ?? [], l.spends, now).cards.some((x) => x.bill && x.bill.left > 0) && { id: 'bill', line: say.bill },
    insights.some((x) => x.kind === 'twice' || x.kind === 'price_up') && { id: 'plans', line: say.plans },
    next && next.inDays <= NEXT_DAYS && { id: 'next', line: t.next },
    hasGoal(l.goal) && { id: 'goal', line: t.goal(l.goal.name) },
    { id: 'most', line: t.most },
  ];
  return all.filter((x): x is Line => !!x);
}
/** The three her page starts with: the ones chosen for today that still fit, and then the usual ones. */
export function startersOf(l: Ledger, now: Date): string[] {
  const all = questionsOf(l, now);
  const chosen = (choiceNow(l, now)?.asks ?? []).flatMap((id) => all.find((x) => x.id === id) ?? []);
  return [...new Set([...chosen, ...all].map((x) => x.line))].slice(0, 3);
}

/** What came back, with the phone's own ids in it again. Anything that wasn't offered, or doesn't hold, is left out. */
export function readDay(reply: unknown, sent: { real: ReadonlyMap<string, string>; facts: DayFact[]; banners: { budget: string; ids: string[] }[] }, l: Ledger, now: Date): Choice | undefined {
  if (!reply || typeof reply !== 'object') return undefined;
  const r = reply as { home?: { fact?: unknown; title?: unknown; note?: unknown }; tell?: unknown; hello?: { fact?: unknown; line?: unknown }; asks?: unknown; banners?: unknown };
  const text = (x: unknown) => (typeof x === 'string' ? x.trim().replace(/\s*;\s*/g, ', ') : '');
  const real = (x: unknown) => (typeof x === 'string' ? sent.real.get(x) : undefined);
  const list = (x: unknown) => (Array.isArray(x) ? [...new Set(x.flatMap((i) => real(i) ?? []))] : []);
  const { lang } = l.profile;
  const names = namesOf(l);
  const fact = sent.facts.find((f) => f.id === real(r.home?.fact));
  const words: Said = { title: text(r.home?.title), note: text(r.home?.note) };
  const helloId = real(r.hello?.fact);
  const helloFact = sent.facts.find((f) => f.id === helloId);
  const helloText = helloFact ? textOf(helloFact, lang) : hellosOf(l, now).find((x) => x.id === helloId)?.line;
  const line = text(r.hello?.line);
  const asks = list(r.asks).filter((id) => questionsOf(l, now).some((x) => x.id === id)).slice(0, 3);
  const chosen = list(r.banners);
  const banner = Object.fromEntries(sent.banners.flatMap(({ budget, ids }) => { const id = chosen.find((x) => ids.includes(x)); return id ? [[budget, id.slice(budget.length + 1)]] : []; }));
  const day = dayKey(now);
  return {
    day, lang, id: fact ? (fact.claim ? `found:${day}` : fact.id) : '',
    ...(fact && { kind: fact.kind, claim: fact.claim, about: fact.about, ...(saidHolds(fact, words, lang, names) && { words }), tell: r.tell === true && worthTelling(fact) }),
    ...(helloId && helloId !== fact?.id && helloText && firstLineHolds(helloText, line, lang, names) && { hello: { id: helloId, line, ...(helloFact?.claim && { claim: helloFact.claim }) } }),
    ...(asks.length && { asks }), ...(Object.keys(banner).length && { banner }),
  };
}
/** A familiar time of day and an idea for saving can wait until they open the app. */
export const worthTelling = (f: Pick<DayFact, 'kind'>) => f.kind !== 'cluster' && f.kind !== 'way';
