import { dayKey } from '../../core/money.ts';
import { paidOf } from '../../core/share.ts';
import { DAY, ids } from './look.ts';
import type { Rule } from './types.ts';

const DAYS = 30;
/** How banks name what they take for themselves. A school's fee or a shop called "Interest" is not in it. */
const FEE = /\b(?:bank (?:fees?|charges?)|late (?:payment )?(?:fees?|charges?)|over ?limit (?:fees?|charges?)|(?:finance|interest) charge[sd]?|interest charged|(?:sms|atm|amb|debit card|credit card|cheque|chq|ecs|nach|min(?:imum)? bal(?:ance)?|non[- ]?maintenance)\b.*\b(?:fees?|charges?|chgs?|chrgs?))\b/i;

/** What the bank or the card took in fees and interest. */
export const fees: Rule = {
  kind: 'fees',
  look(l, now) {
    const rows = l.spends.filter((s) => { const age = +now - Date.parse(s.at); return s.source !== 'plan' && s.amount > 0 && age >= 0 && age <= DAYS * DAY && FEE.test(s.merchant); });
    if (!rows.length) return [];
    const top = rows.reduce((a, b) => (paidOf(b) > paidOf(a) ? b : a));
    const on = dayKey(new Date(top.at));
    return [{ id: 'fees', kind: 'fees', ...(top.account && { about: top.account }), facts: { all: rows.reduce((n, s) => n + paidOf(s), 0), count: rows.length, name: top.merchant, most: paidOf(top), on }, proof: ids(rows), on, go: `/payment?id=${encodeURIComponent(top.id)}` }];
  },
};
