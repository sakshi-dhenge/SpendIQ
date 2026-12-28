import { bookOf, isSpent, monthOf } from '../core/book.ts';
import { asOf } from '../core/days.ts';
import { monthName, monthShort, rupees, shortDate } from '../core/format.ts';
import { moversOf, paymentsOf, pictureOf, wide, type Group, type Names, type Picture, type Tone } from '../core/marks.ts';
import { daysCloser, hasGoal } from '../core/money.ts';
import { stoodOut } from '../core/months.ts';
import { running } from '../core/repeats.ts';
import { draw, REST, type Drawn } from '../core/screen.ts';
import type { Lang } from '../core/types.ts';
import { insightWords } from '../i18n/insights.ts';
import { payeeName } from '../i18n/payee.ts';
import { partName } from '../i18n/screen.ts';
import { storyCopy } from '../i18n/story.ts';
import { wayWords } from '../i18n/ways.ts';
import { cabs } from './insights/cabs.ts';
import { cantWait, insightsOf, type Insight } from './insights/index.ts';
import { chargesOf } from './insights/look.ts';
import { orders } from './insights/orders.ts';
import { twice } from './insights/twice.ts';
import { knownOf } from './know.ts';
import { repeatIs } from './nextMonth.ts';
import type { Ledger } from './now.ts';
import { waysOf, type Way } from './ways.ts';

/**
 * A month in at most five sentences, each with the picture that shows it: all of it, where it went, what changed, what they
 * may not have seen, and one thing for the next month. Everything here is worked out from their payments. A sentence with
 * nothing true to say is left out, and with fewer than three there is no story.
 */
export type Is = 'all' | 'where' | 'changed' | 'unseen' | 'next';
export type Part = {
  is: Is;
  /** The phone's own sentence. */
  line: string;
  picture: Picture;
  /** The change it proposes, on the last part. */
  way?: Way;
  notes?: Notes;
};
/** What makes a month of bare marks readable: its first and last day, and what the tallest one was. */
export type Notes = { ends: [string, string]; top: { id: string; amount: string; name: string } };
export type Story = { back: number; /** A moment in the month it tells. */ at: Date; parts: Part[] };

/** With fewer payments there is no month to tell. */
const FEW = 8;
const LEAST = 3;
/** Two months closer than this, or than this part of the earlier one, were the same to anybody living them. */
const SAME = 300;
const PART = 0.02;
/** A name under the marks is a word or two. */
const SHORT = 18;
/** The room every phone has under the marks for the names of the parts, at the size they are written, and the gap between two. */
const [ROOM, NAME, APART] = [296, 14, 24];
/** As many payments as every phone can draw one by one, by how many budgets they are in: names and gaps take room too. */
const EACH = [0, 48, 40, 32];
/** Home says these itself, or they aren't about payments. */
const NOT_NEWS = ['free', 'ahead', 'found'];
/** A habit loses this many of its payments. */
const FEWER = 2;

type Ids = { amount: (id: string) => number; time: (id: string) => number };
const group = (key: string, label: string, tone: Tone, ids: string[], { amount }: Ids): Group => ({ key, label, tone, marks: ids.filter((id) => amount(id) > 0).map((id) => ({ ids: [id], size: amount(id) })) });
const beside = (...groups: Group[]): Picture | undefined => (groups.some((g) => g.tone !== 'rest' && g.marks.length) ? { how: 'beside', lanes: [{ key: 'all', groups: groups.filter((g) => g.marks.length) }] } : undefined);
/** Some payments in colour, in front of everything else of the month. */
function among(lit: string[], label: string, month: string[], of: Ids): Picture | undefined {
  const own = new Set(lit);
  // What it rests on can be older than the month. All of it is drawn, so that the picture holds as many as the sentence counts.
  return beside(group('lit', label, 'answer', [...lit].sort((a, b) => of.time(a) - of.time(b)), of), group(REST, '', 'rest', month.filter((id) => !own.has(id)), of));
}

/** Rent, bills and the like that leave every month by themselves. A plan they could stop is still their choice. */
const goesMonthly = (l: Ledger, now: Date) => new Set(running(l.spends, now, l.choices).filter((u) => u.every === 'month' && !['plan', 'other'].includes(repeatIs(u, l))).flatMap((u) => chargesOf(u, l.spends).map((s) => s.id)));

const firstSentence = (text: string) => text.split(/(?<=[.।?]) /)[0];

/** The payments a way to save is about, and which of them it would spare. */
function paymentsOfWay(w: Way, l: Ledger): { kept: string[]; others: string[] } {
  const rule = { orders, cabs, twice }[w.kind as 'orders' | 'cabs' | 'twice'];
  if (w.charge) return { kept: chargesOf(w.charge, l.spends).slice(-1).map((s) => s.id), others: [] };
  const proof = rule?.look(l, w.at).find((x) => x.id === w.id)?.proof ?? [];
  if (w.kind === 'twice') {
    const { byId } = bookOf(l.spends);
    const least = proof.filter((id) => byId.get(id)?.name === w.facts.least || byId.get(id)?.s.merchant === w.facts.least);
    const kept = least.length ? least : proof.slice(-1);
    return { kept, others: proof.filter((id) => !kept.includes(id)) };
  }
  return { kept: proof.slice(-FEWER), others: proof.slice(0, -FEWER) };
}

/** The story of the month `back` months ago, or nothing when there is too little to tell. */
export function storyOf(l: Ledger, now: Date, back: number, lang: Lang): Story | undefined {
  const at = asOf(back, now);
  const say = storyCopy[lang];
  const month = monthName(at, lang);
  const before = new Date(at.getFullYear(), at.getMonth() - 1, 1);
  const { byId, months } = bookOf(l.spends);
  const of: Ids = { amount: (id) => byId.get(id)?.s.amount ?? 0, time: (id) => byId.get(id)?.ts ?? 0 };
  const names: Names = {
    // Beside a reason, everything else needs no name: it is what isn't in colour.
    part: (p, by) => (by === 'reason' && p.key === REST ? '' : partName(p, by, l, lang)),
    // Each side says what it came to, on a line of its own.
    side: (d, which) => { const short = monthShort(which ? before : at, lang); return `${back ? short : say.days(d.till, short)}\n${rupees(d.slices[which].amount)}`; },
  };
  const look = (d: Drawn | undefined) => (d ? pictureOf(d, l, at, names) : undefined);
  const money = { period: 'this_month' as const };
  const parts: Part[] = [];

  const total = draw({ as: 'total', of: money }, l, at);
  if (total?.as !== 'total' || total.count < FEW) return undefined;
  const all = paymentsOf(money, l, at);
  const first = look(total);
  if (!first) return undefined;
  const inTime = [...all].sort((a, b) => of.time(a) - of.time(b));
  const top = byId.get([...all].sort((a, b) => of.amount(b) - of.amount(a))[0])!;
  const day = (id: string) => shortDate(new Date(of.time(id)), lang);
  const notes: Notes = { ends: [day(inTime[0]), day(inTime.at(-1)!)], top: { id: top.s.id, amount: rupees(top.s.amount), name: payeeName(top.name, lang) } };
  parts.push({ is: 'all', line: say.all(month, total.count, total.amount, !back), picture: first, notes });

  // The sentence names exactly the parts the picture shows: three when their names are short, and fewer when
  // their payments couldn't be told apart. What nobody could place has no name worth saying, however large it is, so it stands
  // with everything else.
  const split = draw({ as: 'split', of: money, by: 'budget' }, l, at);
  if (split?.as === 'split') {
    const named = split.parts.filter((p) => p.key !== REST && p.key !== 'unsorted').sort((a, b) => b.amount - a.amount);
    // Rent is no answer to where the month went. When the largest part holds some, all that goes every month stands apart.
    const monthly = goesMonthly(l, now);
    const sum = (ids: string[]) => ids.reduce((n, id) => n + of.amount(id), 0);
    const chosen = named[0]?.ids.some((id) => monthly.has(id)) ? named.map((p) => { const ids = p.ids.filter((id) => !monthly.has(id)); return { ...p, ids, count: ids.length, amount: sum(ids) }; }).filter((p) => p.count).sort((a, b) => b.amount - a.amount) : [];
    const real = chosen.length ? chosen : named;
    const fixed = chosen.length ? named.flatMap((p) => p.ids.filter((id) => monthly.has(id))) : [];
    const name = (p: (typeof real)[number]) => names.part(p, 'budget');
    const under = (p: (typeof real)[number]) => say.short[p.key] ?? name(p);
    const others = names.part({ key: REST, name: '', amount: 0, count: 0, ids: [] }, 'budget');
    const fits = (n: number) => real.slice(0, n).reduce((w, p) => w + wide(under(p), NAME) + APART, wide(others, NAME)) <= ROOM;
    const apart = (n: number) => real.slice(0, n).reduce((sum, p) => sum + p.count, 0) <= EACH[n];
    // What goes every month takes the room of a second name.
    const shown = real.slice(0, (fixed.length ? undefined : [3, 2].find((n) => real.length >= n && (n < 3 || fits(n)) && apart(n))) ?? 1);
    const own = new Set([...shown.flatMap((p) => p.ids), ...fixed]);
    const largest = (ids: string[]) => [...ids].sort((a, b) => of.amount(b) - of.amount(a));
    const picture = beside(...shown.map((p, i) => group(p.key, under(p), i ? 'near' : 'answer', largest(p.ids), of)), group('monthly', say.monthly, 'near', largest(fixed), of), group(REST, others, 'rest', largest(all.filter((id) => !own.has(id))), of));
    const [top, ...then] = shown;
    const unplaced = split.parts.find((p) => p.key === 'unsorted')?.amount ?? 0;
    if (top && picture) parts.push({ is: 'where', line: say.where(name(top), top.amount, then.map(name), top.amount >= unplaced, sum(fixed)), picture });
  }

  let reason = '';
  const versus = draw({ as: 'versus', of: money, than: 'last_month' }, l, at);
  if (versus?.as === 'versus' && versus.whole) {
    const by = versus.slices[0].amount - versus.slices[1].amount;
    const [main] = moversOf(versus);
    const moved = main && main.key !== REST ? main.now - main.before : 0;
    // A reason larger than the whole difference would need a second sentence to be believed.
    const fair = moved * by > 0 && Math.abs(moved) >= SAME && Math.abs(moved) <= Math.abs(by) * 1.25;
    const drawn = look(versus);
    // Without a reason in the sentence, nothing in the picture is picked out either: the two months, each as long as it was.
    const picture = drawn && (fair ? drawn : { ...drawn, lanes: drawn.lanes.map((x) => ({ ...x, groups: [{ key: REST, label: '', tone: 'rest' as Tone, marks: x.groups.flatMap((g) => g.marks) }] })) });
    if (Math.abs(by) >= Math.max(SAME, versus.slices[1].amount * PART) && picture) {
      if (fair) reason = names.part(main, 'reason');
      // A shop paid in only one of the two months is said as that: "of that" holds while it is no more than the difference.
      const oneOff = fair && !!main.name && Math.abs(moved) <= Math.abs(by) && (main.nowCount === 0 || main.beforeCount === 0);
      const why = !fair ? '' : ` ${oneOff ? (main.nowCount ? say.reasonNew(reason, Math.abs(moved), monthName(before, lang)) : say.reasonGone(reason, Math.abs(moved), back ? month : undefined)) : say.reason(reason, Math.abs(moved), moved > 0, !back)}`;
      parts.push({ is: 'changed', line: `${say.changed(Math.abs(by), by > 0, monthName(before, lang), !back)}${why}`, picture });
    }
  }

  // Only this month's insights speak of "this month". A month that is over is told by what stood out in it.
  // A habit to try says more about next month than a plan to stop, which they may well want to keep.
  const ways = waysOf(l, now);
  const way = ways.find((w) => !w.charge) ?? ways[0];
  const home = back ? undefined : knownOf(l, now)[0]?.id;
  const nameIn = (x: Insight) => String(x.facts.place ?? x.facts.name ?? '');
  const insight = back ? undefined : insightsOf(l, now).find((x: Insight) => x.proof.length && !cantWait(x) && !NOT_NEWS.includes(x.kind) && x.id !== home && x.id !== way?.id && x.kind !== way?.kind && !(reason && nameIn(x) === reason));
  const place = stoodOut(l, now, back).find((x) => x.kind === 'place' && x.place.name !== reason);
  if (insight) {
    const { title, note } = insightWords(insight, lang);
    const budget = l.categories.find((k) => k.id === insight.about);
    const label = nameIn(insight) && nameIn(insight).length <= SHORT ? nameIn(insight) : budget ? names.part({ key: budget.id, name: '', amount: 0, count: 0, ids: [] }, 'budget') : '';
    const picture = among(insight.proof, label, all, of);
    if (picture) parts.push({ is: 'unseen', line: `${title}${/[.।?]$/.test(title) ? '' : say.stop} ${firstSentence(note)}`, picture });
  } else if (place?.kind === 'place') {
    const paid = (months.get(monthOf(at)) ?? []).filter((e) => isSpent(e) && e.ts <= +at && e.name === place.place.name).map((e) => e.s.id);
    const picture = among(paid, place.place.name, all, of);
    if (picture && paid.length === place.place.count) parts.push({ is: 'unseen', line: say.wentBack(place.place.name, place.place.count, place.place.total), picture });
  }

  if (way) {
    const { title } = wayWords(way, lang);
    const next = monthName(new Date(now.getFullYear(), now.getMonth() + 1, 1), lang);
    const days = hasGoal(l.goal) ? Math.floor(daysCloser(way.saves, l.goal)) : 0;
    const { kept, others } = paymentsOfWay(way, l);
    const budget = l.categories.find((c) => c.id === way.budget);
    // A habit is shown among its own payments, and a plan among everything else of the month.
    const picture = (others.length ? beside(group('kept', say.kept, 'answer', kept, of), group('habit', budget ? names.part({ key: budget.id, name: '', amount: 0, count: 0, ids: [] }, 'budget') : '', 'near', others, of))
      : beside(group('kept', say.kept, 'answer', kept, of), group(REST, '', 'rest', all.filter((id) => !kept.includes(id)), of)))
      ?? beside(group('habit', '', 'near', all, of));
    if (picture) parts.push({ is: 'next', line: days ? say.nextGoal(next, title, way.saves, l.goal.name, days) : say.next(next, title, way.saves), picture, way });
  }
  return parts.length >= LEAST ? { back, at, parts } : undefined;
}

/** The story is offered on Home in the last days of a month, when most of it can be told. */
export const FROM_DAY = 25;

const digitsOf = (text: string) => [...text.normalize('NFKC').replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)).replace(/(?<=\d),(?=\d)/g, '').matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
const wordsOf = (text: string) => text.split(/\s+/).filter(Boolean);
/** A word that makes a new amount out of an old one. */
const SUMS = /\b(half|double|twice|thrice|triple|percent|average)\b|%|आधा|आधे|दुगुन|दुगन|दोगुन|प्रतिशत|औसत|निम्म|दुप्पट|टक्के|सरासरी/i;
const TAG = /(?:person|health|payee)_\d+/;
/** Said in every language, and nobody's name. */
const PLAIN = ['savvy', 'upi', 'emi', 'sip', 'ai'];
const MOST_WORDS = 28;
const FEWEST_WORDS = 5;

/**
 * Whether a warmer line may stand in for the phone's own. Every number in it has to be in the phone's sentence, with its
 * first amount among them, and it may name nothing the sentence didn't: `names` are the shops, people, budgets and the goal
 * the phone knows, and any other word in Latin letters is taken for a name too.
 */
export function lineHolds(own: string, got: string, lang: Lang, names: string[] = []): boolean {
  const line = got.trim();
  const count = wordsOf(line).length;
  if (count < FEWEST_WORDS || count > MOST_WORDS || /[!@{}<>\n]/.test(line) || TAG.test(line)) return false;
  if ((lang !== 'en-IN') !== /[\u0900-\u097F]/.test(line)) return false;
  const [mine, theirs] = [digitsOf(own), digitsOf(line)];
  if (theirs.some((n) => !mine.includes(n))) return false;
  const amount = /₹\s?([\d,]+)/.exec(own)?.[1];
  if (amount && !theirs.includes(Number(amount.replace(/,/g, '')))) return false;
  if (SUMS.test(line) && !SUMS.test(own)) return false;
  const [low, said] = [own.toLowerCase(), line.toLowerCase()];
  if (names.some((n) => n.length > 2 && said.includes(n.toLowerCase()) && !low.includes(n.toLowerCase()))) return false;
  // In English a name is a capital inside a sentence. In Hindi and Marathi any English word is one.
  const latin = lang === 'en-IN' ? [...line.matchAll(/(?<![.?]\s|^)\b\p{Lu}[\p{L}’'-]+/gu)].map((m) => m[0]).filter((w) => !/^I(?:’|'|$)/.test(w)) : line.match(/[A-Za-z][A-Za-z’'-]+/g) ?? [];
  return latin.every((w) => PLAIN.includes(w.toLowerCase()) || low.includes(w.toLowerCase()));
}
