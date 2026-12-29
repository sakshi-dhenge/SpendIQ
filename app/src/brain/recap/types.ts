import type { How } from '../../core/skips.ts';
import type { Fact } from './facts.ts';
import type { Thing } from './things.ts';

/** Something passed on. `item` is what the ledger calls it, and `thing` is set when it is one we have a word and a picture for. `budget` is a budget's id. */
export type Refused = { id: string; item?: string; thing?: Thing; amount: number; how?: Roughly; on: Date; budget: string };
/** Set when an amount is only about right, or at least that much. */
export type Roughly = Exclude<How, 'exact'>;

/** `count` payments came to `total`, with the regular ones kept apart. `before` is last month up to the same day, `till`, and all of it once the month is over. `percent` is never negative: `way` says which way. */
export type HeadlinePage = { is: 'headline'; total: number; count: number; till: number; before?: { total: number; percent: number; way: 'less' | 'more' | 'same' } };
/** The day of the week and the hours when most food and shopping money went. `count` payments came to `spent`, which is `percent` of `of`. `weekday` 0 is Sunday, and the hours go from 0 to 24. */
export type DangerPage = { is: 'danger'; weekday: number; from: number; to: number; spent: number; count: number; of: number; percent: number };
/** The shop that got the most money. With `food` it is a food app, and its visits are orders. */
export type LoyalPage = { is: 'loyal'; shop: string; food: boolean; visits: number; spent: number; each: number };
/** Payments of less than `under` rupees. `places` are the most frequent, at most three, and never a person. */
export type LeakPage = { is: 'leak'; under: number; count: number; spent: number; places: { name: string; count: number }[] };
/** What they said no to: `count` is the skips and the cancelled plans together, and `amount` is what those would have cost once. */
export type VetoPage = { is: 'veto'; amount: number; how?: Roughly; count: number; skips: Refused[]; cancelled: { name: string; amount: number }[] };
/** From `was` at the start of the month to `now`, both 0 to 1. `fromPlan` is assumed to be put aside and `fromSkips` is what they passed on. Together they are `saved`. */
export type GoalPage = { is: 'goal'; goal: string; thing?: Thing; saved: number; target: number; fromPlan: number; fromSkips: number; was: number; now: number };
export type Persona = 'slayer' | 'midnight' | 'after8' | 'minimalist' | 'sayer' | 'tracker';
/** `count` is of cancelled plans, late orders, budgets, skips or payments, by who it is. With `of`, that many orders in all. */
export type BadgePage = { is: 'badge'; who: Persona; count: number; of?: number };
export type FeaturePage = { is: 'feature'; fact: Fact };
export type Inside = (DangerPage | LoyalPage | LeakPage | VetoPage | GoalPage | FeaturePage) & { edit?: { title?: string; line?: string } };
export type Page = HeadlinePage | Inside | BadgePage;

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
  /** Additional candidates, before the editor picks the inside pages. */
  extras?: Fact[];
};
