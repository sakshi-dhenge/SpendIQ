import type { Tell } from '../core/about.ts';
import type { Kind } from '../core/merchants.ts';
import type { Money, Screen } from '../core/screen.ts';
import type { Lang } from '../core/types.ts';

/**
 * What crosses between the phone and our server when someone talks about their money. The phone hides who, never what: a
 * person, a health place or a name nobody knows goes as a tag such as "person_1", and the real name stays on the phone.
 * The server checks the same shapes strictly, so a field that isn't here is refused.
 */

declare const checked: unique symbol;
/** Safe to send. Only `outbound.ts` makes one, and the client takes nothing else. */
export type Out<T> = T & { readonly [checked]: true };

export const MOST = { heard: 500, budgets: 12, places: 24, months: 13, knows: 8, rows: 150, say: 240, title: 40 } as const;

/** The month at a glance, so the model can plan and explain in one go. `ref` is how its sentence points at an amount or a name. */
export type Brief = {
  /** 2026-12-26 */
  today: string;
  budgets: { ref: `b${number}`; id: string; name: string; limit: number; spent: number; left: number; last: number }[];
  /** The places with the most money this month and last, both up to the same day. */
  places: { ref: `p${number}`; who: string; kind: Kind; budget?: string; now: number; times: number; last: number; lastTimes: number }[];
  /** Whole months, the latest first. */
  months: { month: string; spent: number }[];
  goal?: { name?: string; target: number; saved: number; by?: string };
  /** What they told us that changes advice, as short lines: "keeps the gym", "shares groceries with 3". */
  knows: string[];
};

export type Question = {
  heard: string;
  lang: Lang;
  brief: Brief;
  /** At most the last two turns. The words are masked and the slots have not been filled. */
  before?: { heard: string; say?: string }[];
  /** What is on the screen now. */
  last?: Screen;
};
/**
 * `say` adds a sentence beside a picture, or answers in up to two sentences alone. It can point with
 * {b1.left}, {b1.spent}, {p2}, {p2.now}, {p2.last}, {p2.times}, {goal}, {goal.left},
 * and at the answer with {total}, {count}, {before}, {diff}, {top}, {top.amount}, or {answer} for a sum. The phone fills them in, or uses its own sentence.
 */
export type Reply = {
  screen?: Screen;
  say?: string;
  /** No look can show it, so the model asks to see these payments. The phone sends them as a `Closer`. */
  closer?: Money;
  /** Things about them worth remembering. The phone checks each against the words. */
  told?: Tell[];
  by: 'sarvam' | 'phone';
};

export type Row = { n: number; new?: true; day: string; time?: string; who: string; kind: Kind; budget?: string; amount: number };
export type Closer = { heard: string; lang: Lang; rows: Row[] };
/** The payments that answer it, by `n`. The phone adds them up. In `say`, only {total}, {count}, {top} and {top.amount} mean something. */
export type Picked = { rows: number[]; title: string; say?: string };
