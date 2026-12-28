import type { Kind } from '../../core/merchants.ts';
import { shopNames } from '../../core/names/shops.ts';
import type { Money } from '../../core/screen.ts';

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
export type Choice = { day: string; claim: Claim; about?: string; seen?: boolean; opened?: boolean };
export type Feedback = { useful: Claim['shape'][]; ignored: Claim['shape'][]; resting: Claim['shape'][] };
export type Stats = [count: number, total: number, average: number];
export type Table = [subject: string, kind: Subject, when: Claim['when'], now: Stats, last: Stats, earlier: Stats];
export type Notice = Feedback & { through: number; tables: Table[]; said: string[] };
export const MAX_ROWS = 48;
export const RULES = ['double', 'short', 'part_paid', 'fees', 'twice', 'price_up', 'orders', 'big_one', 'free', 'month', 'baskets', 'cabs', 'refund', 'ahead'] as const;
