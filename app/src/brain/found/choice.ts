import { dayKey } from '../../core/money.ts';
import type { Choice, Claim } from './types.ts';

/** Today's choice, or nothing on any other day. */
export const choiceNow = (l: { found?: Choice }, now: Date): Choice | undefined => (l.found?.day === dayKey(now) ? l.found : undefined);

export const claimKey = (c: Claim) => [c.shape, c.subject, c.other, c.when].join(':');
