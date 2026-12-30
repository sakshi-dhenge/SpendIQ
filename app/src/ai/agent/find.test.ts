import assert from 'node:assert/strict';
import { test } from 'node:test';
import './pretend.ts';
import type { Spend, Told } from '../../core/types.ts';
import type { ToolCtx, World } from './context.ts';
import type { FindArgs } from './tools/find.ts';

const { newTalk } = await import('./run.ts');
const { found } = await import('./tools/find.ts');
const { read } = await import('./tools/read.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedSpends, seedTold } = await import('../../core/seed.ts');
const { firstLook } = await import('../../core/messageImport.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');

const person = (spends: Spend[], told: Told[] = []) => ({ categories: seedCategories, spends, told, skips: [], wishes: [], goal: seedGoal, profile: { lang: 'en-IN' }, watches: [] }) as unknown as World;
const sample = person([...earlierSpends, ...seedSpends], seedTold);
const at = (day: string) => `2026-${day}T09:00:00`;
const paid = (date: string, merchant: string, amount: number, categoryId = 'other', account = 'Axis'): Spend =>
  ({ id: date + merchant, at: at(date), merchant, amount, account, categoryId, source: 'sms' });
const ctx = (l: World, heard = '') => ({ l, now: new Date(DEMO_NOW), lang: 'en-IN', heard, talk: newTalk(), id: 'c1' }) as ToolCtx;
const amount = (s: string) => Number(s.replace(/\D/g, ''));
const find = (l: World, args: Partial<FindArgs> = {}, heard = '') => {
  const result = found({ of: ['all'], when: 'this_month', ...args }, ctx(l, heard));
  for (const n of result.text.match(/₹[\d,]*\d/g) ?? []) assert.ok(result.facts?.some((f) => f.amount === amount(n)), `${n} in ${result.text}`);
  return result;
};

test('all splits partition the same payments, including regular charges exactly once', () => {
  const other = person([paid('12-05', 'Home EMI', 2000), paid('12-07', 'Music plan', 100), paid('12-08', 'Uber', 400, 'travel', 'SBI Card 12')]);
  for (const [l, sum, count, everyday, few] of [[sample, 21959, 56, 14260, 50], [other, 2500, 3, 500, 2]] as const) {
    for (const by of ['budget', 'weekday', 'account', 'day', 'place'] as const) {
      const { text, value, card } = find(l, { of: ['all', 'loans', 'investing', 'subscriptions'], by });
      assert.equal(value, sum, text);
      assert.ok(text.includes(`₹${everyday.toLocaleString('en-IN')} of everyday spending`), text);
      assert.ok(card?.is === 'look' && 'amount' in card.drawn && card.drawn.amount === (by === 'account' ? sum : everyday), text);
      const split = text.split('\n').find((x) => x.startsWith(`By ${by}`));
      if (!split) continue;
      const parts = [...split.matchAll(/(₹[\d,]+) in (\d+)/g)];
      const all = by === 'budget' || by === 'account';
      assert.equal(parts.reduce((n, x) => n + amount(x[1]), 0), all ? sum : everyday, split);
      assert.equal(parts.reduce((n, x) => n + Number(x[2]), 0), all ? count : few, split);
    }
  }
  assert.match(find(sample, {}, 'biggest payment').text, /^RESULT: .*₹3,000.*₹392.*₹30 /);
  assert.equal(find(sample, { when: '2026-12-09' }).value, 119);
  assert.equal(find(sample, { of: ['SBI Card'] }).value, 980);
  assert.equal(find(sample, { below: 200 }).value, 2540);
  assert.match(find(sample, { of: ['food'], below: 500 }).text, /₹4,030.*\n.*₹6,000 limit, ₹840 left/);
});

test('one account and threshold apply to both periods and separate bank debits', () => {
  const l = person([
    paid('11-01', 'Uber', 240, 'travel'), paid('11-02', 'Bike EMI', 1500), paid('11-04', 'LIC Premium', 900, 'other', 'HDFC'),
    paid('12-01', 'Ola', 100, 'travel'), paid('12-05', 'Bike EMI', 1500), paid('12-07', 'IRCTC', 700, 'travel', 'Axis 55'),
  ], [{ kind: 'bill paid', at: at('12-02'), amount: 500, account: 'Axis' }]);
  const args = { account: 'Axis bank account', above: 200 };
  assert.match(find(l, args).text, /₹1,500 in 1 payment[^]*₹500[^]*November.*₹1,740 in 2 payments/);
  assert.doesNotMatch(find(l, { ...args, above: 600 }).text, /card bills/);
  assert.equal(find(l, { without: ['loans'] }).value, 800);
  assert.equal(find(l).value, 2300);
  assert.equal(find(l, {}, 'What left my bank?').value, 2100);
  assert.match(find(l, { when: '2026-12-02' }).text, /₹0[^]*card bills.*₹500/);
});

test('one date range, weekday, time and size filter applies to every kind of payment', () => {
  const all = ['Bike EMI', 'HDFC Mutual Fund', 'LIC Premium', 'Spotify', 'Uber'];
  const l = person(all.flatMap((shop) => [
    paid('12-01', shop, 310), paid('12-04', shop, 320), paid('12-05', shop, 330), paid('12-06', shop, 400),
    { ...paid('12-05', shop, 350), id: shop + ' night', at: '2026-12-05T22:00:00' },
  ]), [{ kind: 'bill paid', at: at('12-04'), account: 'Axis', amount: 330 }]);
  const args = { when: '2026-12-02 to 2026-12-07', time: 'morning', days: 'weekends', above: 300, below: 400 } as const;
  const selected = find(l, args);
  assert.equal(selected.value, 5 * 330);
  assert.doesNotMatch(selected.text, /card bills/);
  for (const name of ['loans', 'investing', 'insurance', 'subscriptions', 'Uber']) {
    assert.equal(find(l, { ...args, of: [name] }).value, 330, name);
    assert.equal(find(l, { ...args, without: [name] }).value, 4 * 330, name);
  }
});

test('refunds follow credit dates, gross purchases keep fully refunded rows and unknown dates stay unknown', () => {
  const refund = (d: string, n: number) => `${Date.parse(at(d))}-${n}-mail`;
  const l = person([
    { ...paid('11-23', 'Flipkart', 0, 'shopping'), refunded: { amount: 900, ids: [refund('11-24', 200), refund('12-01', 700)] } },
    { ...paid('12-03', 'Amazon', 600, 'shopping'), refunded: { amount: 150, ids: ['undated'] } },
  ]);
  assert.equal(find(l, { of: ['refunds'] }).value, 700);
  assert.match(find(l, { of: ['refunds'], when: '2026-12-01' }).text, /₹700[^]*₹150.*unknown date/);
  assert.equal(find(l, { of: ['refunds'], when: 'ever' }).value, 1050);
  assert.equal(find(l, { when: 'ever' }).value, 600);
  assert.match(find(l, { of: ['Flipkart'], when: 'ever' }).text, /₹0[^]*Fully refunded: ₹900/);
  assert.equal(find(l, { of: ['refunds', 'Flipkart'], when: 'ever' }).value, 900);
  assert.match(find(l, { when: 'ever' }, 'biggest purchase before refunds').text, /^RESULT: .*₹900 to Flipkart/);
});

test('a bank confirmation dates one refund even if the shop reported it in another month', async () => {
  const messages = [
    { at: Date.parse(at('11-26')), from: 'VM-HDFCBK-S', text: 'Spent Rs.1249 On HDFC Bank Card 1234 At AMAZON PAY INDIA' },
    { at: Date.parse(at('11-29')), from: 'VM-AMAZON-S', text: 'Refund of Rs.249 for your Amazon order has been processed to your card.' },
    { at: Date.parse(at('12-02')), from: 'VM-ICICIT-S', text: 'AMAZON PAY INDIA refund of Rs 249.00 credited to your ICICI Bank Credit Card XX1234 on 02-DEC-26.' },
  ];
  for (const list of [messages, [...messages].reverse()]) {
    const { spends } = await firstLook(async () => list, +new Date(DEMO_NOW));
    const l = person(spends);
    assert.equal(find(l, { of: ['refunds'] }).value, 249);
    assert.equal(find(l, { of: ['refunds'], when: 'last_month' }).value, 0);
    assert.equal(find(l, { when: 'last_month' }).value, 1000);
  }
});

test('bank credits use the same filters, pair duplicate reports and separate likely own transfers', () => {
  const l = person([], [
    { kind: 'came', at: at('12-01'), amount: 30000, account: 'Axis', pay: 'said' },
    { kind: 'in', at: at('12-01'), amount: 30000, account: 'Axis' },
    { kind: 'in', at: at('12-05'), amount: 500, account: 'Axis' },
    { kind: 'own', at: at('12-06'), amount: 6000, account: 'Axis' },
    { kind: 'came', at: at('12-06'), amount: 6000, account: 'HDFC' },
  ]);
  const of = ['money_in'];
  assert.equal(find(l, { of }).value, 30500);
  assert.match(find(l, { of, days: 'weekends' }).text, /₹500 in 1 payment[^]*₹6,000.*own accounts/);
  assert.doesNotMatch(find(l, { of, time: 'night' }).text, /₹/);
  assert.equal(find(l, { of, below: 1000, account: 'Axis' }).value, 500);
  const second = person([], [...l.told!, { kind: 'in', at: at('12-07'), amount: 6000, account: 'HDFC' }]);
  assert.equal(find(second, { of, account: 'HDFC' }).value, 6000);
});

test('a named thing stays inside its group and a budget includes only booked charges', () => {
  const l = person([
    paid('12-01', 'IndiGo', 6000, 'travel'), paid('12-02', 'Air India', 4000, 'shopping'),
    paid('12-04', 'Indian Oil', 700, 'travel'), paid('12-05', 'Uber', 300, 'travel'),
    paid('12-06', 'Sahara Hospital', 900), paid('12-07', 'Apollo Pharmacy', 500), paid('12-08', 'Prakash Electricals', 7600),
  ]);
  for (const [budget, thing, expected] of [['travel', 'flights', 6000], ['travel', 'petrol', 700], ['health', 'hospital', 900]] as const)
    assert.equal(find(l, { of: [budget] }, `How much did I spend on ${thing}?`).value, expected);
  assert.equal(find(l, { of: ['shopping'] }).value, 4000);
});

test('a historical subscription total never borrows the current rate or an unidentified regular payment', async () => {
  const l = person(['10', '11', '12'].flatMap((m) => [paid(m + '-01', 'Spotify', 119), paid(m + '-05', 'Example Residency', 7500), paid(m + '-09', 'Kindle Unlimited', 169)]));
  assert.equal(find(l, { of: ['subscriptions'], when: 'last_month' }).value, 288);
  assert.equal(find(l, { of: ['subscriptions'], when: '2026-12-05' }).value, 0);
  const result = await read.run({ topic: 'regular' } as never, ctx(l));
  assert.match(result.text, /^RESULT: 2 subscriptions, ₹288[^]*Not counted as subscriptions.*₹7,500/);
  assert.doesNotMatch(result.text, /can be stopped/);
});
