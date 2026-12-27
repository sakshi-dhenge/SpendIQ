import assert from 'node:assert/strict';
import { test } from 'node:test';
import { monthState } from './money.ts';
import { monthOf } from './month.ts';
import { DEMO_NOW, seedCategories as categories, seedSkips as skips, seedSpends } from './seed.ts';
import type { Spend } from './types.ts';

const now = new Date(DEMO_NOW);
const month = (spends: Spend[] = seedSpends, at = now) => monthOf({ categories, spends, skips }, at);
const spend = (amount: number, at = DEMO_NOW, source: Spend['source'] = 'voice'): Spend => ({ id: `${at}${amount}`, at, merchant: 'dinner', amount, categoryId: 'food', source });

test('the budgets on Home add up to the amount above them, and the days add up to the month', () => {
  for (const spends of [seedSpends, [...seedSpends, spend(60)], [...seedSpends, spend(500)], [...seedSpends, spend(500, '2026-12-31T18:00:00', 'plan')]]) {
    const m = month(spends);
    assert.equal(m.today.parts.reduce((n, p) => n + p.today.left, 0), m.today.left);
    const left = monthState(categories, spends, now).left + spends.filter((s) => s.source === 'plan').reduce((n, s) => n + s.amount, 0);
    const shared = m.today.left + m.days.filter((d) => d.when === 'ahead').reduce((n, d) => n + d.has, 0);
    // Whole rupees only, so a few paise per day and budget are left over, and never the other way.
    assert.ok(shared <= left && left - shared < 6 * categories.length, `${shared} of ${left}`);
  }
});

test('spending within today’s share leaves the coming days alone, and more than that takes from them', () => {
  const ahead = (spends: Spend[]) => month(spends).days.find((d) => d.day === 28)!.has;
  assert.equal(ahead([...seedSpends, spend(140)]), ahead(seedSpends));
  assert.ok(ahead([...seedSpends, spend(500)]) < ahead(seedSpends));
});

test('a planned day stands out by what was planned for it', () => {
  const [plain, planned] = [seedSpends, [...seedSpends, spend(500, '2026-12-31T18:00:00', 'plan')]].map((x) => month(x).days.at(-1)!);
  assert.deepEqual(planned.planned, [{ item: 'dinner', amount: 500, categoryId: 'food' }]);
  assert.equal(planned.has, plain.has - 140 + 500);
  assert.equal(month([...seedSpends, spend(500, '2026-12-28T18:00:00', 'plan')], new Date('2026-12-28T12:00:00')).today.parts.find((p) => p.id === 'food')!.today.left, 500);
});
