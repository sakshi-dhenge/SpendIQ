import type { Form } from './form.ts';
import type { Ledger } from '../../brain/now.ts';
import type { Watch } from '../../core/jobs.ts';
import { leading, type Look, type Screen } from '../../core/screen.ts';
import { romanIn } from '../../core/replyLang.ts';
import type { Lang } from '../../core/types.ts';
import { bookOf } from '../../core/book.ts';
import { dayKey } from '../../core/money.ts';
import { everyone, newNames, tagOf, type Names } from '../names.ts';
import type { Month } from '../outbound.ts';
import type { Stamp } from './evidence.ts';
import type { Fact } from './meaning.ts';
import { firstRupees } from './numbers.ts';
import type { Card, Ran, Result, Source, Turn } from './types.ts';
import { plainOf } from './words.ts';

/** Everything the tools read: the payments, and what is planned, paused and known. */
export type World = Ledger & { watches: Watch[] };

/** One conversation, for as long as the app is open. The turns themselves are kept by whoever shows them. */
export type Talk = {
  names: Names;
  turns: Turn[];
  /** What the tools gave in the last turns, by the turn, already masked. */
  saw: Map<string, Result[]>;
  /** Cards count on through a conversation, so "the first one" is still c1. */
  cards: Map<string, Card>;
  /** The first amount of a result, which is what {c1} means in a sum. */
  values: Map<string, number>;
  /** The payments behind numbered rows, by the result that numbered them. */
  rows: Map<string, string[]>;
  /** Pages a search or a shop gave. Nothing else is opened. */
  sources: Source[];
  /** What was asked in another language, in plain English, by the turn. Only the phone reads it. */
  plain?: Map<string, string>;
  /** The form of each question, by the turn, so that a question that goes on changes one thing of it. */
  forms?: Map<string, Form>;
  /** The other way that question could be read, with the figure of each, until his answer shows which one it was. */
  others?: Map<string, { form: Form; is?: number; was?: number }>;
  /** The ledger each turn was answered from, so that a figure is worked out again once anything in it changed. */
  stamps: Map<string, Stamp>;
  last?: Screen;
  /** The part of the month the last answer was about, such as the bills, which a new question isn't read by but "remind me" is. */
  of?: string;
  /** Only a button made on this phone can run an opening's first suggestion directly. */
  suggestion?: { turn: string; look: Look };
  /** The month at a glance stays the same through a conversation, so the model reads it once. */
  month?: { of: unknown[]; made: Month };
  /** They supposed a month without pay: for how many more questions that holds. */
  noPay?: number;
  /** A cost ahead they told of, such as a wedding, and for how many more questions it holds. */
  coming?: { price: number; by?: string; said: string; turns: number };
  count: number;
  /** What their last question in English letters was typed in, such as Tamil. A short one after it goes on in the same. */
  typedAs?: Lang;
  /** The language they asked to be answered in. */
  lang?: Lang;
};

/** The purchase a card on the screen is about, whoever worked it out, so that "ok, bought it" and "nahi lena" are about it. */
export function decidingOn(cards: Card[]): Screen | undefined {
  const want = cards.flatMap((c) => (c.is === 'answer' && c.a.plan ? [c.a.plan.want] : []))[0];
  return want && { looks: [{ as: 'route', route: { kind: 'plan', amount: want.amount, ...(want.categoryId && { categoryId: want.categoryId }), ...(want.item && { item: want.item }), on: dayKey(new Date(want.on)) } }] };
}

export function newTalk(turns: Turn[] = []): Talk {
  const talk: Talk = { names: newNames(), turns: turns.slice(-4), saw: new Map(), stamps: new Map(), cards: new Map(), values: new Map(), rows: new Map(), sources: [], count: 0 };
  for (const card of turns.flatMap((t) => t.cards)) {
    talk.count = Math.max(talk.count, Number(/^c(\d+)$/.exec(card.id)?.[1] ?? 0));
    keep(talk, card);
  }
  const last = turns.at(-1)?.cards.flatMap((c) => (c.is === 'look' ? [c.look] : [])) ?? [];
  const deciding = decidingOn(turns.at(-1)?.cards ?? []);
  if (last.length || deciding) talk.last = last.length ? { looks: last } : deciding;
  return talk;
}
/** What they changed or took back on a card since is what the next question is about. */
export function refresh(talk: Talk, turns: Turn[]) {
  talk.turns = talk.turns.map((t) => {
    const now = turns.find((x) => x.id === t.id);
    if (!now || now === t) return t;
    const changed = now.cards.filter((c) => !t.cards.includes(c));
    const saw = talk.saw.get(t.id);
    if (saw && now.say !== t.say) talk.saw.set(t.id, saw.map((r) => (changed.some((c) => c.id === r.id) ? { id: r.id, text: plainOf(now.say) } : r)));
    changed.forEach((c) => keep(talk, c));
    return now;
  });
}
export const nextId = (talk: Talk) => `c${++talk.count}`;

/** The one number a card stands for, when it has one that may be used in a sum. */
export function valueOf(card: Card): number | undefined {
  if (card.is === 'look') return card.drawn.as === 'odd' ? undefined : leading(card.drawn);
  if (card.is === 'answer') return firstRupees(card.a.headline);
  if (card.is === 'shops') { const o = card.result.recommendation; const cost = o && (o.total ?? o.goods); return cost ? cost / 100 : undefined; }
  return undefined;
}
export function keep(talk: Talk, card: Card) {
  talk.cards.set(card.id, card);
  const value = valueOf(card);
  if (value !== undefined) talk.values.set(card.id, value);
  if (card.is === 'web') talk.sources.push(...card.found);
}

/** What one call may use. `heard` is empty when nobody asked. */
export type ToolCtx = {
  id: string;
  l: World;
  now: Date;
  lang: Lang;
  heard: string;
  /** What they said just before, for "yes, do that". */
  earlier: string;
  talk: Talk;
  signal: AbortSignal;
  /** Every number that was said to them or by them: their words, the results, and the month. */
  known: ReadonlySet<number>;
  /** Of those, the ones they said themselves or a page gave. A rate has to be one of these. */
  given: ReadonlySet<number>;
  /** Their own UPI ID, when they gave one. */
  upi?: string;
  /** Said aloud, and not typed. */
  spoken?: boolean;
  /** Changes made in this turn, so the same one isn't made twice. */
  done: Set<string>;
  /** A bill that is on a card already, shared again: what it was for. */
  shares?: { what?: string; on?: string };
};

/** What a tool gives the loop. `text` isn't masked yet. */
export type Made = Ran & {
  /** The phone's own sentence for it. */
  say?: string;
  /** The payments behind its numbered rows. */
  rows?: string[];
  /** It only tells the model what was wrong with the call. */
  failed?: true;
  /** What its amounts mean, for the ones `standing` in `meaning.ts` doesn't know: a plan's limits, what a change keeps. */
  facts?: Fact[];
  /** What {c1} means, when the text doesn't begin with it. */
  value?: number;
};
export const failed = (text: string): Made => ({ text, failed: true });

export type Tool = {
  run(args: never, ctx: ToolCtx): Promise<Made>;
  /** What he is doing, in the person's language. */
  working(args: never, lang: Lang): string;
};

/** Budgets are called what the screen calls them. Hindi typed in English letters gets the English names, because he writes in those letters. */
export const namesIn = ({ lang, heard }: Pick<ToolCtx, 'lang' | 'heard'>): Lang => (lang !== 'en-IN' && !romanIn(heard) ? lang : 'en-IN');

/** What a payee is called in a text for the model. */
export function who(ctx: Pick<ToolCtx, 'l' | 'talk'>, id: string, name: string): string {
  const e = bookOf(ctx.l.spends).byId.get(id);
  const hidden = e && everyone(ctx.l.spends).hidden.get(e.key);
  return hidden ? tagOf(ctx.talk.names, hidden.who, hidden.key, hidden.name) : name;
}
export const payeeOf = (ctx: Pick<ToolCtx, 'l' | 'talk'>, id: string): string => who(ctx, id, bookOf(ctx.l.spends).byId.get(id)?.name ?? 'a payment');
