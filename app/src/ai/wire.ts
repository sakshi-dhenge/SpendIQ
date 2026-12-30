import type { Lang } from '../core/langs.ts';
import type { Kind } from '../core/merchants.ts';

/**
 * What crosses between the phone and our server when someone talks about their money. The phone hides who, never what: a
 * person, a health place or a name nobody knows goes as a tag such as "person_1", and the real name stays on the phone.
 * The server checks the same shapes strictly, so a field that isn't here is refused.
 */

declare const checked: unique symbol;
/** Safe to send. Only `outbound.ts` makes one, and the client takes nothing else. */
export type Out<T> = T & { readonly [checked]: true };

export const MOST = { heard: 500, budgets: 12, places: 24, months: 13, knows: 8, money: 80 } as const;

/** The month at a glance, so the model can choose its first tools without asking. `ref` names a line. */
export type Brief = {
  /** 2026-12-26 */
  today: string;
  budgets: { ref: `b${number}`; id: string; name: string; limit: number; spent: number; left: number; last: number }[];
  /** The places with the most money this month and last, both up to the same day. */
  places: { ref: `p${number}`; who: string; kind: Kind; budget?: string; now: number; times: number; last: number; lastTimes: number }[];
  /** Whole months, the latest first. */
  months: { month: string; spent: number }[];
  goal?: { name?: string; target: number; saved: number; by?: string };
  /** What they have, owe and wait for at this moment, one line each, and why something isn't known. Every question takes it along, except one about a fraud and one that isn't his to answer. */
  money?: string[];
  /** What there is to look up, by name and without a figure. With it he reads no figures before he asks for them. */
  map?: string[];
  /** What they told us that changes advice, as short lines: "keeps the gym", "shares groceries with 3". */
  knows: string[];
};

/** A month's story as the phone's own sentences, to be said more warmly. People in them are tags. */
export type StoryAsk = { lang: Lang; lines: string[] };
