import type { World } from '../ai/agent/context.ts';
import type { Category, Goal, Spend, Told } from '../core/types.ts';

// Local dates, including a weekend month end and both lengths of February.
const dates = ['2026-12-31', '2027-01-01', '2027-01-31', '2027-02-28', '2028-01-31', '2028-02-29', '2028-03-03', '2028-04-18'];
const two = (n: number) => String(n).padStart(2, '0');
export const key = (d: Date) => [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate())].join('-');

export function invented(seed: number) {
  let state = seed + 1;
  const pick = (n: number) => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) >>> 8) % n;
  const date = dates[seed % dates.length];
  const now = new Date(date + 'T20:00:00');
  const day = (back: number, d: number) => key(new Date(now.getFullYear(), now.getMonth() - back, d));
  const at = (hour: number) => date + 'T' + two(hour) + ':00:00';
  const categories: Category[] = ['food', 'shopping', 'travel'].slice(0, pick(4)).map((id) => ({
    id, name: id, icon: 'food', goal: { kind: 'limit' }, limit: 100 + pick(5000),
  }));
  const goals = Array.from({ length: pick(4) }, (_, i): Goal => ({
    id: 'g' + i, name: 'Trip ' + i, startedOn: day(1, 1), planDays: i === 0 && seed % 3 === 0 ? 10 : 150 - i * 30,
    target: 2000 + pick(9000), wallet: [{ id: 'w' + i, by: 'had', at: at(1), amount: pick(4000) }],
  }));
  const told: Told[] = [
    { kind: 'balance', account: 'Axis', at: at(2), amount: seed % 7 ? 5000 + pick(20000) : -1 - pick(10000) },
    { kind: 'balance', account: 'SBI', at: at(1), amount: seed % 19 ? pick(3000) : 99_999_999 },
    { kind: 'out', account: 'Axis', at: at(3), amount: 200 },
    { kind: 'own', account: 'Axis', at: at(3), amount: 200 },
    { kind: 'in', account: 'SBI', at: at(3), amount: 200 },
  ];
  const spends: Spend[] = [];
  const add = (amount: number, categoryId: string, when: string, more: Partial<Spend> = {}) => {
    const id = 'p' + spends.length;
    spends.push({ id, at: when, categoryId, source: 'sms', account: 'Axis', merchant: 'Shop ' + id, amount, ...more });
  };
  const history = pick(4);
  for (let back = 1; back <= history; back++) {
    for (let d = 1; d <= 12; d++) add(1 + pick(500), ['food', 'travel', 'shopping'][d % 3], day(back, d) + 'T14:00:00');
  }
  add(1 + pick(300), 'travel', at(4));
  const returned = pick(301);
  add(300 - returned, 'food', at(5), { refunded: { amount: returned, ids: ['back'] } });
  told.push({ kind: 'in', account: 'Axis', at: at(6), amount: returned });
  add(0, 'shopping', at(7), { refunded: { amount: 499, ids: ['all'] } });
  told.push({ kind: 'in', account: 'Axis', at: at(8), amount: 499 });
  add(1 + pick(500), 'food', at(21), { source: 'plan' });
  if (goals.length) add(125, 'other', at(9), { goal: 'g0' });
  for (const account of ['HDFC 11', 'ICICI 22'].slice(0, pick(3))) {
    if (pick(3)) {
      const due = day(0, now.getDate() + pick(10) - 3);
      const amount = 600 + pick(2000);
      told.push({ kind: 'bill', account, at: day(0, now.getDate() - 8) + 'T09:00:00', due, amount, least: 100 });
      const paid = [0, 250, amount][pick(3)];
      if (paid) told.push({ kind: 'paid', account, at: at(11), amount: paid }, { kind: 'bill paid', account: 'Axis', at: at(11), amount: paid });
    }
    add(167, 'shopping', at(12), { account, shared: { paid: 501, people: 3 } });
  }
  const l: World & { told: Told[] } = {
    spends, categories, told, goal: goals[0] ?? { name: '', target: 0, planDays: 0, startedOn: day(1, 1) }, otherGoals: goals.slice(1),
    profile: { lang: 'en-IN', monthlyPay: pick(3) ? 1 + pick(7000) : 0, cushion: pick(2000) },
    payday: seed % 5 ? 31 : 'last', skips: [], watches: [], wishes: [],
  };
  return { l, now, history };
}

// Each variant disturbs just one input of an otherwise known month.
export function uncertain(seed: number) {
  const { l, now } = invented(seed);
  const date = key(now);
  const bank: Told = { kind: 'balance', account: 'Axis', at: date + 'T17:00:00', amount: 8200 + seed };
  const bill: Told = { kind: 'bill', account: 'ICICI 22', at: date + 'T14:00:00', amount: 550, due: date, least: 50 };
  const payment: Spend = { id: 'a', merchant: 'Market', categoryId: 'food', account: 'Axis', at: date + 'T17:01:00', amount: 100, source: 'sms' };
  const base = { ...l, told: [bank, bill], spends: [payment] };
  return {
    now, base,
    stale: { ...base, told: [{ ...bank, at: '2025-01-01T11:00:00' }, bill] },
    partial: { ...base, spends: [payment, { ...payment, id: 'b', account: 'SBI' }] },
    reading: { ...base, told: [bank, bill, { ...bank, account: 'SBI', early: true as const }] },
    conflict: { ...base, told: [bank, bill, { ...bank, at: date + 'T17:02:00', amount: bank.amount + 100 }] },
    impossible: { ...base, told: [bank, { ...bill, least: 900 }] },
    future: { ...base, spends: [payment, { ...payment, id: 'future', at: date + 'T23:00:00' }] },
  };
}

export function reportedTwice(i: number) {
  const now = new Date('2027-01-04T13:00:00');
  const ref = String(700000100000 + i);
  const text = 'Sent Rs.' + i + '.00\nFrom HDFC Bank A/C *1234\nTo SWIGGY\nOn 02/01/27\nRef ' + ref;
  const sms = { rowId: 's', at: +now - 2 * 86400000, from: 'VM-HDFCBK-S', text };
  const mail = { rowId: 'm', at: +now - 86400000, from: 'mail:HDFC', text: text.replace('02/01', '03/01') };
  const reversal = { ...sms, rowId: 'r', at: +now, text: 'Rs.' + i + ' debited from A/c XX1234 has been reversed. UPI Ref ' + ref };
  return { now, sms, mail, reversal };
}
