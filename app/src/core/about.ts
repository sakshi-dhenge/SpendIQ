import type { Pack } from './shopping.ts';
import { dayKey } from './money.ts';

/**
 * What the app knows about one person: small facts, each with where it came from. It lives on the phone.
 * What they say outranks what we noticed, and a fact they removed stays removed until they say it again.
 */
type One = {
  goal: { name: string; amount?: number; by?: string };
  /** Why it matters or who it is with, in their own words. */
  goalWhy: string;
  /** Day of the month. "last" is the last working day. */
  payday: number | 'last';
  pay: number;
  /** Hours of the day when the phone stays silent. */
  quiet: { from: number; to: number };
  shoeSize: string;
};
/** One fact per subject: `bill` about "rent", `pack` about "milk", `worth` about "biryani". */
type PerSubject = {
  bill: { amount: number; day?: number };
  pack: Pack;
  /** A bank's name and nothing else: never a card number. */
  card: 'credit' | 'debit';
  worth: 'yes' | 'no';
  /** How many people share this category, them included. 1 means it is all theirs. */
  splits: number;
  habit: { amount?: number; share?: number; hour?: number; categoryId?: string };
};
export type Values = One & PerSubject;
export type Key = keyof Values;
export type SubjectKey = keyof PerSubject;
export type BillKind = 'rent' | 'emi' | 'family' | 'sip' | 'insurance';

/** One thing the person said or chose. */
export type Tell = { [K in Key]: { key: K; value: Values[K] } & (K extends SubjectKey ? { subject: string } : { subject?: undefined }) }[Key];
export type From = 'said' | 'chose' | 'noticed';
export type Fact = Tell & {
  from: From;
  /** Noticed facts only: how many payments or answers point to it, and out of how many. */
  events?: number;
  outOf?: number;
  /** 1 when it came from the person. Below 1 when we noticed it. */
  sure: number;
  at: string;
  /** Not used after this moment. */
  until?: string;
  /** They changed something we had. */
  corrected?: true;
};
export type Noticed = Tell & { events: number; outOf?: number; sure: number };

/** Ids look like "payday" or "bill:rent". */
export type Book = {
  facts: Fact[];
  /** Only the id is kept, never what the fact said. */
  removed: string[];
  asked: { id: string; at: string; setup?: true; skipped?: true }[];
};
export const emptyBook: Book = { facts: [], removed: [], asked: [] };

const DAY = 86_400_000;
const NOTICED_DAYS = 30;
export const subjectId = (s: string) => s.trim().toLowerCase();
export const idOf = (f: { key: Key; subject?: string }) => (f.subject === undefined ? f.key : `${f.key}:${subjectId(f.subject)}`);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Adds what the person said or chose. It replaces anything we had and brings back what they once removed. */
export function tell(book: Book, told: Tell[], from: 'said' | 'chose', now: Date): Book {
  const next = { ...book, facts: [...book.facts], removed: [...book.removed] };
  for (const t of told) {
    const id = idOf(t);
    const old = next.facts.find((f) => idOf(f) === id);
    if (old && old.from !== 'noticed' && same(old.value, t.value)) continue;
    const goalEnds = t.key === 'goal' ? t.value.by : undefined;
    const fact: Fact = {
      ...t, from, sure: 1, at: now.toISOString(),
      ...(goalEnds && { until: new Date(`${goalEnds}T23:59:59`).toISOString() }),
      ...(old && !same(old.value, t.value) && { corrected: true as const }),
    };
    // The reason belonged to the old goal.
    const newGoal = t.key === 'goal' && old?.key === 'goal' && old.value.name !== t.value.name;
    next.facts = [...next.facts.filter((f) => idOf(f) !== id && !(newGoal && f.key === 'goalWhy')), fact];
    next.removed = next.removed.filter((r) => r !== id);
  }
  return next;
}

export function remove(book: Book, id: string): Book {
  // Their reason has nothing to stand on without the goal.
  return { ...book, facts: book.facts.filter((f) => idOf(f) !== id && !(id === 'goal' && f.key === 'goalWhy')), removed: [...new Set([...book.removed, id])] };
}

/**
 * Replaces everything we had noticed with what is true now, so a habit that has faded goes away by itself.
 * It never touches what the person said, and never brings back what they removed.
 */
export function notice(book: Book, noticed: Noticed[], now: Date): Book {
  const theirs = book.facts.filter((f) => f.from !== 'noticed');
  const taken = new Set([...theirs.map(idOf), ...book.removed]);
  const until = new Date(now.getTime() + NOTICED_DAYS * DAY).toISOString();
  const seen = noticed.filter((n) => !taken.has(idOf(n))).map((n): Fact => {
    const before = book.facts.find((f) => idOf(f) === idOf(n));
    return { ...n, from: 'noticed', at: before?.at ?? now.toISOString(), until };
  });
  return { ...book, facts: [...theirs, ...seen] };
}

export const current = (book: Book, now: Date) => book.facts.filter((f) => !f.until || new Date(f.until) > now);

/** "bill" asks for every bill, "bill:rent" for one. */
export type Want = Key | `${SubjectKey}:${string}`;
type Known<W extends Want> = W extends SubjectKey ? Record<string, Values[W]> : W extends keyof One ? One[W] : W extends `${infer K extends SubjectKey}:${string}` ? Values[K] : never;
export type Have<W extends Want> = { [P in W]?: Known<P> };

/** The only way a feature learns about the person: it names the facts it needs and gets those, plus what is missing. */
export function read<W extends Want>(book: Book, wants: readonly W[], now: Date): { have: Have<W>; missing: W[] } {
  const facts = current(book, now);
  const have: Record<string, unknown> = {};
  for (const want of wants) {
    const one = facts.find((f) => idOf(f) === want);
    const all = facts.filter((f) => f.key === want && f.subject !== undefined);
    if (one) have[want] = one.value;
    else if (all.length) have[want] = Object.fromEntries(all.map((f) => [subjectId(f.subject!), f.value]));
  }
  return { have: have as Have<W>, missing: wants.filter((w) => !(w in have)) };
}

/** The facts each online job may send. A fact that isn't listed never leaves the phone. */
export const MAY_LEAVE = {
  compare_basket: ['pack'],
  find_product: ['shoeSize'],
  watch_price: ['shoeSize'],
} as const satisfies Record<string, readonly Key[]>;

/** What a job sends, narrowed to the facts it named and is allowed. */
export function toSend<J extends keyof typeof MAY_LEAVE>(book: Book, job: J, wants: readonly Want[], now: Date) {
  const allowed: readonly string[] = MAY_LEAVE[job];
  return read(book, wants.filter((w) => allowed.includes(w.split(':')[0])), now).have;
}

/** What the person is doing now. `subject` is the item, category or purchase it is about. */
export type Doing = { at: 'setup' | 'home' | 'goal' | 'basket' | 'shoes' | 'paying' | 'morning_after' | 'shared_spend' | 'quiet_nudge'; subject?: string };
export type Question = { id: string; key: Key; subject?: string };

/** The best first. Each one is asked only where its answer changes what the person sees next. */
const QUESTIONS: { key: Key; when: Doing['at'][]; after?: Key }[] = [
  { key: 'goal', when: ['setup', 'home'] },
  { key: 'payday', when: ['setup', 'home'] },
  { key: 'bill', when: ['setup', 'home'] },
  { key: 'pack', when: ['basket'] },
  { key: 'shoeSize', when: ['shoes'] },
  { key: 'splits', when: ['shared_spend'] },
  { key: 'quiet', when: ['quiet_nudge'] },
  { key: 'worth', when: ['morning_after'] },
  { key: 'card', when: ['paying'] },
  { key: 'goalWhy', when: ['goal'], after: 'goal' },
];
const ABOUT_ONE_THING: Key[] = ['pack', 'splits', 'worth'];
const REST_DAYS = 30;
const SKIPS_ALLOWED = 2;

/**
 * The most useful question for this moment, or none. Outside setup it is at most one a day. A skipped question rests
 * for a month, and after two skips it is never raised again. `soon` lists what another part of the app is about to
 * work out, such as bills once bank messages are being read.
 */
export function nextQuestion(book: Book, doing: Doing, now: Date, { only, soon = [] }: { only?: readonly Want[]; soon?: Key[] } = {}): Question | undefined {
  const today = dayKey(now);
  if (doing.at !== 'setup' && book.asked.some((a) => !a.setup && dayKey(new Date(a.at)) === today)) return undefined;
  const facts = current(book, now);
  for (const { key, when, after } of QUESTIONS) {
    if (!when.includes(doing.at) || soon.includes(key)) continue;
    const aboutOne = ABOUT_ONE_THING.includes(key);
    if (aboutOne && !doing.subject) continue;
    const q: Question = aboutOne ? { id: idOf({ key, subject: doing.subject }), key, subject: doing.subject } : { id: key, key };
    if (only && !only.some((w) => w === key || w === q.id)) continue;
    if (after && !facts.some((f) => f.key === after)) continue;
    if (facts.some((f) => (aboutOne ? idOf(f) === q.id : f.key === key))) continue;
    if (book.removed.some((r) => r === q.id || (!aboutOne && r.startsWith(`${key}:`)))) continue;
    const skips = book.asked.filter((a) => a.id === q.id && a.skipped);
    if (skips.length >= SKIPS_ALLOWED || skips.some((a) => now.getTime() - new Date(a.at).getTime() < REST_DAYS * DAY)) continue;
    return q;
  }
  return undefined;
}

/** What a feature calls: the facts it needs, what is missing, and the one question worth asking for them now. */
export function need<W extends Want>(book: Book, wants: readonly W[], doing: Doing, now: Date) {
  const r = read(book, wants, now);
  return { ...r, ask: r.missing.length ? nextQuestion(book, doing, now, { only: r.missing }) : undefined };
}

/** Call when a question is shown. */
export const asked = (book: Book, id: string, doing: Doing, now: Date): Book =>
  ({ ...book, asked: [...book.asked, { id, at: now.toISOString(), ...(doing.at === 'setup' && { setup: true as const }) }] });

export function skipped(book: Book, id: string): Book {
  const last = book.asked.findLastIndex((a) => a.id === id);
  return { ...book, asked: book.asked.map((a, i) => (i === last ? { ...a, skipped: true as const } : a)) };
}

/** The confirmed amount and due day. An older profile may only have the amount. */
export function confirmedRent(book: Book, rent: number | undefined, now: Date): Values['bill'] | undefined {
  return read(book, ['bill:rent'], now).have['bill:rent'] ?? (rent === undefined ? undefined : { amount: rent });
}
