import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { canAdd, goalState, maybeForGoal, payOffer, type GoalLedger } from './goal.ts';
import { isFresh, moneyNow, placesOf, underCushion } from './moneyNow.ts';
import type { Category, Goal, Spend, Told, WalletRow } from './types.ts';

// Invented amounts in whole rupees. A row reads: bank, card, bills, budgets, wallet, cushion, free. The six after the bank add up to it.
const day = (d: string, time = '10:00') => `${d}T${time}:00`;
const bank = (amount: number, at: string, account = 'HDFC'): Told => ({ kind: 'balance', account, at, amount });
const food = (limit: number): Category[] => [{ id: 'food', name: 'Food', limit, icon: 'food', goal: { kind: 'limit' } } as Category];
const spend = (amount: number, at: string, more: Partial<Spend> = {}): Spend => ({ id: `${at}-${amount}`, at, merchant: 'Demo Stores', amount, categoryId: 'other', source: 'sms', account: 'HDFC', ...more });
/** A payment the bank collects every month. */
const monthly = (merchant: string, amount: number, at: string): Spend => spend(amount, at, { merchant, repeats: true });
const put = (amount: number, at: string, by: WalletRow['by'] = 'free'): WalletRow => ({ id: `${by}-${at}`, at, amount, by });
const trip = (wallet: WalletRow[], more: Partial<Goal> = {}): Goal => ({ id: 'goa', name: 'Goa trip', target: 15_000, startedOn: '2026-11-01', planDays: 200, wallet, ...more });
type L = GoalLedger & { told: Told[] };
const of = (l: Partial<L>): L => ({ spends: [], categories: [], told: [], goal: trip([]), ...l });
const row = (l: L, at: string) => {
  const p = placesOf(moneyNow(l, new Date(at), l.choices).free!);
  assert.equal(p.card + p.coming + p.budgets + p.goal + p.cushion + p.free, Math.max(0, p.bank));
  return [p.bank, p.card, p.coming, p.budgets, p.goal, p.cushion, p.free];
};

test('a card bill larger than the bank covers what it can, and the wallet is short without being a debt', () => {
  const l = of({ goal: trip([put(3000, day('2027-01-02'))]), profile: { cushion: 2000 }, told: [bank(8000, day('2027-01-08'))] });
  assert.deepEqual(row(l, day('2027-01-09')), [8000, 0, 0, 0, 3000, 2000, 3000]);
  const bill: Told = { kind: 'bill', account: 'SBI Card 82', at: day('2027-01-09'), amount: 11_000, due: '2027-01-20' };
  const billed = { ...l, told: [...l.told, bill] };
  assert.deepEqual(row(billed, day('2027-01-10')), [8000, 8000, 0, 0, 0, 0, 0]);
  const g = goalState(billed, new Date(day('2027-01-10')));
  assert.deepEqual([g.promised, g.wallet, g.short, g.took], [3000, 0, 3000, { card: 11_000 }]);
  const paid: Told[] = [{ kind: 'bill paid', account: 'HDFC', at: day('2027-01-11'), amount: 2000 }, { kind: 'paid', account: 'SBI Card 82', at: day('2027-01-11', '10:02'), amount: 2000 }];
  assert.deepEqual(row({ ...billed, told: [...billed.told, ...paid] }, day('2027-01-12')), [6000, 6000, 0, 0, 0, 0, 0]);
});

test('while pay is late every bill still counts, the cushion warns before the day, and pay puts nothing in by itself', () => {
  const came = (amount: number, at: string): Told => ({ kind: 'came', account: 'HDFC', at, amount, pay: 'said' });
  const rent = monthly('Kamala Devi', 10_000, day('2026-12-05'));
  const before = [10, 11, 12].map((m) => came(20_000, day(`2026-${m}-01`)));
  const l = of({ spends: [rent], goal: trip([put(2000, day('2026-12-20'))]), profile: { cushion: 5000 }, told: [...before, bank(13_800, day('2027-01-02'))] });
  assert.deepEqual(row(l, day('2027-01-03')), [13_800, 0, 10_000, 0, 0, 3800, 0]);
  const under = underCushion(l, new Date(day('2027-01-03')))!;
  assert.deepEqual([under.by, under.cushion, under.name, under.on.getDate()], [1200, 5000, 'Kamala Devi', 5]);
  const after = { ...l, spends: [rent, monthly('Kamala Devi', 10_000, day('2027-01-05'))], told: [...before, bank(3800, day('2027-01-05', '11:00'))] };
  assert.deepEqual(row(after, day('2027-01-05', '18:00')), [3800, 0, 0, 0, 0, 3800, 0]);
  const part = { ...after, told: [...before, came(4000, day('2027-01-06')), bank(7800, day('2027-01-06', '10:01'))] };
  assert.deepEqual(row(part, day('2027-01-06', '18:00')), [7800, 0, 0, 0, 2000, 5000, 800]);
  const all = { ...part, told: [...part.told.slice(0, -1), came(16_000, day('2027-01-09')), bank(23_800, day('2027-01-09', '10:01'))] };
  // Their pay is usually there on the 1st, so the rent of 5 February comes out of the next one.
  assert.deepEqual(row(all, day('2027-01-09', '18:00')), [23_800, 0, 0, 0, 2000, 5000, 16_800]);
  const offer = payOffer(all, new Date(day('2027-01-09', '18:00')))!;
  assert.equal(offer.pay, 16_000);
  assert.equal(goalState(all, new Date(day('2027-01-09', '18:00'))).promised, 2000, 'only a tap puts money in');
});

test('money from a friend is there, and it is never called pay', () => {
  const l = of({ categories: food(4000), goal: trip([put(2000, day('2026-12-05'))]), profile: { cushion: 2000 }, told: [bank(9000, day('2026-12-10'))] });
  assert.deepEqual(row(l, day('2026-12-10', '12:00')), [9000, 0, 0, 4000, 2000, 2000, 1000]);
  const lent = { ...l, told: [bank(19_000, day('2026-12-11')), { kind: 'came', account: 'HDFC', at: day('2026-12-11', '09:59'), amount: 10_000 } as Told] };
  assert.deepEqual(row(lent, day('2026-12-11', '12:00')), [19_000, 0, 0, 4000, 2000, 2000, 11_000]);
  assert.equal(payOffer(lent, new Date(day('2026-12-11', '12:00'))), undefined);
});

test('cash from a machine leaves the bank once, and what it buys only uses the budget', () => {
  const start = of({ spends: [monthly('Music plan', 1000, day('2026-11-28'))], categories: food(4000), goal: trip([put(2000, day('2026-12-05'))]), profile: { cushion: 2000 }, told: [bank(12_000, day('2026-12-10'))] });
  assert.deepEqual(row(start, day('2026-12-10', '12:00')), [12_000, 0, 1000, 4000, 2000, 2000, 3000]);
  const cash = { ...start, spends: [...start.spends, spend(2000, day('2026-12-11'), { merchant: 'ATM cash' })] };
  assert.deepEqual(row(cash, day('2026-12-11', '12:00')), [10_000, 0, 1000, 4000, 2000, 2000, 1000]);
  const bought = { ...cash, spends: [...cash.spends, spend(600, day('2026-12-11', '14:00'), { source: 'voice', account: undefined, categoryId: 'food' })] };
  assert.deepEqual(row(bought, day('2026-12-11', '15:00')), [10_000, 0, 1000, 3400, 2000, 2000, 1600]);
});

test('a bill just after the month ends is kept from this month’s money, before the wallet', () => {
  const policy = [day('2025-01-02'), day('2026-01-02')].map((at) => monthly('Demo Insurance', 12_000, at));
  const l = of({ goal: trip([put(5000, day('2026-12-05'))]), profile: { cushion: 5000 }, told: [bank(20_000, day('2026-12-30'))] });
  assert.deepEqual(row(l, day('2026-12-30', '12:00')), [20_000, 0, 0, 0, 5000, 5000, 10_000]);
  assert.deepEqual(row({ ...l, spends: policy }, day('2026-12-30', '12:00')), [20_000, 0, 12_000, 0, 3000, 5000, 0]);
  const paid = { ...l, spends: [...policy, monthly('Demo Insurance', 12_000, day('2027-01-02', '08:00'))] };
  assert.deepEqual(row(paid, day('2027-01-02', '12:00')), [8000, 0, 0, 0, 3000, 5000, 0]);
  // On the 3rd of a month, the rent of the next one is a long way off.
  const rent = of({ spends: [monthly('Kamala Devi', 6500, day('2026-12-02'))], told: [bank(9000, day('2026-12-03'))] });
  assert.equal(row(rent, day('2026-12-03', '12:00'))[2], 0);
  assert.equal(row({ ...rent, told: [bank(9000, day('2026-12-26'))] }, day('2026-12-26', '12:00'))[2], 6500);
  // Money that comes before it pays for it.
  assert.equal(row({ ...rent, payday: 1, told: [bank(9000, day('2026-12-26'))] }, day('2026-12-26', '12:00'))[2], 0);
});

test('money sent to an account that says nothing isn’t called spent, and is counted once it speaks', () => {
  const start = of({ spends: [monthly('Music plan', 1000, day('2026-11-28'))], categories: food(3000), goal: trip([put(3000, day('2026-12-05'))]), profile: { cushion: 2000 }, told: [bank(11_000, day('2026-12-10'))] });
  assert.deepEqual(row(start, day('2026-12-10', '12:00')), [11_000, 0, 1000, 3000, 3000, 2000, 2000]);
  const sent = { ...start, told: [bank(6000, day('2026-12-11')), { kind: 'own', account: 'HDFC', at: day('2026-12-11'), amount: 5000 } as Told] };
  assert.deepEqual(row(sent, day('2026-12-11', '12:00')), [6000, 0, 1000, 3000, 0, 2000, 0]);
  const g = goalState(sent, new Date(day('2026-12-11', '12:00')));
  assert.deepEqual([g.checked, g.away], ['part', 5000]);
  const both = { ...sent, told: [...sent.told, bank(7000, day('2026-12-12'), 'SBI')] };
  assert.deepEqual(row(both, day('2026-12-12', '12:00')), [13_000, 0, 1000, 3000, 3000, 2000, 4000]);
  assert.equal(goalState(both, new Date(day('2026-12-12', '12:00'))).checked, 'now');
});

test('a payment for the goal comes out of its wallet, and a refund goes back in', () => {
  const start = of({ spends: [monthly('Music plan', 1000, day('2026-11-28'))], categories: food(4000), goal: trip([put(8000, day('2026-12-05'))]), profile: { cushion: 5000 }, told: [bank(20_000, day('2026-12-10')), { kind: 'limit', account: 'SBI Card 82', at: day('2026-12-01'), amount: 90_000 }] });
  assert.deepEqual(row(start, day('2026-12-10', '12:00')), [20_000, 0, 1000, 4000, 8000, 5000, 2000]);
  const ticket = spend(5000, day('2026-12-11'), { id: 'ticket', merchant: 'IndiGo', account: 'SBI Card 82' });
  const seen = { ...start, spends: [...start.spends, ticket] };
  assert.equal(maybeForGoal(seen, new Date(day('2026-12-11', '12:00')))?.id, 'ticket');
  assert.equal(maybeForGoal({ ...seen, said: { 'spent-ticket': day('2026-12-11') } }, new Date(day('2026-12-11', '12:00'))), undefined, 'asked once');
  const yes = { ...start, spends: [...start.spends, { ...ticket, goal: 'goa' }] };
  assert.deepEqual(row(yes, day('2026-12-11', '12:00')), [20_000, 5000, 1000, 4000, 3000, 5000, 2000]);
  const back = { ...start, spends: [...start.spends, { ...ticket, amount: 3000, refunded: { amount: 2000, ids: ['back'] }, goal: 'goa' }] };
  assert.deepEqual(row(back, day('2026-12-12', '12:00')), [20_000, 3000, 1000, 4000, 5000, 5000, 2000]);
  const g = goalState(back, new Date(day('2026-12-12', '12:00')));
  assert.deepEqual([g.paid, g.wallet, g.saved], [3000, 5000, 8000]);
});

test('money loaded into UPI Lite leaves the bank once, and small payments from it only use the budget', () => {
  const l = of({ categories: food(3000), goal: trip([put(2000, day('2026-12-05'))]), profile: { cushion: 2000 }, told: [bank(8000, day('2026-12-10'))] });
  assert.deepEqual(row(l, day('2026-12-10', '12:00')), [8000, 0, 0, 3000, 2000, 2000, 1000]);
  const load = spend(1000, day('2026-12-11'), { merchant: 'UPI Lite top up' });
  assert.deepEqual(row({ ...l, spends: [load] }, day('2026-12-11', '12:00')), [7000, 0, 0, 3000, 2000, 2000, 0]);
  const small = [80, 120].map((n) => spend(n, day('2026-12-12'), { categoryId: 'food', source: 'upi_lite' }));
  assert.deepEqual(row({ ...l, spends: [load, ...small] }, day('2026-12-12', '12:00')), [7000, 0, 0, 2800, 2000, 2000, 200]);
});

test('a cushion above the balance is taken as it is, and holds what is there', () => {
  const l = of({ categories: food(500), goal: trip([put(1000, day('2026-12-05'))]), told: [bank(3500, day('2026-12-10'))] });
  assert.deepEqual(row(l, day('2026-12-10', '12:00')), [3500, 0, 0, 500, 1000, 0, 2000]);
  assert.deepEqual(row({ ...l, profile: { cushion: 5000 } }, day('2026-12-10', '12:00')), [3500, 0, 0, 500, 0, 3000, 0]);
});

test('an emergency takes from Free, then the wallet, then the cushion; new money fills them again; and taking out stays out', () => {
  let l = of({ spends: [monthly('Music plan', 2000, day('2026-11-28'))], categories: food(4000), goal: trip([put(6000, day('2026-12-05'))]), profile: { cushion: 5000 }, told: [bank(20_000, day('2026-12-10'))] });
  const at = day('2026-12-15');
  assert.deepEqual(row(l, at), [20_000, 0, 2000, 4000, 6000, 5000, 3000]);
  l = { ...l, spends: [...l.spends, spend(7000, day('2026-12-11'), { merchant: 'City Hospital' })] };
  assert.deepEqual(row(l, at), [13_000, 0, 2000, 4000, 2000, 5000, 0]);
  const g = goalState(l, new Date(at));
  assert.deepEqual([g.promised, g.wallet, g.short, g.took && 'spend' in g.took && g.took.spend.merchant], [6000, 2000, 4000, 'City Hospital']);
  l = { ...l, spends: [...l.spends, spend(3000, day('2026-12-12'), { merchant: 'City Hospital' })] };
  assert.deepEqual(row(l, at), [10_000, 0, 2000, 4000, 0, 4000, 0]);
  const has = (amount: number, d: string) => ({ ...l, told: [bank(amount, day(d))] });
  assert.deepEqual(row(has(14_000, '2026-12-13'), at), [14_000, 0, 2000, 4000, 3000, 5000, 0]);
  assert.deepEqual(row(has(17_000, '2026-12-14'), at), [17_000, 0, 2000, 4000, 6000, 5000, 0]);
  const goal = trip([put(6000, day('2026-12-05')), put(2000, day('2026-12-14', '12:00'), 'out')]);
  assert.deepEqual(row({ ...has(17_000, '2026-12-14'), goal }, at), [17_000, 0, 2000, 4000, 4000, 5000, 2000]);
  assert.deepEqual(row({ ...has(18_000, '2026-12-15'), goal }, at), [18_000, 0, 2000, 4000, 4000, 5000, 3000]);
});

test('paying for friends counts only their own part in the budget, and the wallet is whole again as they pay back', () => {
  const l = of({ categories: food(4000), goal: trip([put(3000, day('2026-12-05'))]), profile: { cushion: 2000 }, told: [bank(10_000, day('2026-12-10'))] });
  assert.deepEqual(row(l, day('2026-12-10', '12:00')), [10_000, 0, 0, 4000, 3000, 2000, 1000]);
  const dinner = spend(1000, day('2026-12-11'), { categoryId: 'food', shared: { paid: 3000, people: 3 } });
  const split = { ...l, spends: [dinner] };
  assert.deepEqual(row(split, day('2026-12-11', '12:00')), [7000, 0, 0, 3000, 2000, 2000, 0]);
  assert.deepEqual(row({ ...split, told: [bank(8000, day('2026-12-12'))] }, day('2026-12-12', '12:00')), [8000, 0, 0, 3000, 3000, 2000, 0]);
  assert.deepEqual(row({ ...split, told: [bank(9000, day('2026-12-13'))] }, day('2026-12-13', '12:00')), [9000, 0, 0, 3000, 3000, 2000, 1000]);
});

test('without a balance of these days nothing is offered, and the page says when the bank last spoke', () => {
  const now = new Date(day('2026-12-26'));
  const pays: Told[] = [{ kind: 'came', account: 'HDFC', at: day('2026-12-25'), amount: 30_000, pay: 'said' }];
  const wallet = [put(3000, day('2026-12-05'))];
  const none = of({ goal: trip(wallet), told: pays });
  assert.deepEqual([goalState(none, now).checked, canAdd(none, now), payOffer(none, now)], ['none', 0, undefined]);
  const old = of({ goal: trip(wallet), told: [...pays, bank(40_000, day('2026-12-01'))] });
  const g = goalState(old, now);
  assert.deepEqual([g.checked, g.told, canAdd(old, now), payOffer(old, now)], ['old', day('2026-12-01'), 0, undefined]);
});

/** Three whole months in which the same is left over, so the app knows what a month can put in. */
const usual = [9, 10, 11].flatMap((m) => Array.from({ length: 12 }, (_, i) => spend(2000, `2026-${String(m).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}T12:00:00`, { categoryId: 'food' })));
const paid30: Told[] = [10, 11, 12].map((m) => ({ kind: 'came', account: 'HDFC', at: `2026-${m}-01T09:00:00`, amount: 30_000, pay: 'said' }));

test('a goal that asks more than a month leaves says what fits: a later day, or a smaller amount by the same day', () => {
  const l = of({ spends: usual, told: [...paid30, bank(40_000, day('2026-12-20'))], goal: trip([], { target: 60_000, planDays: 120 }) });
  const g = goalState(l, new Date(day('2026-12-20')));
  assert.deepEqual([g.leaves, g.fits, g.each], [6000, false, 6000]);
  assert.ok(g.arrivesOn! > g.by && g.smaller! > 0 && g.smaller! < 60_000);
  const less = goalState({ ...l, goal: trip([], { target: g.smaller!, planDays: 120 }) }, new Date(day('2026-12-20')));
  assert.deepEqual([less.fits, +less.arrivesOn!], [true, +less.by]);
});

test('each pay is asked about once, a second one in the same weeks isn’t, and the answer is kept', () => {
  const now = new Date(day('2026-12-02'));
  const l = of({ spends: usual, told: [...paid30, bank(35_000, day('2026-12-01', '09:01'))], goal: trip([put(1000, day('2026-11-02'), 'pay')]) });
  const offer = payOffer(l, now)!;
  assert.deepEqual([offer.id, offer.pay], ['pay-2026-12-01', 30_000]);
  assert.ok(offer.amount <= moneyNow(l, now).free!.free);
  assert.equal(payOffer({ ...l, said: { [offer.id]: day('2026-12-02') } }, now), undefined);
  const added = { ...l, goal: trip([...l.goal.wallet!, { id: offer.id, at: day('2026-12-02'), amount: offer.amount, by: 'pay' as const }]) };
  assert.equal(payOffer(added, now), undefined);
  const second = { ...added, told: [...added.told, { kind: 'came', account: 'HDFC', at: day('2026-12-07'), amount: 25_000, pay: 'said' } as Told, bank(60_000, day('2026-12-07', '10:01'))] };
  assert.equal(payOffer(second, new Date(day('2026-12-08'))), undefined);
});

test('a paused goal keeps nothing, and its money is free', () => {
  const l = of({ goal: trip([put(3000, day('2026-12-05'))]), told: [bank(10_000, day('2026-12-10'))] });
  assert.equal(row(l, day('2026-12-10', '12:00'))[6], 7000);
  assert.deepEqual(row({ ...l, goal: { ...l.goal, paused: true } }, day('2026-12-10', '12:00')), [10_000, 0, 0, 0, 0, 0, 10_000]);
});

type Saved = GoalLedger & { told: Told[]; demoClock: string };
const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const people: [string, Saved][] = [
  ...['student', 'emis', 'family'].map((id): [string, Saved] => [id, JSON.parse(read(`../../public/people/${id}.json`).spendiq).state]),
  ...(read('../../sim/samples.json') as { who: string; saved: { spendiq: string } }[]).map((p): [string, Saved] => [p.who, JSON.parse(p.saved.spendiq).state]),
];

test('on each of the 90 days of every invented person, every rupee has one place and the goal never shows more than is there', () => {
  let looked = 0;
  for (const [who, saved] of people) for (let back = 90; back >= 0; back--) {
    const now = new Date(+new Date(saved.demoClock) - back * 86_400_000);
    const seen = saved.told.filter((r) => Date.parse(r.at) <= +now && r.kind !== 'balance');
    const wallet = [put(2500, new Date(+now - 40 * 86_400_000).toISOString()), put(1500, new Date(+now - 9 * 86_400_000).toISOString(), 'skip')];
    for (const has of [0, 2400, 18_000, 65_000]) for (const cushion of [0, 5000]) {
      const account = saved.told.find((r) => r.kind === 'balance')?.account ?? 'HDFC';
      const l: L = { ...saved, told: [...seen, bank(has, now.toISOString(), account)], goal: trip(wallet, { startedOn: '2026-08-01' }), profile: { ...saved.profile, cushion } };
      const where = `${who}, ${now.toISOString().slice(0, 10)}, ₹${has}, keeps ₹${cushion}`;
      const { free: f, accounts } = moneyNow(l, now, l.choices);
      if (!f) { assert.ok(accounts.quiet.includes(account), where); continue; }
      const [p, g] = [placesOf(f), goalState(l, now)];
      const parts = [p.card, p.coming, p.budgets, p.goal, p.cushion, p.free];
      assert.ok(parts.every((n) => n >= 0 && Number.isInteger(n)), `${where}: ${parts}`);
      assert.equal(parts.reduce((n, x) => n + x, 0), Math.max(0, accounts.inBank!), where);
      assert.deepEqual([g.wallet, g.saved, g.promised], [p.goal, p.goal, 4000], where);
      assert.equal(g.short, 4000 - g.wallet, where);
      // Free goes first, then the wallet, and the cushion last.
      if (p.free) assert.deepEqual([p.goal, p.cushion], [4000, cushion], where);
      if (p.goal) assert.equal(p.cushion, cushion, where);
      const offers = [canAdd(l, now), payOffer(l, now)?.amount ?? 0];
      assert.ok(offers.every((n) => n <= Math.max(0, f.free)), where);
      assert.ok(accounts.banks.every((b) => isFresh(b, now)), where);
      looked++;
    }
  }
  assert.ok(looked > 5000, `${looked}`);
});

test('a pay that is used up already is no future saving, and only what is free now makes the rest smaller', () => {
  const now = new Date(day('2026-12-02'));
  // The pay of 1 December is here, and three more come before the day.
  const plan = (has: number) => { const g = goalState(of({ told: [...paid30, bank(has, day('2026-12-01', '09:01'))], goal: trip([], { target: 12_000, startedOn: '2026-12-01', planDays: 95 }) }), now); return [g.now ?? 0, g.monthly]; };
  assert.deepEqual(plan(20_000), [3000, 3000]);
  assert.deepEqual(plan(1000), [1000, 3670]);
  assert.deepEqual(plan(0), [0, 4000]);
});
