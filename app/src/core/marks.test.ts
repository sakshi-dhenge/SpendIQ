import assert from 'node:assert/strict';
import { test } from 'node:test';
import { budgetOf, LISTED, MOST, paymentsOf, pictureOf, place, seat, together, type Box, type Group, type Names, type Picture, type Placed, type Tone } from './marks.ts';
import { draw, type By, type Look, type Money } from './screen.ts';
import { DEMO_NOW, seedCategories as categories, seedGoal, seedSkips, seedSpends } from './seed.ts';
import { earlierSpends } from './seedEarlier.ts';
import type { Spend } from './types.ts';

const NOW = new Date(DEMO_NOW);
const BOX: Box = { width: 334, height: 132, text: 14 };
const names: Names = { part: (p, by) => (by === 'day' ? String(Number(p.key.slice(8))) : p.name || p.kind || p.key), side: (_, which) => (which ? 'Nov' : 'Dec') };
const sum = (ns: number[]) => ns.reduce((n, x) => n + x, 0);
const idsIn = (p: { marks: { ids: string[] }[] }) => p.marks.flatMap((m) => m.ids);

/** Nothing leaves its room, touches another or is too thin to see. */
function tidy(p: Placed, box: Box, name: string) {
  assert.ok(p.marks.length <= MOST, name);
  assert.equal(new Set(idsIn(p)).size, idsIn(p).length, `${name}: twice`);
  for (const m of p.marks) assert.ok(m.x >= -0.01 && m.y >= -0.01 && m.x + m.w <= box.width + 0.01 && m.y + m.h <= box.height + 0.01 && m.w >= 2 && m.h > 0.4, `${name}: ${JSON.stringify(m)}`);
  p.marks.forEach((a, i) => p.marks.slice(i + 1).forEach((b) => assert.ok(a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01, `${name}: overlap`)));
  const words = p.labels.map((l) => [l.x, l.x + l.room]);
  words.forEach(([, end], i) => assert.ok(i === words.length - 1 || end <= words[i + 1][0] + 0.01, `${name}: names touch ${JSON.stringify(p.labels)}`));
  assert.ok(p.labels.every((l) => l.room >= 8 && l.x >= -0.01 && l.x + l.room <= box.width + 0.01), `${name}: ${JSON.stringify(p.labels)}`);
}

let made = 0;
const group = (key: string, sizes: number[], tone: Tone = 'rest', label = key): Group => ({ key, label, tone, marks: sizes.map((size) => ({ ids: [`m${made++}`], size })) });
const many = (n: number) => Array.from({ length: n }, (_, i) => 40 + ((i * 37) % 400));
const LONG = 'ओळख न पटलेली पेमेंट्स';

test('any lanes, groups and marks find room, in every arrangement and at every width', () => {
  const shapes: Record<string, () => Group[]> = {
    'one payment': () => [group('a', [300], 'answer')],
    'one group': () => [group('a', many(20), 'answer')],
    'three hundred': () => [group('a', many(300), 'answer')],
    'nine groups': () => Array.from({ length: 9 }, (_, i) => group(`Group ${i}`, many(9 - i), i ? 'rest' : 'answer')),
    'long names': () => [group('a', many(6), 'answer', LONG), group('b', many(1), 'near', LONG), group('c', many(12), 'rest', LONG)],
    'one huge': () => [group('a', [40000, 300, 200], 'answer'), group('b', many(9))],
    'an empty group': () => [group('a', [], 'answer'), group('b', many(3))],
    slivers: () => [group('a', [5000, ...Array(38).fill(1)], 'answer')],
    'thirty one': () => Array.from({ length: 31 }, (_, i) => group(String(i + 1), many(i % 3), i === 13 ? 'answer' : 'rest')),
  };
  for (const [name, groups] of Object.entries(shapes)) for (const how of ['beside', 'stacked', 'end_to_end'] as const) for (const width of [264, 304, 374]) for (const text of [14, 17]) for (const lanes of [1, 2, 3]) {
    const box = { width, height: 132, text };
    const own = Array.from({ length: lanes }, (_, i) => ({ key: String(i), ...(lanes > 1 && { label: 'सप्टें' }), groups: groups() }));
    const ids = own.flatMap((l) => l.groups.flatMap((g) => g.marks.flatMap((m) => m.ids)));
    const p = place({ how, lanes: own, rest: 'Everything else' }, box);
    tidy(p, box, `${name}, ${how}, ${lanes} at ${width}/${text}`);
    assert.equal(idsIn(p).length, ids.length, `${name}, ${how}: every payment is still there`);
  }
});

test('gaps come from one scale, and the picture starts where the words start', () => {
  const p = place({ how: 'beside', lanes: [{ key: 'all', groups: [group('Swiggy', many(6), 'answer'), group('Zomato', many(4), 'near'), group('Others', many(10))] }] }, BOX);
  assert.equal(p.marks[0].x, 0);
  p.marks.slice(1).forEach((m, i) => { const gap = m.x - p.marks[i].x - p.marks[i].w; assert.ok(m.tone === p.marks[i].tone ? gap <= 4 : gap >= 24, String(gap)); });
  assert.deepEqual(p.labels.map((l) => l.x), [0, 6, 10].map((n) => p.marks[n].x));
});

test('groups without room become one, and it is said so', () => {
  const nine = () => Array.from({ length: 9 }, (_, i) => group(`Group ${i}`, many(3), i ? 'rest' : 'answer'));
  const p = place({ how: 'beside', lanes: [{ key: 'all', groups: nine() }], rest: 'The rest' }, BOX);
  assert.ok(p.labels.length < 9 && p.labels.length > 2);
  assert.equal(p.labels.at(-1)?.text, 'The rest');
  assert.equal(place({ how: 'stacked', lanes: [{ key: 'all', groups: nine() }] }, BOX).marks.length, 27);
});

test('sizes are true: twice the money is twice as long, and what is cut shows it', () => {
  const [a, b] = place({ how: 'beside', lanes: [{ key: 'all', groups: [group('a', [200, 400], 'answer')] }] }, BOX).marks;
  assert.equal(b.h, a.h * 2);
  assert.equal(place({ how: 'beside', lanes: [{ key: 'all', groups: [group('a', [1, 1, 1], 'answer')] }] }, BOX).height, 44);
  const two = place({ how: 'end_to_end', lanes: [{ key: '0', groups: [group('a', [300, 300], 'answer')] }, { key: '1', groups: [group('a', [300])] }] }, BOX).marks;
  assert.ok(Math.abs(two[0].w - two[2].w) < 0.01);
  const rent = place({ how: 'beside', lanes: [{ key: 'all', groups: [group('a', [40000, 500, 400, 300, 200, 100], 'answer')] }] }, BOX).marks;
  assert.deepEqual(rent.map((m) => !!m.cut), [true, false, false, false, false, false]);
  assert.ok(rent[1].h > 10 && Math.abs(rent[1].h / rent[5].h - 5) < 0.01);
});

const month = { categories, spends: [...earlierSpends, ...seedSpends], goal: seedGoal, skips: seedSkips };
const food: Money = { period: 'this_month', budget: 'food' };
const all: Money = { period: 'this_month' };
const pay = (id: string, amount: number, day = 5): Spend => ({ id, at: `2026-12-${String(day).padStart(2, '0')}T20:00:00`, merchant: 'Swiggy', categoryId: 'food', amount, source: 'sms' });
const see = (look: Look, l = month) => { const d = draw(look, l, NOW)!; return pictureOf(d, l, NOW, names); };
const LOOKS: Look[] = [food, all].flatMap((of): Look[] => [
  { as: 'total', of }, { as: 'versus', of, than: 'last_month' }, { as: 'list', of, order: 'largest' },
  ...(['budget', 'place', 'day', 'weekday', 'hour'] as By[]).map((by): Look => ({ as: 'split', of, by })),
]);
const lit = (p: Picture) => p.lanes.flatMap((l) => l.groups.filter((g) => g.tone === 'answer').flatMap((g) => g.marks));

test('every kind of answer has a picture with all of its payments, and an empty one has none', () => {
  for (const look of LOOKS) {
    const name = JSON.stringify(look);
    const p = see(look)!;
    const placed = place(p, BOX);
    tidy(placed, BOX, name);
    const first = p.lanes[0].groups.flatMap((g) => g.marks.flatMap((m) => m.ids));
    assert.deepEqual([...first].sort(), [...paymentsOf('of' in look && look.of ? look.of : all, month, NOW)].sort(), name);
    assert.equal(idsIn(placed).length, sum(p.lanes.map((l) => sum(l.groups.map((g) => g.marks.length)))), name);
    assert.ok(lit(p).length, name);
    assert.equal(see(look, { ...month, spends: [] }), undefined, name);
    assert.equal(place(see(look, { ...month, spends: [pay('a', 300)] })!, BOX).marks.length, 1, name);
  }
});

test('the answer is what is in colour', () => {
  assert.deepEqual(see({ as: 'split', of: food, by: 'place' })!.lanes[0].groups.map((g) => [g.label, g.tone, g.marks.length]).slice(0, 2), [['Swiggy', 'answer', 6], ['Zomato', 'near', 4]]);
  const days = see({ as: 'split', of: food, by: 'weekday' })!;
  assert.deepEqual(days.lanes[0].groups.map((g) => g.key), ['1', '2', '3', '4', '5', '6', '0']);
  assert.equal(sum(lit(days).map((m) => m.size)), 1850);
  const why = see({ as: 'versus', of: food, than: 'last_month' })!;
  assert.deepEqual(why.lanes.map((l) => [l.label, l.groups[0].label, l.groups[0].marks.length]), [['Dec', 'eating_out', 10], ['Nov', 'eating_out', 3]]);
  assert.equal(lit(see({ as: 'list', of: food, order: 'largest' })!).length, LISTED);
  assert.equal(budgetOf(draw({ as: 'total', of: food }, month, NOW)!, see({ as: 'total', of: food })!, month), 'food');
  assert.equal(budgetOf(draw({ as: 'total', of: all }, month, NOW)!, see({ as: 'total', of: all })!, month), undefined);
});

test('any two slices stand on one scale, and a count draws every payment the same', () => {
  const two = see({ as: 'versus', of: { ...all, names: ['Swiggy'] }, than: { ...all, names: ['Zomato'] } })!;
  assert.deepEqual(two.lanes.map((l) => l.groups.map((g) => [g.tone, g.marks.length])), [[['answer', 6]], [['rest', 4]]]);
  tidy(place(two, BOX), BOX, 'two shops');
  const times = see({ as: 'split', of: food, by: 'weekday', show: 'times' })!;
  assert.ok(times.lanes[0].groups.every((g) => g.marks.every((m) => m.size === 1)));
});

test('a payment keeps its block from one picture to the next', () => {
  const was: string[][] = Array.from({ length: MOST }, () => []);
  const split = see({ as: 'split', of: food, by: 'place' })!;
  const first = place(together(split, paymentsOf(food, month, NOW)), BOX).marks;
  assert.deepEqual(first.flatMap((m) => m.ids), paymentsOf(food, month, NOW));
  const seats = seat(first, was);
  assert.ok(seats.every((s, i) => !i || s > seats[i - 1]), 'they come from left to right');
  first.forEach((m, i) => { was[seats[i]] = m.ids; });
  const next = place(see({ as: 'versus', of: food, than: 'last_month' })!, BOX).marks;
  const then = seat(next, was);
  assert.equal(new Set(then).size, then.length);
  next.forEach((m, i) => { if (!m.soft) assert.ok(was[then[i]].some((id) => m.ids.includes(id))); });
});

test('two amounts that would be written over each other leave the larger one', () => {
  const marks = [9000, 8000, ...Array<number>(18).fill(100)].map((size, i) => ({ ids: [String(i)], size }));
  const placed = place({ how: 'beside', lanes: [{ key: 'all', groups: [{ key: 'all', label: '', tone: 'answer', marks }] }] }, BOX);
  assert.deepEqual(placed.marks.filter((m) => m.written).map((m) => m.size), [9000]);
  assert.equal(placed.marks.filter((m) => m.cut).length, 2);
});
