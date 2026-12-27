import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayKey } from './money.ts';
import { monthlyLoans, monthlyTotal, running, standing, upcoming } from './repeats.ts';
import { serviceFor } from './subscriptions.ts';
import type { Spend } from './types.ts';

const pay = (merchant: string, amount: number, day: string, x: Partial<Spend> = {}): Spend => ({ id: `${merchant}${day}${amount}`, at: `${day}T10:00:00`, merchant, amount, categoryId: 'other', source: 'sms', ...x });
const each = (merchant: string, amount: number, days: string[], x?: Partial<Spend>) => days.map((d) => pay(merchant, amount, d, x));
const next = (spends: Spend[], now: string) => upcoming(spends, new Date(`${now}T09:00:00`)).map((u) => [u.merchant, u.amount, dayKey(u.on), u.every]);
const MONTHLY = ['2026-10-05', '2026-11-05', '2026-12-05'];

test('three charges a month apart are a plan, two are not yet, and a known service needs two', () => {
  assert.deepEqual(next(each('Cult Fit', 999, MONTHLY), '2026-12-20'), [['Cult Fit', 999, '2027-01-05', 'month']]);
  assert.deepEqual(next(each('Cult Fit', 999, MONTHLY.slice(1)), '2026-12-20'), []);
  assert.deepEqual(next(each('NETFLIX COM', 199, MONTHLY.slice(1)), '2026-12-20'), [['Netflix', 199, '2027-01-05', 'month']]);
});

test('one charge is enough when the bank calls it a mandate', () => {
  assert.deepEqual(next([pay('Cult Fit', 999, '2026-12-05', { repeats: true })], '2026-12-20'), [['Cult Fit', 999, '2027-01-05', 'month']]);
});

test('a favourite restaurant or a shop with varying amounts is not a plan', () => {
  assert.deepEqual(next(['2026-10-05', '2026-10-19', '2026-11-05', '2026-11-21', '2026-12-05'].map((d) => pay('Cafe Madras', 480, d)), '2026-12-20'), []);
  assert.deepEqual(next([pay('More Store', 812, MONTHLY[0]), pay('More Store', 1040, MONTHLY[1]), pay('More Store', 930, MONTHLY[2])], '2026-12-20'), []);
  assert.deepEqual(next(each('Friday thali', 180, ['2026-12-04', '2026-12-11', '2026-12-18']), '2026-12-20'), []);
  assert.deepEqual(next(each('Unknown payee', 500, MONTHLY), '2026-12-20'), []);
  assert.deepEqual(next(each('Tea stall', 100, MONTHLY, { source: 'manual' }), '2026-12-20'), []);
});

test('weekly, quarterly and yearly plans are found, and cost their share of a month', () => {
  const weekly = each('Fresh Flowers', 90, ['2026-11-12', '2026-11-19', '2026-11-26', '2026-12-03', '2026-12-10', '2026-12-17']);
  const quarterly = each('Magazine Club', 600, ['2026-05-10', '2026-08-10', '2026-11-10']);
  const yearly = each('Amazon Prime', 1500, ['2025-03-02', '2026-03-02']);
  const all = [...weekly, ...quarterly, ...yearly];
  assert.deepEqual(next(all, '2026-12-20'), [['Fresh Flowers', 90, '2026-12-24', 'week'], ['Magazine Club', 600, '2027-02-10', 'quarter'], ['Prime Video', 1500, '2027-03-02', 'year']]);
  assert.equal(monthlyTotal(upcoming(all, new Date('2026-12-20T09:00:00'))), 390 + 200 + 125);
});

test('a price rise keeps the plan and shows the new price', () => {
  const s = [...each('Cult Fit', 999, MONTHLY.slice(0, 2)), pay('Cult Fit', 1199, MONTHLY[2])];
  assert.deepEqual(next(s, '2026-12-20'), [['Cult Fit', 1199, '2027-01-05', 'month']]);
});

test('a plan on the 31st bends for a short month and goes back', () => {
  const s = each('Cult Fit', 999, ['2026-12-31', '2027-01-31']);
  assert.deepEqual(next([...s, pay('Cult Fit', 999, '2026-11-30')], '2027-02-10'), [['Cult Fit', 999, '2027-02-28', 'month']]);
  assert.deepEqual(next([...s, pay('Cult Fit', 999, '2027-02-28')], '2027-03-10'), [['Cult Fit', 999, '2027-03-31', 'month']]);
});

test('a plan that stopped charging is dropped a few days after it was due', () => {
  const s = each('Cult Fit', 999, ['2026-09-05', '2026-10-05', '2026-11-05']);
  assert.deepEqual(next(s, '2026-12-08'), [['Cult Fit', 999, '2027-01-05', 'month']]);
  assert.deepEqual(next(s, '2026-12-11'), []);
});

test('one plan stays one plan when a message and a statement name it differently', () => {
  const s = [pay('CULTFIT', 999, MONTHLY[0]), pay('Cult Fit Healthcare Pvt Ltd', 999, MONTHLY[1], { source: 'statement' }), pay('CULTFIT', 999, MONTHLY[2]), pay('Cult Fit Healthcare Pvt Ltd', 999, '2026-12-06', { source: 'statement' })];
  assert.deepEqual(next(s, '2026-12-20').map(([, ...x]) => x), [[999, '2027-01-05', 'month']]);
});

test('Google Play can hold two plans at once, and other purchases there don’t hide them', () => {
  const s = [...each('Google Play', 130, MONTHLY), ...each('GOOGLEPLAY', 299, ['2026-10-18', '2026-11-18', '2026-12-18']), pay('Google Play', 80, '2026-11-25')];
  assert.deepEqual(next(s, '2026-12-20').map((x) => x[1]), [130, 299]);
});

test('loans and insurance are marked, so nobody is offered a way to stop them', () => {
  const [u] = upcoming([pay('Bajaj Finserv EMI', 4200, '2026-12-05', { repeats: true })], new Date('2026-12-20T09:00:00'));
  assert.equal(u.owed, true);
});

test('services are recognised inside longer names, and never inside another word', () => {
  assert.deepEqual(['NETFLIXUPI', 'GOOGLE *YOUTUBE', 'APPLE.COM/BILL', 'Disney Hotstar'].map((m) => serviceFor(m)?.id), ['netflix', 'youtube', 'apple', 'jiohotstar']);
  assert.deepEqual(['Apple Hospital', 'Prime Dental', 'Zee Tailors'].map((m) => serviceFor(m)), [undefined, undefined, undefined]);
});

test('a choice lasts for one charge, and "cancelled" lasts until the plan charges again', () => {
  const s = each('Cult Fit', 999, MONTHLY);
  const at = (spends: Spend[], now: string) => upcoming(spends, new Date(`${now}T09:00:00`))[0];
  const later = [...s, pay('CULTFIT HEALTHCARE', 999, '2027-01-05')];
  const kept = { cultfit: { kept: '2027-01-05' } };
  assert.equal(standing(at(s, '2027-01-04'), kept), 'kept');
  assert.equal(standing(at(later, '2027-01-20'), kept), 'open');
  const cancelled = { cultfit: { cancelled: '2026-12-20' } };
  assert.equal(standing(at(s, '2027-01-04'), cancelled), 'cancelled');
  assert.equal(standing(at(later, '2027-01-20'), cancelled), 'open');
  assert.deepEqual([running(s, new Date('2027-01-04T09:00:00'), cancelled).length, running(later, new Date('2027-01-20T09:00:00'), cancelled).length], [0, 1]);
});

test('a reservation cannot teach a repeat, and moving the clock changes which payments count', () => {
  const rows = each('Cult Fit', 999, MONTHLY);
  assert.equal(next(rows, '2026-12-04').length, 0);
  assert.equal(next(rows, '2026-12-06').length, 1);
  assert.equal(next(rows, '2026-12-04').length, 0);
  assert.deepEqual(next([{ ...rows[0], source: 'plan', repeats: true }], '2026-10-06'), []);
});

test('matching monthly debits help identify lenders without turning a shop or friend into a loan', () => {
  const lender = each('Example Finance', 4200, MONTHLY);
  const almost = each('Example Finance', 4200, ['2026-10-05', '2026-11-27', '2026-12-05']);
  const others = [...each('Example Finance Cafe', 4200, MONTHLY), ...each('Rahul Shah', 4200, MONTHLY), ...almost];
  assert.equal(monthlyLoans(others), others);
  assert.deepEqual(monthlyLoans(lender).map((s) => s.purpose), ['loan', 'loan', 'loan']);
  lender[1].needsReview = false;
  assert.equal(monthlyLoans(lender), lender);
});
