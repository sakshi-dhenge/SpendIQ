import { toldBy } from '../core/toldBy.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { newTalk, type ToolCtx, type World } from '../ai/agent/context.ts';
import '../ai/agent/pretend.ts';
import { towardsText } from '../ai/agent/coming.ts';
import { billsText, budgetsText, giftText, goalText, loansText, moneyText, monthPlan, nextMonthText, repeatsText, waysText, whichCard } from '../ai/agent/facts.ts';
import { accountsNow, remember } from '../core/accounts.ts';
import { answer } from '../core/ask.ts';
import { monthOf } from '../core/month.ts';
import { draw } from '../core/screen.ts';
import { spentWhere } from '../core/where.ts';
import { nowCards } from './now.ts';
import { planNudges } from '../nudges/plan.ts';
import { firstLook } from '../core/messageImport.ts';
import { goalsNow } from '../core/goal.ts';
import { nthPayday, usualPay } from '../core/pay.ts';
import { categoryState, monthState } from '../core/money.ts';
import { moneyNow, partsOf } from '../core/moneyNow.ts';
import { monthsOf } from '../core/months.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSpends, seedTold } from '../core/seed.ts';
import { earlierSpends } from '../core/seedEarlier.ts';
import { outcomeOf, reachedOn, whatIfOf } from '../core/whatIf.ts';
import { invented, key, reportedTwice, uncertain } from './invented.ts';
import { nextMonth, tillPayday } from './nextMonth.ts';
import { waysOf, waysTotal } from './ways.ts';

const { factAnswer, ifLimitAnswer } = await import('../ai/agent/plainFacts.ts');
const { cardRead } = await import('../ai/agent/cardFacts.ts');
const { goalRead } = await import('../ai/agent/goalFacts.ts');
const { workOutTool } = await import('../ai/agent/tools/workOut.ts');
const { whatIfMade } = await import('../ai/agent/tools/whatIf.ts');

const total = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const rs = (n: number) => '₹' + n.toLocaleString('en-IN');
const context = (l: World, now: Date, heard = ''): ToolCtx => ({
  l, now, heard, id: 'c1', lang: 'en-IN', earlier: '', talk: newTalk(), given: new Set(), known: new Set(), done: new Set(), signal: new AbortController().signal,
});
const seeds = Array.from({ length: 384 }, (_, i) => i);

test('the sample month still tells one story', () => {
  const now = new Date(DEMO_NOW);
  const spends = [...earlierSpends, ...seedSpends];
  const f = moneyNow({ spends, told: seedTold, categories: seedCategories, goal: seedGoal, profile: seedProfile }, now).free!;
  const food = categoryState(seedCategories[0], spends, now);
  assert.deepEqual([f.bank, f.free, f.goal, partsOf(f).rest, food.spent, food.left, monthState(seedCategories, spends, now).left], [32730, 13731, 6050, 12949, 5160, 840, 4190]);
});

// The generator has no recurring charges. Its historical months are complete and its only reservation is for today.
test('raw debits, credits, statements and reservations reconcile down to the last wallet', () => {
  for (const seed of seeds) {
    const { l, now } = invented(seed);
    const { spends, told, categories } = l;
    const where = 'seed ' + seed;
    const paid = spends.filter((s) => s.source !== 'plan' && s.at.startsWith(key(now)));
    const bank = total(told.filter((r) => ['balance', 'in', 'out', 'bill paid'].includes(r.kind)).map((r) => ['out', 'bill paid'].includes(r.kind) ? -r.amount : r.amount))
      - total(paid.filter((s) => s.account === 'Axis').map((s) => s.amount + (s.refunded?.amount ?? 0)));
    const bills = told.filter((r) => r.kind === 'bill').map((b) => ({
      due: b.due!, left: b.amount - total(told.filter((r) => r.account === b.account && r.kind === 'paid').map((r) => r.amount)),
    })).filter((b) => b.left > 0).sort((a, b) => a.due.localeCompare(b.due));
    const card = total(bills.map((b) => b.left)) + total(paid.map((s) => s.shared?.paid ?? 0));
    const { accounts: a, free } = moneyNow(l, now);
    assert.deepEqual([a.inBank, a.onCards, a.next?.left, a.next?.due], [bank, card, bills[0]?.left, bills[0]?.due], where);
    const room = categories.map((c) => {
      const used = total(spends.filter((s) => s.at.startsWith(key(now)) && s.categoryId === c.id).map((s) => s.amount));
      assert.equal(categoryState(c, spends, now).left, c.limit - used, where);
      return c.limit - used;
    });
    const budgets = Math.max(0, total(room)) + total(spends.filter((s) => s.source === 'plan').map((s) => s.amount));
    let spare = bank - card - budgets;
    spare -= Math.min(l.profile.cushion!, Math.max(0, spare));
    const wallets = [l.goal, ...l.otherGoals!].filter((g) => g.target).sort((a, b) => a.planDays - b.planDays).map((g) => {
      const used = total(paid.filter((s) => s.goal === g.id).map((s) => s.amount));
      const has = Math.max(0, Math.min(spare, g.wallet![0].amount - used, g.target - used));
      spare -= has;
      return [g.id, has, g.target - used - has];
    });
    assert.deepEqual(goalsNow(l, now).map(({ id, g }) => [id, g.wallet, g.left]), wallets, where);
    assert.deepEqual([free?.bank, free?.card, free?.budgets, free?.free], [bank, card, budgets, spare], where);
    const payday = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    if (l.payday === 'last') while ([0, 6].includes(payday.getDay())) payday.setDate(payday.getDate() - 1);
    if (payday <= now) {
      payday.setMonth(now.getMonth() + 2, 0);
      if (l.payday === 'last') while ([0, 6].includes(payday.getDay())) payday.setDate(payday.getDate() - 1);
    }
    const t = tillPayday(l, now)!;
    assert.deepEqual([t.there, key(t.on), total(t.bills.map((b) => b.left))], [spare, key(payday), total(bills.filter((b) => b.due < key(payday)).map((b) => b.left))], where);
    assert.ok(moneyText('free', context(l, now)).startsWith(rs(Math.abs(spare)) + (spare < 0 ? ' short' : ' is free')), where);
  }
});

test('whole months, projected pay, changes of habit and the plan all start from payments', () => {
  for (const seed of seeds) {
    const { l, now, history } = invented(seed);
    const where = 'seed ' + seed;
    const ym = (back: number) => key(new Date(now.getFullYear(), now.getMonth() - back, 1)).slice(0, 7);
    const paid = l.spends.filter((s) => !s.goal && s.source !== 'plan' && s.amount > 0);
    const month = (back: number) => total(paid.filter((s) => s.at.startsWith(ym(back))).map((s) => s.amount));
    const months = monthsOf(l.spends, now);
    assert.deepEqual([months[0].spent, months[1]?.spent ?? 0], [month(0), month(1)], where);
    const before = paid.filter((s) => !s.at.startsWith(ym(0)));
    const n = nextMonth(l, now);
    const ctx = context(l, now);
    if (!history) { assert.equal(n, undefined); assert.equal(monthPlan(ctx), undefined); continue; }
    const usual = Math.round(total(before.map((s) => s.amount)) / history);
    const pay = l.profile.monthlyPay || undefined;
    const over = pay && pay - usual;
    assert.deepEqual([n?.usual, n?.apart, n?.of, n?.pay, n?.over, key(n!.at).slice(0, 7)], [usual, 0, history, pay, over, ym(-1)], where);
    assert.equal(total(n!.parts.map((p) => p.usual)), usual, where);
    const plan = monthPlan(ctx)!;
    assert.equal(plan.month, ym(-1));
    if (history === 1) {
      const raw = l.categories.map((c) => total(before.filter((s) => s.categoryId === c.id).map((s) => s.amount)));
      const limits = raw.map((amount) => amount - amount % 100).filter(Boolean);
      const anyway = usual - total(raw.filter((amount) => amount >= 100));
      assert.deepEqual([plan.anyway, plan.budgets.map((b) => b.limit).sort(), plan.stays], [anyway, limits.sort(), pay && pay - anyway - total(limits)], where);
    }
    assert.equal(plan.stays, pay && pay - plan.anyway - total(plan.budgets.map((b) => b.limit)), where);
    const none = context(l, now, 'What if I earn nothing next month?');
    assert.equal(monthPlan(none)?.pay, 0);
    assert.ok(nextMonthText(none).includes('no pay at all. ') && nextMonthText(none).includes(rs(usual) + ' goes out'), where);
    for (const c of l.categories) {
      const amounts = before.filter((s) => s.categoryId === c.id).map((s) => s.amount).sort((a, b) => a - b);
      const base = Math.round(total(amounts) / history);
      const mid = amounts.length / 2;
      const two = amounts[mid - 1] + amounts[mid];
      for (const [change, keeps] of [[{ keep: 'none' }, base], [{ keep: 'half' }, Math.round(base / 2)], [{ fewer: 2 }, Math.min(base, two)]] as const) {
        const w = whatIfOf({ budget: c.id }, change, l, now, over)!;
        const o = outcomeOf(w, w.keeps);
        assert.deepEqual([w.usual, w.keeps, o.year, o.short?.now], [base, keeps, keeps * 12, over && over < 0 ? Math.max(0, -over - keeps) : undefined], where);
      }
    }
  }
});

test('the two changes use the middle price rounded before multiplying, including in a young month', () => {
  for (const seed of seeds.slice(0, 80)) {
    const { l, now } = invented(seed);
    const at = now.getDate() > 10 ? now : new Date(now.getFullYear(), now.getMonth(), 0);
    const expected: number[] = [];
    l.spends = [];
    for (const merchant of ['Swiggy', 'Myntra']) {
      const count = merchant === 'Swiggy' ? 9 : 6;
      const price = (merchant === 'Swiggy' ? 150 : 400) + seed;
      for (let d = 1; d <= count; d++) l.spends.push({ id: merchant + d, merchant, amount: price + d, at: key(new Date(at.getFullYear(), at.getMonth(), d)) + 'T12:00:00', source: 'sms', categoryId: merchant === 'Swiggy' ? 'food' : 'shopping' });
      const fewer = count * 30 >= 8 * at.getDate() ? 4 : 2;
      expected.push(fewer * 10 * Math.round((price + (count + 1) / 2) / 10));
    }
    const ways = waysOf(l, now);
    assert.deepEqual(ways.map((w) => w.saves).sort(), expected.sort(), 'seed ' + seed);
    assert.equal(waysTotal(ways), total(expected));
    assert.ok(waysText(context(l, now)).includes(rs(total(expected)) + ': what they could keep'));
  }
});

test('the last working day agrees with the day the wallet and bills count on', () => {
  const now = new Date('2027-02-01T09:00:00');
  assert.equal(key(nthPayday(1, { payday: 'last' }, now)), '2027-02-26');
  assert.equal(key(nthPayday(2, { payday: 'last' }, now)), '2027-03-31');
});

test('a second pay counts only once it arrives, even when it is on the same day', () => {
  const pay = (at: string, amount: number) => ({ at, amount, account: 'Axis', kind: 'came' as const, pay: 'said' as const });
  const told = [pay('2027-01-02T09:00', 7000), pay('2027-01-02T12:00', 8000)];
  assert.equal(usualPay(told, 0, new Date('2027-01-02T10:00')), 7000);
  assert.equal(usualPay(told, 0, new Date('2027-01-02T13:00')), 15000);
  assert.equal(usualPay([...told, pay('2027-02-05T08:00', 35000), pay('2027-03-01T09:00', 12000)], 0, new Date('2027-03-04T11:00')), 15000);
});

test('a conflicting bank total never funds a wallet or a payday', () => {
  for (const seed of seeds.slice(0, 64)) {
    const { now, base, stale, partial, reading, conflict, impossible } = uncertain(seed);
    for (const [why, l] of Object.entries({ stale, partial, reading, conflict, imported: { ...conflict, told: remember([], conflict.told) }, impossible })) {
      const { accounts: a, free } = moneyNow(l, now);
      assert.equal(a.inBank, why === 'impossible' ? 8100 + seed : undefined, why);
      assert.equal(a.next?.left, ['reading', 'impossible'].includes(why) ? undefined : 550, why);
      if (why === 'partial') continue;
      assert.equal(free, undefined, why);
      assert.equal(tillPayday(l, now), undefined, why);
      assert.doesNotMatch(moneyText('free', context(l, now)), /is free to save|lasts till payday|NaN|Infinity/, why);
    }
    const corrected = { ...conflict.told[2], amount: 8100 + seed };
    assert.equal(accountsNow(remember(base.told, [corrected]), base.spends, now).inBank, 8100 + seed);
    assert.equal(accountsNow([...base.told, corrected], base.spends, now).inBank, 8100 + seed);
  }
});

test('a bank that never sends its balance hides nothing that is known, and never makes anybody short', () => {
  for (const seed of seeds.slice(0, 64)) {
    const { now, base, partial, conflict, stale } = uncertain(seed);
    const part = moneyNow(partial, now), whole = moneyNow(base, now);
    assert.equal(part.accounts.known?.amount, whole.accounts.inBank);
    assert.equal(part.accounts.known?.more, true);
    if (part.free) assert.ok(part.free.free >= 0);
    assert.match(moneyText('free', context(partial, now)), /Not counted, because the current balance is unknown/);
    assert.match(moneyText('bank', context(partial, now)), /What all their banks hold together is not known/);
    const poor = { ...partial, told: partial.told.map((r) => (r.kind === 'balance' ? { ...r, amount: 200 } : r)) };
    assert.equal(moneyNow(poor, now).free, undefined);
    assert.doesNotMatch(moneyText('free', context(poor, now)), /short|missing/);
    assert.equal(accountsNow(conflict.told, conflict.spends, now).known, undefined);
    assert.ok(accountsNow(stale.told, stale.spends, now).known?.at);
  }
});

test('a future payment or credit cannot move today’s bank, spending or budgets', () => {
  for (const seed of seeds.slice(0, 64)) {
    const { now, future } = uncertain(seed);
    future.told.push({ kind: 'in', account: 'Axis', at: future.spends[1].at, amount: 200 });
    assert.equal(accountsNow(future.told, future.spends, now).inBank, 8100 + seed);
    assert.equal(monthsOf(future.spends, now)[0].spent, 100);
    assert.equal(categoryState(seedCategories[0], future.spends, now).left, 5900);
  }
});

test('card purchases at midnight belong to the new month, and a bad number is unknown', () => {
  const { now, base } = uncertain(1);
  const spend = { ...base.spends[0], account: 'Axis 12', at: '2027-01-01T00:00:00' };
  assert.equal(accountsNow([], [spend], now).onCards, 100);
  for (const amount of [NaN, Infinity, -Infinity]) {
    const l = { ...base, told: [{ ...base.told[0], amount }] };
    assert.equal(moneyNow(l, now).free, undefined);
    assert.doesNotMatch(moneyText('bank', context(l, now)), /NaN|Infinity/);
  }
  assert.equal(Object.is(toldBy({ from: 'VM-HDFCBK-S', at: +now, text: 'Avl Bal INR -0.25' })[0].amount, -0), false);
});

test('the same bank reference on a later email still means one payment, until a reversal cancels it', async () => {
  for (let i = 1; i <= 24; i++) {
    const { sms, mail, reversal, now } = reportedTwice(i);
    const single = await firstLook(async () => [mail], +now);
    assert.equal(single.spends[0]?.amount, i);
    for (const rows of [[sms, mail], [mail, sms], [sms, mail, reversal]]) {
      const { spends } = await firstLook(async () => rows, +now);
      assert.equal(total(spends.map((s) => s.amount)), rows.length === 2 ? i : 0);
    }
  }
});

test('bank signs survive with or without the currency, and impossible dates never become March bills', () => {
  const { now, base } = uncertain(1);
  for (const text of ['Avl Bal -250', 'Avl Bal INR -250 DR', 'Avl Bal: INR 250 DR']) {
    assert.equal(toldBy({ from: 'VM-HDFCBK-S', at: +now, text })[0]?.amount, -250, text);
  }
  const bad = { ...base.told[1], due: '2027-02-29' };
  assert.equal(moneyNow({ ...base, told: [base.told[0], bad] }, now).free, undefined);
});

test('cash leaves the bank once, and the later purchase takes room in the budget', () => {
  for (const seed of seeds.slice(0, 32)) {
    const { now, base } = uncertain(seed);
    const cash = { ...base.spends[0], merchant: 'ATM cash', amount: 500, categoryId: 'other' };
    const paid = { ...base.spends[0], at: key(now) + 'T18:00:00', id: 'cash', account: undefined, source: 'voice' as const };
    const rows = [paid, cash];
    assert.equal(accountsNow(base.told, rows, now).inBank, 7700 + seed);
    assert.equal(categoryState(seedCategories[0], rows, now).left, 5900);
  }
});

test('reserved money reduces room without being called spent, even in a trial budget', () => {
  const { base, now } = uncertain(1);
  const l = { ...base, categories: [seedCategories[0]], spends: [...base.spends, { ...base.spends[0], id: 'later', source: 'plan' as const, amount: 800 }] };
  const words = budgetsText(context(l, now));
  assert.match(words, /₹100 spent.*₹800.*planned.*₹5,100 left/);
  assert.match(ifLimitAnswer('food', 700, l, now, 'en-IN').text, /₹100 is spent/);
  assert.match(budgetsText(context({ ...l, categories: [] }, now)), /no budgets/i);
  const poor = { ...l, told: [{ ...base.told[0], amount: -400 }] };
  assert.doesNotMatch(budgetsText(context(poor, now, 'How much can I spend?')), /can still spend.*after the bills/);
});

test('a zero margin is neither short nor spare, and no history is not the same as no pay', () => {
  const { base, now } = uncertain(1);
  const spends = Array.from({ length: 10 }, (_, i) => ({ ...base.spends[0], id: String(i), at: '2026-12-' + String(i + 1).padStart(2, '0') + 'T09:00' }));
  const l = { ...base, goal: { ...base.goal, target: 0 }, otherGoals: [], categories: [], spends, told: [{ ...base.told[0], amount: 0 }], profile: { ...base.profile, monthlyPay: 1000, cushion: 0 } };
  const ctx = context(l, now, 'save 500 a month');
  for (const text of [moneyText('free', ctx), loansText(ctx), towardsText(999, ctx), waysText(ctx), giftText(ctx)]) {
    assert.doesNotMatch(text, /₹0 (?:is missing|short|is free to save now)|free to use|a present that suits/i);
  }
  assert.doesNotMatch(towardsText(999, context({ ...l, spends: [] }, now)), /pay is not known/);
  assert.match(towardsText(999, context({ ...l, profile: { ...l.profile, monthlyPay: 800 } }, now)), /₹200 short/);
  assert.match(factAnswer('new_emi', { ...l, profile: { ...l.profile, monthlyPay: 800 } }, now, 'en-IN', 'Can I take another EMI of 400?')!.text, /₹600/);
});

test('an unfinished reading never leaks through another answer', async () => {
  const { reading, now } = uncertain(1);
  const ctx = context(reading, now);
  for (const fact of ['lasts', 'on_card', 'due'] as const) assert.equal(factAnswer(fact, reading, now, 'en-IN', 'due this month'), undefined);
  assert.equal(cardRead('what is the minimum due?', { heard: '', say: '' }, reading, now, 'en-IN'), undefined);
  for (const text of [billsText(ctx).text, loansText(ctx), towardsText(1000, ctx), giftText(ctx)]) assert.doesNotMatch(text, /₹550|₹8,101|is free now|suits their month/);
});

const cardWords = async (heard: string, l: World, now: Date) => {
  const read = cardRead(heard, { heard: '', say: '' }, l, now, 'en-IN');
  return (await read?.run(context(l, now, heard)))?.text;
};
test('one named card, the earliest due date, and the net of a shared refund', async () => {
  const { base, now } = uncertain(1);
  const later = { ...base.told[1], account: 'Axis 11', amount: 700, due: '2027-01-13' };
  const bought = { ...base.spends[0], account: 'Axis 11', amount: 175, shared: { paid: 400, people: 2 }, refunded: { amount: 50, ids: ['back'] } };
  const l = { ...base, told: [base.told[0], later, base.told[1]], spends: [bought] };
  assert.match((await cardWords('When is my card bill due?', l, now))!, /1 January/);
  assert.match((await cardWords('What stays in bank after Axis bill?', l, now))!, /₹7,501/);
  assert.match((await cardWords('What stays in bank after Axis card?', l, now))!, /₹7,151/);
  assert.match((await cardWords('How much is my Axis card bill?', l, now))!, /^₹700/);
  assert.match((await cardWords('How much on Axis card since bill?', l, now))!, /₹350.*Market ₹350/);
  const paid = { ...l, told: [base.told[0], { ...later, at: key(now) + 'T18:00:00' }, { ...later, kind: 'paid' as const, at: key(now) + 'T19:00:00' }] };
  assert.equal(factAnswer('on_card', paid, now, 'en-IN', 'spent on Axis card')?.headline, '₹175');
});

test('no bill seen is different from paid, and yesterday’s bill is overdue', async () => {
  const { base, now } = uncertain(1);
  const l = { ...base, told: base.told.slice(0, 1), spends: [{ ...base.spends[0], account: 'Axis 11' }] };
  assert.match(moneyText('card', context(l, now)), /this month\. No bill for it was seen.*isn't known/);
  assert.equal(await cardWords('How much on Axis card since bill?', l, now), undefined);
  assert.doesNotMatch((await cardWords('What is the minimum due?', l, now)) ?? '', /No card bill is waiting/);
  const late = { ...base, told: [base.told[0], { ...base.told[1], due: '2026-12-31' }] };
  assert.match(moneyText('card', context(late, now)), /was due on 31 Dec/);
  assert.doesNotMatch(moneyText('card', context(late, now)), /adds no interest/);
  assert.match((await cardWords('What is the minimum due?', late, now))!, /was due/);
  assert.doesNotMatch(billsText(context(late, now)).text, /ICICI 22|by 31 Dec/);
  const limit = { ...base.told[1], kind: 'limit' as const, amount: 5555, at: '2026-11-25T11:00:00' };
  assert.doesNotMatch((await cardWords('What is the free credit limit?', { ...base, told: [...base.told, limit] }, now))!, /₹5,555/);
});

test('a past deadline or an unverified wallet cannot promise arrival, and a paused goal still exists', async () => {
  const { base, now, stale } = uncertain(1);
  const goal = { id: 'test', name: 'Trip', startedOn: '2026-11-01', planDays: 30, target: 4000, wallet: [{ id: 'w', at: '2026-12-01', amount: 500, by: 'had' as const }] };
  const l = { ...base, goal, otherGoals: [] };
  assert.match(goalText(context(l, now)), /passed/);
  const full = { ...stale, goal: { ...goal, target: 500 }, otherGoals: [] };
  assert.doesNotMatch(goalText(context(full, now)), /Trip is reached|is there:|stays in their bank/);
  const heard = 'When will I reach Trip if I save 500 a month?';
  const old = { ...stale, goal, otherGoals: [] };
  const read = goalRead(heard, true, undefined, old, now, 'en-IN');
  assert.doesNotMatch((await read?.run(context(old, now, heard)))?.text ?? '', /days at|days if/);
  const paused = { ...l, goal: { ...goal, paused: true as const } };
  const made = whatIfMade({ amount: 500 }, context(paused, now));
  assert.match(made.text, /₹6,000/);
  assert.doesNotMatch(made.text, /no goal|sooner/);
});

test('zero salary scenarios cannot count the usual pay', () => {
  const { l, now } = seeds.map(invented).find(({ history, l }) => history && l.profile.monthlyPay)!;
  for (const heard of ['Next month salary 0 hai', 'agle mahine salary zero hogi', 'What if my salary is zero?', 'What if I earn ₹0 next month?', 'If I earn nothing next month']) {
    assert.equal(monthPlan(context(l, now, heard))?.pay, 0, heard);
  }
  assert.equal(monthPlan(context(l, now, 'What if I earn ₹0.50 more?'))?.pay, l.profile.monthlyPay);
});

test('a goal date survives a round trip through its daily amount', () => {
  const { now, base } = uncertain(1);
  for (let days = 1; days < 366; days++) {
    const left = 100 + days;
    assert.equal(key(reachedOn(left, left / days, now)), key(new Date(2027, 0, 1 + days)));
    const w = whatIfOf({}, { extra: 200 }, base, now)!;
    const o = outcomeOf({ ...w, goal: { name: 'Trip', left, perDay: left / days } }, 200);
    const faster = Math.ceil(left * days * 365 / (365 * left + 12 * 200 * days));
    assert.equal(o.goal?.sooner, days - faster);
  }
  for (const amount of [Infinity, NaN, -100]) assert.equal(whatIfMade({ amount }, context(base, now)).failed, true);
  assert.equal(factAnswer('new_emi', base, now, 'en-IN', 'What EMI?'), undefined);
});

const calculate = (what: string, amount: number, rate: number | undefined, months: number, extra?: number) => {
  const { l, now } = invented(1);
  const known = new Set([amount, months, extra ?? 0, rate ?? 0]);
  return workOutTool.run({ what, amount, rate, months, extra, title: 'Result', unit: 'rupees' } as never, { ...context(l, now), known, given: known });
};

test('loan, deposit, inflation and SIP answers agree with a payment-by-payment ledger', async () => {
  for (const seed of seeds.slice(0, 120)) {
    const amount = [1, 17, 1099, 50_000, 9_999_999][seed % 5];
    const rate = [0, 0.25, 6, 9.5, 14, 28][seed % 6];
    const months = [3, 12, 24, 60, 120, 180, 240][seed % 7];
    const factor = 1 + rate / 1200;
    let annuity = 0, sip = 250, deposit = amount, price = amount;
    for (let i = 1; i <= months; i++) {
      annuity = (annuity + 1) / factor;
      sip = sip * factor + amount;
      if (i % 3 === 0) deposit += deposit * rate / 400;
      if (i % 12 === 0) price += price * rate / 100;
    }
    const expected = { emi: amount / annuity, loan_left: amount * annuity, sip, deposit, ...(months % 12 ? {} : { inflation: price }) };
    for (const [what, value] of Object.entries(expected)) {
      const made = await calculate(what, amount, rate, months, what === 'sip' ? 250 : undefined);
      const d = made.card?.is === 'look' && made.card.drawn;
      assert.ok(d && d.as === 'sum' && Math.abs(d.value - value) < 0.005, seed + ' ' + made.text);
      assert.ok(made.text.startsWith(rs(Math.round(value)) + ':'), seed + ' ' + made.text);
      assert.doesNotMatch(made.text, /NaN|Infinity|-₹/);
      if (what === 'emi') assert.ok(made.text.includes(rs(Math.round(value * months - amount)) + ' of it is interest'), made.text);
    }
  }
});

test('interest is not negative at zero rate, and missing or unrepresentable results are refused', async () => {
  assert.doesNotMatch((await calculate('emi', 61, 0, 7)).text, /-₹0/);
  for (const result of [await calculate('emi', 100, undefined, 12), await calculate('emi', 100, 12, 0), await calculate('sip', 1_000_000, 100, 1200), await calculate('emi', 100, 1e-16, 12)]) {
    assert.equal(result.failed, true, result.text);
    assert.doesNotMatch(result.text, /NaN|Infinity|-₹/);
  }
  const paid = await calculate('loan_left', 1000, 0, 5, 9000);
  assert.doesNotMatch(paid.text, /Paying ₹9,000/);
});

test('a follow-up calculation can use the paise shown on a split bill', async () => {
  const { l, now } = invented(1);
  const ctx = { ...context(l, now, 'split this bill'), known: new Set([101]) };
  const made = await workOutTool.run({ what: 'sum', sum: '101/4', title: 'Share', unit: 'rupees' } as never, ctx);
  assert.match(made.text, /^₹25.25/);
  assert.ok(made.card);
  const { keep } = await import('../ai/agent/context.ts');
  keep(ctx.talk, made.card);
  assert.equal(ctx.talk.values.get('c1'), 25.25);
  const next = await workOutTool.run({ what: 'sum', sum: '{c1}*4', title: 'Bill', unit: 'rupees' } as never, ctx);
  assert.match(next.text, /^₹101:.*₹25.25/);
});

test('months to a goal count deposits, and a stale wallet cannot supply an unstated target', async () => {
  for (const seed of seeds.slice(0, 48)) {
    const amount = seed ? 10 + seed : 1_000_000_000;
    const rate = seed % 3 ? 12 : 0;
    const extra = seed ? 2500 + seed : 1;
    let saved = 0, months = 0;
    while (saved < extra) {
      saved += saved * rate / 1200 + amount;
      months++;
    }
    const made = await calculate('months_to_goal', amount, rate, 0, extra);
    assert.ok(made.text.startsWith(months + ':'), made.text);
  }
  const { stale, now } = uncertain(1);
  const l = { ...stale, goal: { ...stale.goal, target: 20000 } };
  const made = await workOutTool.run({ what: 'months_to_goal', amount: 500, title: 'Months', unit: 'number' } as never, { ...context(l, now), known: new Set([500]) });
  assert.equal(made.failed, true);
});

test('a malformed calculator request cannot put a non-finite amount into the answer', async () => {
  for (const amount of [Infinity, NaN, -5]) {
    const result = await calculate('what_if', amount, 0, 0);
    assert.equal(result.failed, true);
    assert.doesNotMatch(result.text, /NaN|Infinity/);
  }
});

test('the calendar, Home and both ways to ask exclude future purchases but keep reservations', () => {
  const { future, now } = uncertain(1);
  const l = { ...future, categories: [seedCategories[0]] };
  const of = { period: 'this_month' as const };
  const d = draw({ as: 'total', of }, l, now);
  assert.deepEqual([
    monthOf(l, now).today.spent, total(spentWhere(l.spends, now).map((r) => r.total)),
    answer({ kind: 'spent', ...of }, l, now).headline, d && d.as === 'total' && d.amount,
  ], [100, 100, '₹100', 100]);
  const planned = { ...l, spends: [l.spends[0], { ...l.spends[1], source: 'plan' as const }] };
  assert.doesNotMatch(answer({ kind: 'category_left', categoryId: 'food' }, planned, now).text, /₹200/);
});

test('an unknown bank never covers a bill, and an impossible bill cannot get a notice', () => {
  for (const seed of seeds.slice(0, 8)) {
    const { now, base, stale, partial, reading, conflict, impossible } = uncertain(seed);
    for (const l of [base, stale, partial, reading, conflict, impossible]) {
      const bill = nowCards(l, now).find((c) => c.kind === 'bill');
      const free = answer({ kind: 'money', of: 'free' }, l, now);
      if (l === base) { assert.match(bill!.body, /covers/); continue; }
      if (l === partial) { assert.doesNotMatch(bill?.body ?? '', /covers|your bank has/); continue; }
      assert.doesNotMatch(free.headline, /₹/);
      if (l === reading || l === impossible) {
        assert.equal(bill, undefined);
        assert.doesNotMatch(JSON.stringify(planNudges(l, now)), /₹550/);
      } else assert.doesNotMatch(bill?.body ?? '', /covers|your bank has/);
    }
  }
});

test('the bank and one of two equal cards can both report the same payment', () => {
  const { base, now } = uncertain(1);
  const [balance, bill] = base.told;
  const second = { ...bill, account: 'Axis 11', due: '2027-01-04' };
  const at = key(now) + 'T19:00:00';
  const bank = { kind: 'bill paid' as const, account: balance.account, at, amount: 550 };
  const paid = { ...bank, kind: 'paid' as const, account: second.account };
  for (const cards of [[bill, second], [second, bill]]) {
    const a = accountsNow([balance, ...cards, bank, paid], [], now);
    assert.deepEqual([a.inBank, a.onCards, a.next?.due], [7651, 550, bill.due]);
  }
});

test('movements alone reveal a missing bank, and bad card payments cannot disappear as paid', () => {
  const { base, now } = uncertain(1);
  const [balance, bill] = base.told;
  const at = key(now) + 'T19:00:00';
  for (const kind of ['in', 'out', 'bill paid'] as const) {
    const a = accountsNow([...base.told, { kind, at, amount: 10, account: 'SBI' }], [], now);
    assert.deepEqual([a.inBank, a.quiet], [undefined, ['SBI']]);
  }
  for (const amount of [Infinity, NaN, -20]) {
    const paid = { kind: 'paid' as const, account: bill.account, at, amount };
    assert.equal(moneyNow({ ...base, told: [balance, bill, paid] }, now).free, undefined);
    const l = { ...base, profile: { ...base.profile, cushion: amount } };
    assert.equal(moneyNow(l, now).free, undefined);
  }
});

// Count the five figures one can actually see, not the internal zero used when the cards are hidden.
test('withhold only dependent totals, retaining all 26 applicable figures in the eight bundled ledgers', () => {
  const visible = (l: World, now: Date) => {
    const { accounts: a, free } = moneyNow({ ...l, told: l.told ?? [] }, now);
    return [a.inBank, a.cards.length ? a.onCards : undefined, a.next?.left, free?.free, tillPayday(l, now)?.there].map((n) => Number(Number.isFinite(n)));
  };
  for (const seed of seeds.slice(0, 64)) {
    const { now, ...cases } = uncertain(seed);
    for (const [kind, l] of Object.entries(cases)) {
      const got = visible(l, now);
      const expected = ['base', 'future'].includes(kind) ? [1, 1, 1, 1, 1] : kind === 'reading' ? [0, 0, 0, 0, 0] : kind === 'impossible' ? [1, 0, 0, 0, 0] : kind === 'partial' ? [0, 1, 1, ...(got[3] ? [1, 1] : [0, 0])] : [0, 1, 1, 0, 0];
      assert.deepEqual(got, expected, kind + ' ' + seed);
    }
  }
  const read = (file: string) => JSON.parse(readFileSync(new URL('../../' + file, import.meta.url), 'utf8'));
  const people = [...['student', 'emis', 'family'].map((id) => ({ saved: read('public/people/' + id + '.json') })), ...read('sim/samples.json')];
  const counts = [0, 0, 0, 0, 0];
  for (const { saved } of people) {
    const l = JSON.parse(saved.spendiq).state;
    visible(l, new Date(l.demoClock)).forEach((v, i) => counts[i] += v);
  }
  assert.deepEqual(counts, [8, 6, 4, 8, 0]);
});

test('January cuts come from the limits shown, down to the last rupee, for every pay scenario', () => {
  const { l } = invented(0);
  const now = new Date('2026-12-26T12:00:00');
  const ctx = context({ ...l, spends: [...earlierSpends, ...seedSpends], categories: seedCategories, goal: { ...seedGoal, wallet: [] }, otherGoals: [], told: [], profile: { ...l.profile, monthlyPay: 8000 } }, now, 'Plan January');
  const words = nextMonthText(ctx);
  assert.match(words, /₹13,602 is missing/);
  assert.match(words, /₹2,444/);
  assert.doesNotMatch(words, /₹2,200/);
  assert.match(words, /^₹11,158 is still missing/);
  for (const pay of [0, undefined, 8000, 60000]) {
    const m = monthPlan(ctx, pay)!;
    const text = nextMonthText(ctx, pay);
    assert.equal(m.pay, pay);
    const cuts = total(m.budgets.map((b) => b.usual - b.limit));
    for (const b of m.budgets) {
      assert.equal(b.limit % 100, 0);
      assert.ok(text.includes('cut ' + rs(b.usual - b.limit)), text);
    }
    assert.ok(text.includes(rs(cuts) + ' less'), text);
    assert.equal(m.stays, pay === undefined ? undefined : pay - 21602 + cuts);
    if (pay === 0) assert.match(text, /no pay at all/);
    if (pay === undefined) assert.match(text, /pay is not known/);
    if (pay !== 8000) assert.doesNotMatch(text, /₹8,000/);
  }
});

test('a balance from many weeks ago is dated and never repeated as current', () => {
  const { stale, now } = uncertain(1);
  const words = moneyText('bank', context(stale, now));
  assert.match(words, /1 Jan 2025.*too old/);
  assert.doesNotMatch(words, /₹8,201|in the bank now/);
});

test('a paid bill remains answerable when the card leaves the list of open debts', async () => {
  const { now, base } = uncertain(1);
  const paid = { ...base.told[1], kind: 'paid' as const, at: '2027-01-01T19:00:00' };
  const l = { ...base, told: [...base.told, paid] };
  assert.equal(accountsNow(l.told, l.spends, now).cards.length, 0);
  assert.match(moneyText('card', context(l, now)), /paid/i);
  assert.match((await cardWords('How much do I owe on ICICI card?', l, now))!, /nothing is owed/i);
  assert.match(answer({ kind: 'money', of: 'card' }, l, now).headline, /paid/i);
  assert.doesNotMatch(moneyText('card', context(l, new Date('2027-03-01T12:00:00'))), /nothing outstanding/i);
});

test('a partial inbox cannot recommend a cashback card or show the wallet as verified', async () => {
  const now = new Date(DEMO_NOW);
  const l = { ...invented(1).l, categories: seedCategories, goal: seedGoal, otherGoals: [], spends: [...earlierSpends, ...seedSpends], told: seedTold.map((r) => ({ ...r, early: true as const })) };
  assert.doesNotMatch(whichCard(context(l, now, 'Which card for Swiggy?'), 'Swiggy').text, /cashback|5%/i);
  assert.ok(!waysOf(l, now).some((w) => w.kind === 'card'));
  const heard = 'How much is in my goal wallet?';
  const read = goalRead(heard, true, undefined, l, now, 'en-IN');
  assert.doesNotMatch((await read?.run(context(l, now, heard)))?.text ?? '', /₹6,050/);
});

test('annual charges keep their original price even when the monthly share rounds down', () => {
  const { base } = uncertain(1);
  const now = new Date('2026-12-20T18:00:00');
  for (let i = 1; i <= 12; i++) {
    const amount = 1500 + i;
    const spends = [2025, 2026].map((year) => ({ ...base.spends[0], merchant: 'Amazon Prime', amount, id: String(year), at: year + '-03-02T11:00:00' }));
    const text = repeatsText(context({ ...base, spends }, now));
    assert.ok(text.includes(rs(amount) + ' a year. Decide'), text);
    assert.ok(text.startsWith(rs(Math.round(amount / 12)) + ':'), text);
  }
});

test('malformed pay and budget input cannot fund a plan', () => {
  const { l, now } = seeds.map(invented).find(({ history }) => history)!;
  for (const amount of [Infinity, -300, NaN]) {
    const bad = { ...l, profile: { ...l.profile, monthlyPay: amount } };
    assert.equal(nextMonth(bad, now)?.pay, undefined);
    assert.doesNotMatch(nextMonthText(context(bad, now)), /NaN|Infinity/);
    assert.doesNotMatch(factAnswer('pay', bad, now, 'en-IN')!.headline, /₹/);
    const category = { ...seedCategories[0], limit: amount };
    const broken = { ...l, categories: [category] };
    assert.equal(moneyNow(broken, now).free, undefined);
    assert.doesNotMatch(budgetsText(context(broken, now)), /NaN|Infinity/);
  }
});
