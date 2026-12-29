import type { Entry } from '../../core/book.ts';
import { baskets } from './baskets.ts';
import { busy } from './busy.ts';
import { clock } from './clock.ts';
import { foodGap } from './foodGap.ts';
import { halfway } from './halfway.ts';
import { journeys } from './journeys.ts';
import { orders } from './orders.ts';
import { repeatPrice } from './repeatPrice.ts';
import { topThree } from './topThree.ts';
import { weekend } from './weekend.ts';
import { isShop } from './look.ts';

type Ranked = { weight: number };
export type Fact = Ranked & (
  | { id: 'gap'; days: number; from: number; to: number }
  | { id: 'busy'; day: number; count: number; places: number }
  | { id: 'clock'; morning: number; night: number }
  | { id: 'weekend'; weekdays: number; weekends: number }
  | { id: 'baskets'; quick: number; grocery: number }
  | { id: 'journeys'; count: number; spent: number }
  | { id: 'orders'; delivery: number; out: number }
  | { id: 'repeat'; amount: number; times: number; spent: number; /** Its name, which is drawn and never sent. */ place?: string }
  | { id: 'three'; amounts: number[]; percent: number }
  | { id: 'halfway'; day: number; running: number[] }
);

/** Only recorded spending at recognised places. A payment with no time can still establish its day. */
export function moreFacts(rows: Entry[], till: number): Fact[] {
  const shops = rows.filter(e => e.kind && isShop(e)).sort((a, b) => a.ts - b.ts);
  if (shops.length < 8) return [];
  return [baskets, busy, clock, foodGap, halfway, journeys, orders, repeatPrice, topThree, weekend]
    .map(make => make(shops, till)).filter(f => f !== undefined);
}
