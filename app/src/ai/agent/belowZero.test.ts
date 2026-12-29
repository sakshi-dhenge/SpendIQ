import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextMonth } from '../../brain/nextMonth.ts';
import { rupees } from '../../core/format.ts';
import { seedCategories, seedGoal, seedSpends } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import type { Told } from '../../core/types.ts';
import { debtAsMoney } from './holds.ts';
import { moneyText, monthPlan, nextMonthText, withoutPay } from './facts.ts';
import type { ToolCtx } from './context.ts';

const now = new Date('2026-12-26T12:00:00');
const ctx = (heard: string, told: Told[]) => ({ l: { spends: [...earlierSpends, ...seedSpends], categories: seedCategories, goal: { ...seedGoal, wallet: [] }, told, profile: { monthlyPay: 8000 } }, now, lang: 'en-IN', heard }) as unknown as ToolCtx;
const balance = (amount: number, more = {}): Told => ({ kind: 'balance', account: 'HDFC', at: '2026-12-26T09:00:00', amount, ...more });

test('a bank below zero is told in words, and an answer that makes it money is caught', () => {
  const text = moneyText('bank', ctx('how much is in my bank?', [balance(-24_500)]));
  assert.doesNotMatch(text, /-₹/);
  assert.match(text, /below zero: ₹24,500 overdrawn/);
  for (const say of ['₹24,500 is in the bank.', 'Abhi bank mein ₹24,500 hain.', 'बैंक में अभी ₹24,500 हैं।']) assert.equal(debtAsMoney(say, text), 24_500, say);
  for (const say of ['Your account is overdrawn by ₹24,500.', 'Aapka khata ₹24,500 minus mein hai.', 'खाता शून्य से ₹24,500 नीचे है।', 'You have ₹10 left.']) assert.equal(debtAsMoney(say, text), undefined, say);
  assert.equal(debtAsMoney('₹24,500 is in the bank.', moneyText('bank', ctx('', [balance(24_500)]))), undefined);
});
test('while emails are being read, no amount is given for the bank or the cards', () => {
  for (const what of ['bank', 'card', 'free'] as const) {
    const text = moneyText(what, ctx('', [balance(24_500, { early: true })]));
    assert.match(text, /still being read/);
    assert.doesNotMatch(text, /₹/);
  }
});
test('a month without pay never counts the pay', () => {
  for (const x of ['agar maine agle mahine kuch bhi nahi kamaya toh kya mera kharcha nikal payega?', 'What if I earn nothing next month?', 'What if I lose my job?', 'if there is no salary in January', 'अगर मैंने अगले महीने कुछ नहीं कमाया तो?', 'पुढच्या महिन्यात पगार नाही आला तर?', "what if I don't earn next month"]) assert.ok(withoutPay(x), x);
  for (const x of ['Will my money last next month?', 'January ka plan banao', 'What can I carry into January?', 'How much do I earn?', 'meri salary kitni hai?', 'I want to earn more next month']) assert.ok(!withoutPay(x), x);
  const none = ctx('What if I earn nothing next month?', [balance(24_500)]);
  const n = nextMonth(none.l, now)!;
  assert.ok(nextMonthText(none).startsWith(`They ask about a January with no pay at all. ${rupees(n.usual + n.apart)} goes out`), nextMonthText(none));
  assert.doesNotMatch(nextMonthText(none), /₹8,000/);
  const plan = monthPlan(none)!;
  assert.deepEqual([plan.pay, plan.stays], [0, -plan.anyway - plan.budgets.reduce((sum, x) => sum + x.limit, 0)]);
  assert.match(nextMonthText(ctx('plan January', [balance(24_500)])), /₹8,000/);
});
