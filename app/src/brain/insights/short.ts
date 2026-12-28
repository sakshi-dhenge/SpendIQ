import { leaving } from '../../core/accounts.ts';
import { dayKey } from '../../core/money.ts';
import { running } from '../../core/repeats.ts';
import { chargesOf, DAY, moneyOf } from './look.ts';
import type { Rule } from './types.ts';

/** Near enough to act on. Further away a salary may land first, and nothing here knows the day it comes. */
export const SOON = 5;
/** Money can have come in without a message since a balance older than this. */
export const FRESH = 14 * DAY;

/** The card bill and the renewals of the next days take more than this bank account has. */
export const short: Rule = {
  kind: 'short',
  look(l, now) {
    const { accounts } = moneyOf(l, now);
    const soon = running(l.spends, now, l.choices);
    return accounts.banks.flatMap((b) => {
      if (b.amount < 0 || +now - Date.parse(b.at) > FRESH) return [];
      const next = leaving(b.account, accounts, soon, l.told ?? [], now).filter((x) => x.inDays >= 0 && x.inDays <= SOON);
      let out = 0;
      // The first day it runs out, with everything else that leaves on that day.
      const day = next.find((x) => (out += x.amount) > b.amount)?.inDays;
      if (day === undefined) return [];
      const until = next.filter((x) => x.inDays <= day);
      const all = until.reduce((n, x) => n + x.amount, 0);
      const by = dayKey(until.at(-1)!.on);
      const proof = until.flatMap((x) => { const u = soon.find((y) => y.key === x.key); return (u && chargesOf(u, l.spends).at(-1)?.id) || []; });
      return [{ id: `short:${b.account}`, kind: 'short', about: b.account, facts: { need: all - b.amount, leaves: all, has: b.amount, bank: b.account, by }, proof, on: by, go: '/accounts?of=bank' }];
    });
  },
};
