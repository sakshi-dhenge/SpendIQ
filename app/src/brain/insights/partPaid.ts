import { minimumAdds } from '../../core/accounts.ts';
import { maybeSame } from '../../core/banks.ts';
import { dayKey } from '../../core/money.ts';
import { moneyOf } from './look.ts';
import type { Rule } from './types.ts';

const WORTH_SAYING = 10;

/** Part of a card bill was paid, often just the minimum, and interest runs on the rest. */
export const partPaid: Rule = {
  kind: 'part_paid',
  look(l, now) {
    return moneyOf(l, now).accounts.cards.flatMap(({ account, bill }) => {
      const whole = bill && l.told?.find((r) => r.kind === 'bill' && r.due === bill.due && maybeSame(r.account, account))?.amount;
      if (!bill || !whole || bill.left >= whole) return [];
      const interest = minimumAdds({ left: whole, least: whole - bill.left }) ?? 0;
      if (interest < WORTH_SAYING) return [];
      return [{ id: `part_paid:${account}`, kind: 'part_paid', about: account, facts: { left: bill.left, card: account, due: bill.due, late: bill.due < dayKey(now) ? 1 : 0, interest }, proof: [], on: bill.due, go: '/accounts?of=card' }];
    });
  },
};
