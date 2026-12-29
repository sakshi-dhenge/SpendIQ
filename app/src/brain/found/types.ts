import type { Kind } from '../../core/merchants.ts';
import { shopNames } from '../../core/names/shops.ts';
import type { Money } from '../../core/screen.ts';
import type { Lang } from '../../core/types.ts';

/** Only dictionary brands and these kinds may cross the wire. A shop's spelling in the ledger never does. */
export const KINDS = ['food_app', 'eating_out', 'quick', 'grocery', 'cab', 'travel', 'fuel', 'online', 'store', 'fun'] as const satisfies Kind[];
export type Subject = typeof KINDS[number];
/** What people choose to spend on. When they buy milk or fill the tank is no news to them. */
export const CHOSEN: Subject[] = ['food_app', 'eating_out', 'cab', 'online', 'store', 'fun'];
export const brands = new Map(shopNames.filter(([k, name]) => KINDS.some(x => x === k) && !/[@\d]/.test(name))
  .map(([k, name]) => [name, k as Subject]));
export const SHAPES = ['shift', 'creep', 'cluster', 'more_for_less', 'win'] as const;
export const WHEN = ['morning', 'afternoon', 'evening', 'night', 'weekdays', 'weekends'] as const satisfies (Money['time'] | Money['days'])[];
export type When = typeof WHEN[number];
export type Claim = { shape: typeof SHAPES[number]; subject: string; other: string; when: When | 'all' };
export type Stats = [count: number, total: number, average: number];

/** One thing the phone has proved, in its own two sentences. `id` is the insight's or the way's own, and a pattern has `claim` too. */
export type DayFact = { id: string; kind: string; title: string; note: string; claim?: Claim; about?: string };
/** A line that can be chosen and never reworded: a question she can answer, or one fact for a banner. */
export type Line = { id: string; line: string };
/** A headline and a sentence, for a row on Home and the notification about it. */
export type Said = { title: string; note: string };

/** What today is made of: which fact leads, and her words for it. All of it is checked again each time it is read. */
export type Choice = {
  day: string; lang: Lang;
  /** Empty when nothing was worth the place. */
  id: string; kind?: string; claim?: Claim; about?: string; words?: Said;
  /** Worth a notification too. */
  tell?: boolean;
  /** Her first line on her own page, and the fact it says. */
  hello?: { id: string; line: string; claim?: Claim };
  /** The questions to start with, by their ids. */
  asks?: string[];
  /** For each budget, the fact its banner shows today. */
  banner?: Record<string, string>;
  seen?: boolean; opened?: boolean;
};

/** The one call of the day. Every line is a finished sentence of the phone, and the ids mean nothing outside of it. */
export type DayAsk = { lang: Lang; facts: (Line & { kind: string })[]; hello: Line[]; asks: Line[]; banners: Line[][]; liked: string[] };
export const MOST_OFFERED = { facts: 10, hello: 2, asks: 10, banners: 4, lines: 5, liked: 8 } as const;

/** The rest is what an older version of the app sends: tables, and patterns for the model to propose. The server still answers it. */
export const MAX_ROWS = 48;
export const RULES = ['double', 'short', 'part_paid', 'fees', 'twice', 'price_up', 'orders', 'big_one', 'free', 'month', 'baskets', 'cabs', 'refund', 'ahead'] as const;
