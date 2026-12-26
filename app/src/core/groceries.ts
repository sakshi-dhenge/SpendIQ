/**
 * Compares one basket across three made-up shops. Every shop and price here is invented for the
 * demo and none is based on a real service, so any screen using them must call them samples.
 */
import { dailyPlan, daysCloser } from './money.ts';
import { UNITS } from '../i18n/groceries.ts';
import type { Goal, Lang } from './types.ts';

export type Unit = 'g' | 'ml' | 'pc';
/** Pack size in grams, millilitres or pieces, then its price in whole rupees. */
export type Pack = readonly [size: number, price: number];
export type ShopId = 'peepal' | 'bluegate' | 'sunday';
export type Shop = { id: ShopId; name: string; fee: number; freeFrom: number; minOrder: number };

export type Item = {
  id: string;
  name: string;
  unit: Unit;
  /** What one tap adds. Every shop can make up exactly this much, so all three are priced on the same amount. */
  step: number;
  packs: Record<ShopId, readonly Pack[]>;
};

/** `anyPack` means the user agreed to other pack sizes, so each shop uses its cheapest mix. */
export type Line = { itemId: string; qty: number; anyPack?: boolean };

/** Each shop is good at something different: fresh food, home care, and staples in big packs. */
export const SHOPS: readonly Shop[] = [
  { id: 'peepal', name: 'Peepal Lane', fee: 35, freeFrom: 499, minOrder: 99 },
  { id: 'bluegate', name: 'Blue Gate', fee: 29, freeFrom: 599, minOrder: 149 },
  { id: 'sunday', name: 'Sunday Sack', fee: 49, freeFrom: 999, minOrder: 299 },
];

const item = (id: string, name: string, unit: Unit, step: number, peepal: Pack[], bluegate: Pack[], sunday: Pack[]): Item => ({
  id, name, unit, step, packs: { peepal, bluegate, sunday },
});

export const ITEMS: readonly Item[] = [
  item('milk', 'Milk', 'ml', 1000, [[500, 30], [1000, 58]], [[500, 33], [1000, 64]], [[1000, 68]]),
  item('bread', 'Bread', 'g', 400, [[400, 40]], [[400, 46]], [[400, 46]]),
  item('eggs', 'Eggs', 'pc', 6, [[6, 46], [12, 88]], [[6, 56], [30, 255]], [[6, 58], [12, 112]]),
  item('atta', 'Atta', 'g', 1000, [[1000, 64], [5000, 305]], [[1000, 58], [5000, 269]], [[1000, 50], [5000, 229]]),
  item('rice', 'Rice', 'g', 1000, [[1000, 82], [5000, 389]], [[1000, 76], [5000, 355]], [[1000, 64], [5000, 295]]),
  item('toor', 'Toor dal', 'g', 1000, [[500, 82], [1000, 158]], [[500, 84]], [[500, 74], [1000, 142]]),
  item('moong', 'Moong dal', 'g', 500, [[500, 78]], [[500, 72], [1000, 139]], [[500, 62], [1000, 116]]),
  item('oil', 'Sunflower oil', 'ml', 1000, [[1000, 162]], [[500, 73], [1000, 142]], [[1000, 148], [5000, 705]]),
  item('onion', 'Onions', 'g', 1000, [[1000, 36]], [[500, 24], [1000, 46]], [[1000, 46], [3000, 126]]),
  item('potato', 'Potatoes', 'g', 1000, [[1000, 30]], [[500, 20], [1000, 38]], [[1000, 38], [3000, 102]]),
  item('tomato', 'Tomatoes', 'g', 500, [[500, 18], [1000, 34]], [[500, 28]], [[500, 28], [1000, 52]]),
  item('banana', 'Bananas', 'pc', 6, [[6, 33], [12, 62]], [[6, 44]], [[6, 45]]),
  item('curd', 'Curd', 'g', 400, [[400, 35]], [[200, 22], [400, 42]], [[400, 44], [800, 84]]),
  item('paneer', 'Paneer', 'g', 200, [[200, 78]], [[200, 90], [400, 174]], [[200, 96]]),
  item('sugar', 'Sugar', 'g', 1000, [[1000, 54]], [[500, 26], [1000, 50]], [[1000, 43], [5000, 205]]),
  item('salt', 'Salt', 'g', 1000, [[1000, 22]], [[1000, 25]], [[1000, 24]]),
  item('tea', 'Tea', 'g', 250, [[250, 138]], [[250, 112], [500, 216]], [[250, 124], [500, 238]]),
  item('poha', 'Poha', 'g', 500, [[500, 40]], [[500, 36]], [[500, 29], [1000, 54]]),
  item('soap', 'Bath soap', 'pc', 2, [[1, 38], [4, 140]], [[2, 58], [4, 110]], [[1, 35], [4, 128]]),
  item('detergent', 'Detergent', 'g', 1000, [[500, 68], [1000, 130]], [[1000, 99]], [[1000, 112], [4000, 420]]),
];

export const STARTER: readonly Line[] = [
  { itemId: 'milk', qty: 2 }, { itemId: 'bread', qty: 1 }, { itemId: 'eggs', qty: 1 }, { itemId: 'atta', qty: 1 }, { itemId: 'toor', qty: 1 },
  { itemId: 'onion', qty: 1 }, { itemId: 'tomato', qty: 1 },
];

export const MAX_QTY = 20;
/** A second order means a second doorbell and more to track, so it has to earn at least this. */
export const SPLIT_WORTH = 50;

const ITEM = new Map(ITEMS.map((i) => [i.id, i]));
export const itemOf = (id: string): Item => {
  const found = ITEM.get(id);
  if (!found) throw new Error(`Unknown grocery item: ${id}`);
  return found;
};

export type Picked = { size: number; price: number; count: number };

/** The size closest to one tap: the largest pack that fits into it evenly. */
function plainPacks(i: Item, shop: ShopId, qty: number): Picked[] {
  const [size, price] = [...i.packs[shop]].filter(([s]) => i.step % s === 0).sort((a, b) => b[0] - a[0])[0];
  return [{ size, price, count: (i.step / size) * qty }];
}

/** The cheapest mix that makes exactly the same amount. A tie goes to fewer packs. */
function cheapestPacks(i: Item, shop: ShopId, qty: number): Picked[] {
  const packs = i.packs[shop];
  const need = i.step * qty;
  const best = new Map<number, { cost: number; count: number; pack: Pack }>();
  const unit = Math.min(...packs.map(([s]) => s));
  for (let n = unit; n <= need; n += unit) {
    for (const pack of packs) {
      const rest = n - pack[0];
      const before = rest === 0 ? { cost: 0, count: 0 } : best.get(rest);
      if (!before) continue;
      const next = { cost: before.cost + pack[1], count: before.count + 1, pack };
      const old = best.get(n);
      if (!old || next.cost < old.cost || (next.cost === old.cost && next.count < old.count)) best.set(n, next);
    }
  }
  const counts = new Map<Pack, number>();
  for (let n = need; n > 0; ) {
    const { pack } = best.get(n)!;
    counts.set(pack, (counts.get(pack) ?? 0) + 1);
    n -= pack[0];
  }
  return [...counts].map(([[size, price], count]) => ({ size, price, count })).sort((a, b) => b.size - a.size);
}

export type Priced = { itemId: string; amount: number; packs: Picked[]; cost: number };

export function priceLine(line: Line, shop: ShopId): Priced {
  const i = itemOf(line.itemId);
  const packs = line.anyPack ? cheapestPacks(i, shop, line.qty) : plainPacks(i, shop, line.qty);
  return { itemId: i.id, amount: i.step * line.qty, packs, cost: packs.reduce((n, p) => n + p.price * p.count, 0) };
}

export type Bill = {
  shop: Shop;
  lines: Priced[];
  goods: number;
  delivery: number;
  total: number;
  /** Rupees missing before this shop accepts the order. */
  shortBy: number;
  /** Rupees missing before delivery is free. */
  toFree: number;
};

function billFor(shop: Shop, lines: Priced[]): Bill {
  const goods = lines.reduce((n, l) => n + l.cost, 0);
  const delivery = goods === 0 || goods >= shop.freeFrom ? 0 : shop.fee;
  return { shop, lines, goods, delivery, total: goods + delivery, shortBy: Math.max(0, shop.minOrder - goods), toFree: Math.max(0, shop.freeFrom - goods) };
}

const wanted = (basket: readonly Line[]) => basket.filter((l) => l.qty > 0);

export const billAt = (basket: readonly Line[], shop: Shop): Bill => billFor(shop, wanted(basket).map((l) => priceLine(l, shop.id)));

/** One order, or two when splitting is worth it. */
export type Way = { bills: Bill[]; total: number };

const wayOf = (bills: Bill[]): Way => ({ bills, total: bills.reduce((n, b) => n + b.total, 0) });

/**
 * The cheapest way to divide the lines between two shops, for no more than `ceiling`. It walks the
 * items keeping the cheapest route to each pair of subtotals. Past a shop's last threshold more
 * spending changes no fee, so subtotals stop counting there and the work stays small.
 */
function splitBetween(a: Bill, b: Bill, ceiling: number): Way | undefined {
  const n = a.lines.length;
  const capA = Math.max(a.shop.minOrder, a.shop.freeFrom);
  const capB = Math.max(b.shop.minOrder, b.shop.freeFrom);
  const rest = new Array<number>(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) rest[i] = rest[i + 1] + Math.min(a.lines[i].cost, b.lines[i].cost);
  type State = { a: number; b: number; total: number; route: string };
  let states: State[] = [{ a: 0, b: 0, total: 0, route: '' }];
  for (let i = 0; i < n; i++) {
    const next = new Map<number, State>();
    const push = (s: State) => {
      if (s.total + rest[i + 1] > ceiling) return;
      const key = s.a * (capB + 1) + s.b;
      const old = next.get(key);
      if (!old || s.total < old.total) next.set(key, s);
    };
    for (const s of states) {
      const [x, y] = [a.lines[i].cost, b.lines[i].cost];
      push({ a: Math.min(capA, s.a + x), b: s.b, total: s.total + x, route: `${s.route}a` });
      push({ a: s.a, b: Math.min(capB, s.b + y), total: s.total + y, route: `${s.route}b` });
    }
    states = [...next.values()];
  }
  let best: Way | undefined;
  for (const s of states) {
    if (!s.a || !s.b || s.a < a.shop.minOrder || s.b < b.shop.minOrder) continue;
    const way = wayOf([billFor(a.shop, a.lines.filter((_, i) => s.route[i] === 'a')), billFor(b.shop, b.lines.filter((_, i) => s.route[i] === 'b'))]);
    if (way.total <= ceiling && (!best || way.total < best.total)) best = way;
  }
  return best;
}

export type Comparison = {
  /** Every shop in a fixed order, including any that won't deliver this basket. */
  bills: Bill[];
  /** Cheapest single shop that accepts the order. */
  single?: Bill;
  /** Only present when it beats `single` by SPLIT_WORTH after both delivery fees. */
  split?: Way;
  /** What to do: the split if there is one, otherwise the single shop. */
  best?: Way;
};

export function compare(basket: readonly Line[]): Comparison {
  const bills = SHOPS.map((s) => billAt(basket, s));
  const open = bills.filter((b) => b.goods > 0 && b.shortBy === 0);
  if (!open.length) return { bills };
  const single = open.reduce((x, y) => (y.total < x.total ? y : x));
  let split: Way | undefined;
  for (const [i, a] of open.entries())
    for (const b of open.slice(i + 1)) {
      const way = splitBetween(a, b, split ? split.total - 1 : single.total - SPLIT_WORTH);
      if (way) split = way;
    }
  return { bills, single, split, best: split ?? wayOf([single]) };
}

/** What choosing `way` saves against one shop, or against the next cheapest when none is given. */
export function savingAgainst(cmp: Comparison, usual?: ShopId): { shop: Shop; amount: number } | undefined {
  const { best } = cmp;
  if (!best) return undefined;
  const others = cmp.bills.filter((b) => b.shortBy === 0 && (best.bills.length > 1 || b.shop.id !== best.bills[0].shop.id));
  const against = others.find((b) => b.shop.id === usual) ?? others.sort((a, b) => a.total - b.total)[0];
  return against && { shop: against.shop, amount: against.total - best.total };
}

/** Days a saving brings the goal forward, once and as a weekly habit. Never more than the days left. */
export function goalGain(saving: number, goal: Goal, left: number) {
  if (saving <= 0 || left <= 0) return undefined;
  const plan = dailyPlan(goal);
  return { once: daysCloser(Math.min(saving, left), goal), weekly: left / plan - left / (plan + saving / 7) };
}

export type Tip = { saves: number; shop: Shop; itemId: string } & (
  | { kind: 'pack'; packs: Picked[] }
  | { kind: 'free_delivery'; cost: number }
);

/**
 * The single change that lowers the best bill most, without losing anything from the basket:
 * the same amount in cheaper packs, or one more item that costs less than the delivery fee it removes.
 */
export function tipFor(basket: readonly Line[], best: Way): Tip | undefined {
  const tips: Tip[] = [];
  for (const bill of best.bills) {
    for (const was of bill.lines) {
      const line = basket.find((l) => l.itemId === was.itemId)!;
      if (line.anyPack) continue;
      const now = priceLine({ ...line, anyPack: true }, bill.shop.id);
      const after = billFor(bill.shop, bill.lines.map((l) => (l === was ? now : l)));
      // A smaller subtotal can bring the fee back or fall under the minimum, so weigh the whole bill.
      if (after.shortBy === 0) tips.push({ kind: 'pack', saves: bill.total - after.total, shop: bill.shop, itemId: was.itemId, packs: now.packs });
    }
    if (!bill.delivery) continue;
    for (const i of ITEMS) {
      const line = basket.find((l) => l.itemId === i.id);
      // In a split, an item already bought at the other shop would have to move, so leave it out.
      if (line && (line.qty >= MAX_QTY || !bill.lines.some((l) => l.itemId === i.id))) continue;
      const cost = priceLine({ itemId: i.id, qty: (line?.qty ?? 0) + 1, anyPack: line?.anyPack }, bill.shop.id).cost - (bill.lines.find((l) => l.itemId === i.id)?.cost ?? 0);
      if (cost >= bill.toFree) tips.push({ kind: 'free_delivery', saves: bill.delivery - cost, shop: bill.shop, itemId: i.id, cost });
    }
  }
  // Taking a tip can change which shops win. Only offer one that still pays off once everything is compared again.
  return tips
    .filter((t) => t.saves > 0)
    .sort((a, b) => b.saves - a.saves)
    .find((t) => best.total - (compare(applyTip(basket, t)).best?.total ?? Infinity) >= t.saves);
}

export const applyTip = (basket: readonly Line[], tip: Tip): Line[] =>
  tip.kind === 'pack' ? basket.map((l) => (l.itemId === tip.itemId ? { ...l, anyPack: true } : l)) : addOne(basket, tip.itemId);

export const addOne = (basket: readonly Line[], itemId: string): Line[] => {
  const line = basket.find((l) => l.itemId === itemId);
  return line ? setQty(basket, itemId, line.qty + 1) : [...basket, { itemId, qty: 1 }];
};

/** Zero removes the item. */
export const setQty = (basket: readonly Line[], itemId: string, qty: number): Line[] =>
  basket.flatMap((l) => (l.itemId !== itemId ? [l] : qty > 0 ? [{ ...l, qty: Math.min(MAX_QTY, qty) }] : []));

/** Whole rupees for a kilo, a litre or one piece, so different pack sizes can be compared. */
export const unitPrice = (cost: number, amount: number, unit: Unit) => Math.round((cost * (unit === 'pc' ? 1 : 1000)) / amount);

export function amountText(amount: number, unit: Unit, lang: Lang) {
  const u = UNITS[lang];
  if (unit === 'pc') return `${amount} ${u.pc(amount)}`;
  return amount >= 1000 ? `${amount / 1000} ${unit === 'g' ? u.kg : u.l}` : `${amount} ${unit === 'g' ? u.g : u.ml}`;
}
export const packText = (packs: Picked[], unit: Unit, lang: Lang = 'en-IN') => packs.map((p) => `${p.count} × ${amountText(p.size, unit, lang)}`).join(' + ');
