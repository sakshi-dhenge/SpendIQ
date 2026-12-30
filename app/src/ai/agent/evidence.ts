import { repeatIs } from '../../brain/nextMonth.ts';
import { bookOf } from '../../core/book.ts';
import { goalsNow } from '../../core/goal.ts';
import { dayKey } from '../../core/money.ts';
import { habitFacts } from './tools/meant.ts';
import { drawnFor } from './tools/look.ts';
import type { Drawn } from '../../core/screen.ts';
import type { Month } from '../outbound.ts';
import { nextPayday } from './facts.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { running } from '../../core/repeats.ts';
import { payeeOf, who, type Made, type ToolCtx, type World } from './context.ts';
import { EVERYDAY, familyOf, keyOf, lookFacts, monthFacts, placeKey, standing, type Fact } from './meaning.ts';
import { numbersOf, type Said } from './numbers.ts';
import { namesOf, readFrom, type Change, type Proof } from './proof.ts';
import { monthKey, type Is, type Names } from './reader.ts';
import { sheetOf } from './sheet.ts';
import type { Call, Card, Result } from './types.ts';

/** Gathers what an answer may be proven with: the ledger as it is now, what the tools found in it, and what was told before. */

/** The parts of the ledger every figure comes from. Each is a new object when anything in it changes. */
export type Stamp = Pick<World, 'spends' | 'told' | 'categories' | 'goal' | 'profile'> & { day: string };
export const stampOf = (l: World, now: Date): Stamp => ({ spends: l.spends, told: l.told, categories: l.categories, goal: l.goal, profile: l.profile, day: now.toDateString() });
/** A store may hand out a new copy of the same rows, so what isn't the same object is compared by what is in it. */
export const sameStamp = (a: Stamp | undefined, b: Stamp) => a === b || (!!a && (Object.keys(b) as (keyof Stamp)[]).every((k) => a[k] === b[k] || (JSON.stringify(a[k])?.length === JSON.stringify(b[k])?.length && JSON.stringify(a[k]) === JSON.stringify(b[k]))));

export type Found = { call: Call; made: Made; said: Result; /** The ledger it was read from. */ stamp?: Stamp };
type Asked = { l: World; now: Date; talk: ToolCtx['talk']; ran: Found[]; month?: Month; /** Said by them or by a page. */ given: ReadonlySet<number>; /** Of whoever the question names. */ named?: Fact[] };

const isSum = (c?: Card) => c?.is === 'look' && c.look.as === 'sum';
const looksOf = (cards: Card[]) => cards.flatMap((c) => (c.is === 'look' && c.look.as !== 'route' ? [c] : []));
/** The meaning of what a look drew, by the payments in it. */
export function factsOfLook(card: Extract<Card, { is: 'look' }>, l: World, now: Date, talk: ToolCtx['talk']): Fact[] {
  const ctx = { l, talk };
  return [card.drawn, ...(card.inside ? [card.inside] : [])].flatMap((d) => lookFacts(d, l, now, (id) => payeeOf(ctx, id), (name, id) => (id ? who(ctx, id, name) : name)));
}

/** The payments behind numbered rows. */
export const paymentFacts = (ids: string[], l: World, talk: ToolCtx['talk']): Fact[] => { const { byId } = bookOf(l.spends); return ids.flatMap((id): Fact[] => { const e = byId.get(id); return e ? [{ amount: Math.round(e.s.amount), is: 'spent', of: placeKey(e.name), names: [...new Set([payeeOf({ l, talk }, id), e.name])] }] : []; }); };

/** Told at every moment, so whatever another source says of them has to agree. */
const KNOWN = new Set<Is>(['bank', 'left', 'free', 'limit', 'owed', 'target', 'to_go', 'minimum', 'pay']);
/** Drops what an older reading says of a figure that is known now to be another one. */
const agreeing = (facts: Fact[], now: Fact[], fresh: boolean) => facts.filter((f) => {
  if (!KNOWN.has(familyOf(f.is))) return true;
  if (now.some((x) => x.amount === f.amount && familyOf(x.is) === familyOf(f.is) && (!f.of || !x.of || x.of === f.of))) return true;
  // A plan's "₹9,731 stays free" is a figure of its own. With a name to it, there is only one.
  return fresh && !(f.of && now.some((x) => familyOf(x.is) === familyOf(f.is) && x.of === f.of));
});

/** Why a figure is another one now, only as far as the two ledgers show it. */
export function whyChanged(was: Fact, before: Stamp | undefined, l: World, at: string): string | undefined {
  if (!before) return undefined;
  const had = new Set(before.spends.map((s) => s.id));
  const more = l.spends.filter((s) => !had.has(s.id) && s.source !== 'plan');
  const bank = ['bank', 'free', 'owed', 'minimum', 'bill'].includes(familyOf(was.is));
  if (bank && before.told?.some((r) => r.early)) return 'their bank emails were still being read then';
  if (was.is === 'limit' || (familyOf(was.is) === 'left' && before.categories.find((c) => c.id === was.of)?.limit !== l.categories.find((c) => c.id === was.of)?.limit)) return 'the limit was changed since';
  const old = new Set(before.told);
  const told = bank ? (l.told ?? []).filter((r) => !old.has(r)) : [];
  if (told.some((r) => r.via === 'mail')) return 'more bank emails were read since';
  if (told.some((r) => r.kind === 'balance')) return 'the bank told a new balance since';
  if (!more.length) return undefined;
  return `${more.length === 1 ? 'a payment' : `${more.length} payments`} ${more.every((s) => s.at < at) ? 'from before' : ''} came in since`.replace('  ', ' ');
}

export function evidence({ l, now, talk, ran, month, given, named = [] }: Asked): Proof & { /** Amounts a tool gave and nobody said the meaning of, by the call. */ bare: { call: Call; said: Said }[] } {
  const stamp = stampOf(l, now);
  const { facts: firm, unknown } = standing(l, now);
  if (month) firm.push(...monthFacts(month, now));
  firm.push(...sheetOf({ l, now, talk, heard: '', lang: 'en-IN' } as unknown as ToolCtx).facts);
  const tagged: Fact[] = [...named];
  const own = new Set(given);
  const supposed = new Set<number>();
  /** What each sum was made from. That it was worked out says nothing of what it is. */
  const sums = new Map<number, number[]>();
  const summed = (d: Drawn) => { if (d.as !== 'sum' || d.unit || !/[-+*/]/.test(d.sum)) return; const [value, parts] = [Math.round(d.value), [...numbersOf([d.working])]]; if (!given.has(value) && !parts.every((n) => given.has(n))) sums.set(value, parts); };
  const texts: { text: string; is?: Is; call?: Call; fresh: boolean }[] = [];
  for (const { call, made, said, stamp: from } of ran) {
    if (made.failed) continue;
    if (call.name === 'web' || call.name === 'shops' || call.name === 'known') continue;
    const fresh = !from || sameStamp(from, stamp);
    if (made.facts) tagged.push(...agreeing(made.facts, firm, fresh));
    if (made.card?.is === 'look' && made.card.look.as !== 'sum') {
      const drawn = fresh ? made.card.drawn : drawnFor(made.card.look, { l, now } as ToolCtx);
      if (drawn) tagged.push(...factsOfLook({ ...made.card, drawn, ...(!fresh && { inside: undefined }) }, l, now, talk));
      if (fresh) texts.push({ text: said.text, is: made.card.look.as === 'repeats' ? 'bill' : 'spent', call, fresh });
      continue;
    }
    if (made.rows) tagged.push(...paymentFacts(made.rows, l, talk));
    // A sum they asked for and a thing that was done are theirs. What they mean stands beside them on the card.
    if (made.card?.is === 'look') summed(made.card.drawn);
    if (call.name === 'work_out' || call.name === 'do') { if (!made.facts) for (const n of numbersOf([said.text])) own.add(n); } else if (fresh) texts.push({ text: said.text, call, fresh });
  }
  // A habit and what less of it keeps stand in many of the phone's own texts.
  if (ran.some((x) => x.call.name === 'status' && !x.made.failed)) tagged.push(...habitFacts({ l, now, talk }));
  const old: Fact[] = [];
  const changed: Change[] = [];
  const turns = [...talk.turns].reverse();
  for (const t of turns) {
    const same = sameStamp(talk.stamps.get(t.id), stamp);
    for (const c of looksOf([...t.cards, ...(t.basis ?? [])])) {
      if (c.look.as === 'sum') { if (same) summed(c.drawn); if (same) for (const n of numbersOf([String(Math.round(c.drawn.as === 'sum' ? c.drawn.value : 0))])) own.add(n); continue; }
      const drawn = same ? c.drawn : drawnFor(c.look, { l, now } as ToolCtx);
      if (drawn) tagged.push(...factsOfLook({ ...c, drawn, ...(!same && { inside: undefined }) }, l, now, talk));
    }
    if (same) for (const r of talk.saw.get(t.id) ?? []) if (!isSum(talk.cards.get(r.id))) texts.push({ text: r.text, fresh: false, ...(talk.cards.get(r.id)?.is === 'look' && { is: 'spent' as const }) });
  }
  // What was told while the ledger was the same as now is as true as it was then.
  for (const t of turns) if (t.said && sameStamp(talk.stamps.get(t.id), stamp)) tagged.push(...t.said);
  // A look at the months calls the everyday part "a usual month", which takes the regular payments too.
  const everyday = firm.find((f) => f.of === EVERYDAY)?.amount;
  const looked = tagged.filter((f) => !(f.is === 'usual' && !f.of && f.amount === everyday));
  const names: Names = namesOf([...firm, ...looked]);
  const facts = [...firm, ...looked];
  const bare: { call: Call; said: Said }[] = [];
  for (const { text, is, call, fresh } of texts) {
    const read = readFrom(text, names, facts, now, is);
    // "₹13,250 of what is free" doesn't make ₹13,250 free: what the ledger says of an amount goes before what a text seems to.
    facts.push(...agreeing(read.facts, firm, fresh).filter((f) => !['free', 'bank', 'left'].includes(f.is) || !firm.some((x) => x.amount === f.amount && familyOf(x.is) !== f.is)));
    for (const x of read.supposed) supposed.add(x.value);
    if (call) bare.push(...read.bare.filter((x) => !given.has(x.value)).map((said) => ({ call, said })));
  }
  const seen = new Set<string>();
  for (const t of turns) for (const was of t.said ?? []) {
    const key = keyOf(was);
    if (seen.has(key)) continue;
    seen.add(key);
    if (facts.some((f) => f.amount === was.amount && f.is === was.is && (f.of === was.of || !was.of))) continue;
    // What a changed ledger can't show again is no longer proven, and says nothing about what is so now.
    old.push(was);
    const is = firm.find((f) => keyOf(f) === key);
    const why = whyChanged(was, talk.stamps.get(t.id), l, t.at);
    const gone = !is && unknown.some((u) => u.is.includes(was.is));
    if ((KNOWN.has(familyOf(was.is)) || was.is === 'saved' || was.is === 'spent') && (is || gone) && (!was.month || was.month === monthKey(now))) changed.push({ was, ...(is && { now: is }), ...(why && { why }) });
  }
  const pay = nextPayday({ l, now, talk, heard: '' } as unknown as ToolCtx);
  const held = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).accounts;
  const dues = [...(held.sure ?? held.cards).flatMap((k) => (k.bill ? [k.bill.left, k.bill.least].flatMap((n) => (n ? [{ amount: Math.round(n), on: k.bill!.due.slice(0, 10), of: `cards:${k.account}` }] : [])) : [])), ...running(l.spends, now, l.choices).map((u) => ({ amount: Math.round(u.amount), on: dayKey(u.on), of: `${repeatIs(u, l)}:${u.key}` }))];
  const paid = new Map<string, Set<number>>([['all', new Set()]]);
  for (const e of bookOf(l.spends).byId.values()) for (const key of ['all', placeKey(e.name)]) paid.set(key, (paid.get(key) ?? new Set()).add(Math.round(e.s.amount)));
  return { now, dues, paid, ...(pay && { payOn: dayKey(pay) }), names, facts, unknown, given: own, sums, supposed, old, changed, bare, before: turns.flatMap((t) => (sameStamp(talk.stamps.get(t.id), stamp) ? (talk.saw.get(t.id) ?? []).map((x) => x.text) : [])).join('\n'), steady: turns.some((t) => t.said?.length) && !old.length && !changed.length, noPay: !!talk.noPay, days: goalsNow(l, now).flatMap(({ g }) => [g.by, g.arrivesOn].flatMap((d) => (d ? [dayKey(d)] : []))) };
}
