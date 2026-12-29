import { mayStop, standing, upcoming } from '../../core/repeats.ts';
import type { Ledger } from '../now.ts';
import type { When } from './look.ts';
import { thingIn } from './things.ts';
import type { DecidePage } from './types.ts';

/** Soon enough to decide now. What leaves today can't be stopped any more. */
const SOON = 7;

export function decide(l: Ledger, { now }: When): DecidePage | undefined {
  const charge = upcoming(l.spends, now)
    .filter((u) => u.inDays >= 1 && u.inDays <= SOON && mayStop(u, l.profile.rent) && standing(u, l.choices) === 'open')
    .sort((a, b) => a.inDays - b.inDays || b.amount - a.amount)[0];
  if (!charge) return undefined;
  const [thing, opened] = [thingIn(charge.merchant), l.opened?.[charge.key]];
  return { is: 'decide', charge, ...(thing && { thing }), ...(opened && { opened }) };
}
