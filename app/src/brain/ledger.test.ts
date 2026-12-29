import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newTalk, type ToolCtx, type World } from '../ai/agent/context.ts';
import { moneyText, monthPlan, nextMonthText, waysText } from '../ai/agent/facts.ts';
import { accountsNow, remember, toldBy } from '../core/accounts.ts';
import { firstLook } from '../core/messageImport.ts';
import { goalsNow } from '../core/goal.ts';
import { nthPayday, usualPay } from '../core/pay.ts';
import { categoryState, monthState } from '../core/money.ts';
import { moneyNow, partsOf } from '../core/moneyNow.ts';
import { monthsOf } from '../core/months.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSpends, seedTold } from '../core/seed.ts';
import { earlierSpends } from '../core/seedEarlier.ts';
import { outcomeOf, whatIfOf } from '../core/whatIf.ts';
import { invented, key, uncertain } from './invented.ts';
import { nextMonth, tillPayday } from './nextMonth.ts';
import { waysOf, waysTotal } from './ways.ts';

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
    assert.equal(plan.stays, pay && pay - plan.anyway - total(plan.budgets.map((b) => b.limit)), where);
    const none = context(l, now, 'What if I earn nothing next month?');
    assert.equal(monthPlan(none)?.pay, undefined);
    assert.ok(nextMonthText(none).includes('no pay at all. ' + rs(usual) + ' goes out'), where);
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

test('an incomplete or conflicting bank total never funds a wallet or a payday', () => {
  for (const seed of seeds.slice(0, 64)) {
    const { now, base, stale, partial, reading, conflict, impossible } = uncertain(seed);
    for (const [why, l] of Object.entries({ stale, partial, reading, conflict, imported: { ...conflict, told: remember([], conflict.told) }, impossible })) {
      const { accounts: a, free } = moneyNow(l, now);
      assert.equal(a.inBank, why === 'impossible' ? 8100 + seed : undefined, why);
      assert.equal(a.next?.left, ['reading', 'impossible'].includes(why) ? undefined : 550, why);
      assert.equal(free, undefined, why);
      assert.equal(tillPayday(l, now), undefined, why);
      assert.doesNotMatch(moneyText('free', context(l, now)), /is free to save|lasts till payday|NaN|Infinity/, why);
    }
    const corrected = { ...conflict.told[2], amount: 8100 + seed };
    assert.equal(accountsNow(remember(base.told, [corrected]), base.spends, now).inBank, 8100 + seed);
    assert.equal(accountsNow([...base.told, corrected], base.spends, now).inBank, 8100 + seed);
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
  const now = new Date('2027-01-04T13:00:00');
  for (let i = 1; i <= 24; i++) {
    const ref = String(700000100000 + i);
    const text = 'Sent Rs.' + i + '.00\nFrom HDFC Bank A/C *1234\nTo SWIGGY\nOn 02/01/27\nRef ' + ref;
    const sms = { rowId: 's', at: +now - 2 * 86400000, from: 'VM-HDFCBK-S', text };
    const mail = { rowId: 'm', at: +now - 86400000, from: 'mail:HDFC', text: text.replace('02/01', '03/01') };
    const reversal = { ...sms, rowId: 'r', at: +now, text: 'Rs.' + i + ' debited from A/c XX1234 has been reversed. UPI Ref ' + ref };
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
