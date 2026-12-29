import type { Verdict } from '../../core/aboutNotice.ts';
import type { Upcoming } from '../../core/repeats.ts';
import type { Ledger } from '../now.ts';
import type { Thing } from './things.ts';

/** `verdicts` are their answers to "Worth it?", and `removed` the facts they took out of what we know about them. */
export type RecapLedger = Ledger & { verdicts?: Verdict[]; removed?: string[] };

/** Something bought or passed on. `item` is what the ledger calls it, and `thing` is set when it is one we have a word and a picture for. */
export type Named = { item?: string; thing?: Thing };
export type Bought = Named & { id: string; shop: string; amount: number; on: Date };
/** `budget` is a budget's id. */
export type Refused = Named & { id: string; amount: number; on: Date; budget: string };

/** This month beside the last one, up to the same day, when one payment of last month turns the result around. */
export type StoryPage = {
  is: 'story';
  /** The last day counted in both months. */
  till: number;
  now: number;
  before: number;
  /** How much less than last month. Always above 0. */
  less: number;
  big: Bought;
  /** Last month without that payment, and how much more this month then is. */
  without: { before: number; more: number };
  /** Spent by the end of each day, from the 1st to `till`. */
  lines: { now: number[]; before: number[]; without: number[] };
};
/** Food by app. `late` is how many came at 8 pm or later, and is left out when some have no time. */
export type OrdersPage = { is: 'habit'; of: 'orders'; count: number; spent: number; late?: number; before?: { count: number; spent: number }; till: number };
/** Cabs beside the metro they also take. `swaps` rides by metro would keep `keeps`. */
export type CabsPage = { is: 'habit'; of: 'cabs'; count: number; spent: number; each: number; metro: { count: number; spent: number; each: number }; swaps: number; keeps: number };
export type HabitPage = OrdersPage | CabsPage;
/** `quiet` has the days with nothing bought and something passed on. With fewer than two it is empty, and only `skips` can be told. */
export type UnboughtPage = { is: 'unbought'; quiet: { on: Date; skips: Refused[] }[]; skips: Refused[]; count: number; amount: number; largest: Refused };
export type WorthPage = {
  is: 'worth';
  bought: Bought & { item: string };
  /** What the same thing cost in earlier months, oldest first. Empty with fewer than two. */
  earlier: { amount: number; on: Date }[];
  /** What they usually say about other things: "yes" `yes` times out of `of`. */
  said: { subject: string; yes: number; of: number }[];
};
/** A subscription that is about to renew. `opened` is when they last opened its app, which only Android can tell. */
export type DecidePage = { is: 'decide'; charge: Upcoming; thing?: Thing; opened?: Date };
/** `was` is when the goal would have come without what they skipped. `fewer` is a change that would keep money, in rupees a month. */
export type AheadPage = {
  is: 'ahead';
  end: { how: 'early'; goal: string; thing?: Thing; on: Date; was: Date; days: number; skips: number } | { how: 'on_track'; goal: string; thing?: Thing; on: Date } | { how: 'left'; left: number };
  fewer?: { of: 'orders'; count: number; keeps: number };
  /** Whether "Ways to save" has anything on it. */
  ways: boolean;
};
export type Fact = StoryPage | HabitPage | UnboughtPage | WorthPage | DecidePage | AheadPage;
/** `lead` is the fact it opens with. `budgets` is only known for the month that is still going on: how many, and the ids of the nearly used and the overspent. All are within their limits while `over` is empty. */
export type CoverPage = { is: 'cover'; lead: Fact; budgets?: { count: number; low: string[]; over: string[] } };
export type Page = CoverPage | Fact;

export type PageKind = Page['is'];
export type PageOf<K extends PageKind> = Extract<Page, { is: K }>;

export type Recap = {
  /** "month:2026-12". The look is kept under it. */
  id: string;
  kind: 'month';
  /** How many months ago. */
  back: number;
  /** Now, or the last minute of a month that is over. */
  at: Date;
  /** The month is still going on. */
  soFar: boolean;
  pages: Page[];
};
