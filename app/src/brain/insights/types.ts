import type { Ledger } from '../now.ts';

export type Insight = {
  /** Stays the same from day to day, such as "twice:music". */
  id: string;
  /** The rule that found it. */
  kind: string;
  /** A budget's id, "goal", a repeat's key or an account: what "stop telling me about this" silences. */
  about?: string;
  /** Every number and name its words use. Days are YYYY-MM-DD. */
  facts: Record<string, string | number>;
  /** Rupees a month it could free. Only when the payments prove it. */
  saves?: number;
  /** The ids of the payments it rests on. */
  proof: string[];
  /** The day it is about. */
  on?: string;
  /** Where a tap leads. */
  go?: string;
};
export type Rule = { kind: string; look(l: Ledger, now: Date): Insight[] };
