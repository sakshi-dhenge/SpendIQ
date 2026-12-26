import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addOne, applyTip, billAt, compare, goalGain, ITEMS, MAX_QTY, packText, priceLine, savingAgainst, setQty, SHOPS, SPLIT_WORTH, STARTER, tipFor, unitPrice, type Line } from './groceries.ts';
import { seedGoal } from './seed.ts';

const [peepal, bluegate, sunday] = SHOPS;
const line = (itemId: string, qty = 1, anyPack?: boolean): Line => ({ itemId, qty, anyPack });

/** Repeatable baskets, so a failure can be run again. */
function baskets(count: number, most: number): Line[][] {
  let seed = 7;
  const roll = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  return Array.from({ length: count }, () => {
    const size = 1 + roll(most);
    return [...ITEMS].map((i) => ({ i, k: roll(1000) })).sort((a, b) => a.k - b.k).slice(0, size).map(({ i }) => line(i.id, 1 + roll(4), roll(3) === 0));
  });
}

test('every shop supplies exactly the same amount, in whole rupees', () => {
  for (const i of ITEMS) for (const s of SHOPS) for (const qty of [1, 2, 7, MAX_QTY]) {
    const plain = priceLine(line(i.id, qty), s.id);
    const best = priceLine(line(i.id, qty, true), s.id);
    for (const p of [plain, best]) {
      assert.equal(p.packs.reduce((n, x) => n + x.size * x.count, 0), i.step * qty, `${i.id} at ${s.name}`);
      assert.ok(Number.isInteger(p.cost) && p.packs.every((x) => Number.isInteger(x.count)));
    }
    assert.ok(best.cost <= plain.cost);
  }
});

test('mixed pack sizes make up the amount and compare per kilo', () => {
  const plain = priceLine(line('atta', 7), 'sunday');
  const best = priceLine(line('atta', 7, true), 'sunday');
  assert.deepEqual([plain.cost, best.cost, packText(best.packs, 'g')], [350, 329, '1 × 5 kg + 2 × 1 kg']);
  assert.deepEqual([unitPrice(74, 500, 'g'), unitPrice(46, 6, 'pc'), unitPrice(142, 1000, 'ml')], [148, 8, 142]);
});

test('delivery is charged below the threshold and free exactly on it', () => {
  const at = (freeFrom: number) => billAt([line('oil', 2)], { ...bluegate, freeFrom });
  assert.deepEqual([at(285).goods, at(285).delivery, at(285).total, at(285).toFree], [284, 29, 313, 1]);
  assert.deepEqual([at(284).delivery, at(284).total, at(284).toFree], [0, 284, 0]);
});

test('a minimum order counts the items only, and is met exactly on it', () => {
  const at = (minOrder: number) => billAt([line('oil')], { ...bluegate, minOrder }).shortBy;
  assert.deepEqual([at(142), at(143)], [0, 1]);
});

test('an empty basket and one below every minimum have no answer', () => {
  assert.equal(compare([]).best, undefined);
  assert.deepEqual(compare([]).bills.map((b) => b.total), [0, 0, 0]);
  const small = compare([line('salt')]);
  assert.equal(small.best, undefined);
  assert.equal(savingAgainst(small), undefined);
  assert.deepEqual(small.bills.map((b) => b.shortBy), [77, 124, 275]);
});

test('a shop that will not deliver never wins or sets the saving', () => {
  const one = compare([line('oil')]);
  assert.ok(one.bills[1].total < one.single!.total);
  assert.equal(one.single!.shop.id, 'peepal');
  assert.equal(savingAgainst(one, 'bluegate'), undefined);
});

test('the starting basket: Peepal Lane by 42, or by 46 against Blue Gate', () => {
  const cmp = compare(STARTER);
  assert.deepEqual([cmp.best!.total, cmp.split, cmp.single!.shop.id], [513, undefined, 'peepal']);
  assert.deepEqual([savingAgainst(cmp)!.shop.id, savingAgainst(cmp)!.amount], ['sunday', 42]);
  assert.equal(savingAgainst(cmp, 'bluegate')!.amount, 46);
});

/** Tries every way to divide the basket between every pair of shops. */
function bruteSplit(basket: Line[]) {
  let best = Infinity;
  for (const [a, b] of [[peepal, bluegate], [peepal, sunday], [bluegate, sunday]])
    for (let mask = 1; mask < 2 ** basket.length - 1; mask++) {
      const x = billAt(basket.filter((_, i) => mask & (1 << i)), a);
      const y = billAt(basket.filter((_, i) => !(mask & (1 << i))), b);
      if (!x.shortBy && !y.shortBy) best = Math.min(best, x.total + y.total);
    }
  return best;
}

test('the split is the true best of every possible one, and only offered when it is worth it', () => {
  let offered = 0;
  let refused = 0;
  for (const basket of baskets(250, 8)) {
    const { single, split } = compare(basket);
    if (!single) continue;
    const best = bruteSplit(basket);
    if (single.total - best >= SPLIT_WORTH) {
      offered++;
      assert.equal(split?.total, best);
      assert.deepEqual(split.bills.flatMap((b) => b.lines.map((l) => l.itemId)).sort(), basket.map((l) => l.itemId).sort());
    } else {
      if (best < single.total) refused++;
      assert.equal(split, undefined);
    }
  }
  assert.ok(offered > 10 && refused > 10, `${offered} offered, ${refused} refused`);
});

test('an item that costs less than the fee it removes is suggested', () => {
  const cmp = compare(STARTER);
  const tip = tipFor(STARTER, cmp.best!)!;
  assert.deepEqual([tip.kind, tip.itemId, tip.saves], ['free_delivery', 'salt', 13]);
  const after = compare(applyTip(STARTER, tip)).best!;
  assert.deepEqual([after.total, after.bills[0].delivery], [500, 0]);
});

test('no cheaper pack is suggested when it would bring the delivery fee back', () => {
  // Two 500 g packs keep the order on the free delivery line. One 1 kg pack is 5 cheaper but falls below it.
  const basket = [line('moong', 2), line('eggs'), line('salt')];
  const bill = billAt(basket, { ...bluegate, freeFrom: 225 });
  assert.deepEqual([bill.goods, bill.delivery], [225, 0]);
  const tip = tipFor(basket, { bills: [bill], total: bill.total });
  assert.equal(tip, undefined);
});

test('a suggestion always lowers the bill by at least what it promises', () => {
  const seen = { pack: 0, free_delivery: 0 };
  for (const basket of baskets(600, 12)) {
    const { best } = compare(basket);
    const tip = best && tipFor(basket, best);
    if (!tip) continue;
    seen[tip.kind]++;
    assert.ok(best.total - compare(applyTip(basket, tip)).best!.total >= tip.saves);
  }
  assert.ok(seen.pack > 0 && seen.free_delivery > 0, JSON.stringify(seen));
});

test('the largest basket stays exact', () => {
  const all = ITEMS.map((i) => line(i.id, MAX_QTY));
  const { single, split } = compare(all);
  assert.deepEqual([single!.total, split!.total], [26740, 24800]);
  assert.equal(addOne(all, 'milk')[0].qty, MAX_QTY);
  assert.equal(setQty(all, 'milk', 0).length, ITEMS.length - 1);
});

test('goal days: once from the saving, weekly from the faster pace, never past the goal', () => {
  const g = goalGain(50, seedGoal, 13250)!;
  assert.equal(g.once, 0.2);
  assert.ok(Math.abs(g.weekly - (53 - 13250 / (250 + 50 / 7))) < 1e-9);
  assert.equal(goalGain(5000, seedGoal, 1000)!.once, 4);
  assert.equal(goalGain(0, seedGoal, 1000), undefined);
  assert.equal(goalGain(50, seedGoal, 0), undefined);
});
