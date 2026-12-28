import { leaving } from '../../core/accounts.ts';
import { dayKey } from '../../core/money.ts';
import { running } from '../../core/repeats.ts';
import { chargesOf, DAY, moneyOf } from './look.ts';
import type { Ledger } from '../now.ts';
import type { Rule } from './types.ts';

/** Near enough to act on. */
export const SOON = 5;
/** Money can have come in without a message since a balance older than this. */
export const FRESH = 14 * DAY;

/** Their pay is still to come and lands before that day. With two banks nobody can say which one it goes to. */
function payFirst(l: Ledger, b: { account: string; at: string }, by: Date, now: Date) {
  if (!l.payday || !l.profile.monthlyPay) return 0;
  const today = +new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = [0, 1].map((m) => {
    const end = new Date(now.getFullYear(), now.getMonth() + m + 1, 0).getDate();
    return new Date(now.getFullYear(), now.getMonth() + m, l.payday === 'last' ? end : Math.min(l.payday!, end));
  });
  const next = days.find((d) => +d >= today && +d < +by);
  const came = next && (Date.parse(b.at) >= +next || l.told?.some((r) => r.kind === 'in' && r.account === b.account && r.at >= dayKey(next)));
  return next && !came ? l.profile.monthlyPay : 0;
}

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
      if (accounts.banks.length === 1 && b.amount + payFirst(l, b, until.at(-1)!.on, now) >= all) return [];
      const proof = until.flatMap((x) => { const u = soon.find((y) => y.key === x.key); return (u && chargesOf(u, l.spends).at(-1)?.id) || []; });
      return [{ id: `short:${b.account}`, kind: 'short', about: b.account, facts: { need: all - b.amount, leaves: all, has: b.amount, bank: b.account, by }, proof, on: by, go: '/accounts?of=bank' }];
    });
  },
};
