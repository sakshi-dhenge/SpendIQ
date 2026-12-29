import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Card } from '../../ai/agent/types.ts';
import { drawRepeats } from '../../brain/looks.ts';
import type { Ledger as Known } from '../../brain/now.ts';
import { answer, leavingNext, type AskAnswer } from '../../core/ask.ts';
import { dueDay, rupees } from '../../core/format.ts';
import { draw, type By, type Drawn, type Look } from '../../core/screen.ts';
import { DEMO_NOW, seedCategories as categories, seedGoal, seedProfile, seedSkips, seedSpends } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import type { Lang, Spend } from '../../core/types.ts';
import { pictureCopy } from '../../i18n/pictures.ts';
import { barTitle, figureOf, figuresOf, planOf, type Figure } from './figure.ts';

const NOW = new Date(DEMO_NOW);
const l = { categories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, goal: seedGoal, profile: seedProfile, wishes: [] };
const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
const sum = (ns: number[]) => ns.reduce((n, x) => n + x, 0);
const pictureOf = (drawn: Drawn, { ledger = l, now = NOW, lang = 'en-IN' as Lang, say = '', inside = undefined as Drawn | undefined } = {}) => figureOf({ id: 'c1', is: 'look', look: { as: 'odd' }, drawn, inside } as Card, ledger, now, lang, say);
const figure = (look: Look, { ledger = l, now = NOW, lang = 'en-IN' as Lang, say = '', inside = undefined as Look | undefined } = {}) => {
  const drawn = draw(look, ledger, now)!;
  return { drawn, f: pictureOf(drawn, { ledger, now, lang, say, inside: inside && draw(inside, ledger, now) }) };
};
const split = (by: By, budget?: string): Look => ({ as: 'split', by, of: { period: 'this_month', ...(budget && { budget }) } });
const MONTH = { period: 'this_month' } as const;
const PARTS = { inside: split('budget') };
const pay = (id: string, at: string, amount: number, categoryId = 'food'): Spend => ({ id, at, merchant: 'Swiggy', amount, categoryId, source: 'manual' });
const only = <K extends Figure['is']>(f: Figure | undefined, kind: K): Extract<Figure, { is: K }> => { assert.equal(f?.is, kind); return f as Extract<Figure, { is: K }>; };

test('every picture adds up to the amount it is about', () => {
  for (const by of ['place', 'budget', 'day', 'weekday', 'hour'] as const) {
    const { drawn, f } = figure(split(by));
    assert.ok(f && drawn.as === 'split', by);
    const parts = f.is === 'whole' ? f.lines.map((x, i) => ({ size: f.parts[i].size, ids: x.ids })) : f.is === 'columns' ? f.columns : f.is === 'days' ? f.days : [];
    assert.equal(sum(parts.map((x) => x.size)), drawn.amount, by);
    assert.equal(sum(parts.map((x) => x.ids.length)), drawn.count, by);
  }
});

test('days stand on a calendar, a week or less in columns, and both keep the empty ones', () => {
  const days = only(figure(split('day')).f, 'days');
  assert.equal(days.days.length, NOW.getDate());
  assert.equal(days.offset, 1, 'December 2026 begins on a Tuesday');
  assert.equal(days.days[days.top].size, Math.max(...days.days.map((x) => x.size)));
  assert.equal(only(figure({ as: 'split', by: 'day', of: { period: 'last_week' } }).f, 'columns').columns.length, 7);
  assert.deepEqual(only(figure(split('weekday')).f, 'columns').columns.map((x) => x.short), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  // A quarter of days has no room to stand side by side, so its largest days are rows.
  assert.equal(figure({ as: 'split', by: 'day', of: { period: 'this_month', span: { from: '2026-10-01', to: '2026-12-26' } } }).f?.is, 'rows');
});

test('the month climbs to its amount, and the gap is the one his sentence says', () => {
  for (const money of [MONTH, { ...MONTH, budget: 'food' }, { ...MONTH, names: ['Swiggy'] }]) {
    const { drawn, f } = figure({ as: 'total', of: money }, PARTS);
    const line = only(f, 'climb');
    assert.ok(drawn.as === 'total' && drawn.by !== undefined);
    assert.equal(line.now.at(-1), drawn.amount);
    assert.equal(line.ids.length, drawn.count);
    assert.equal(line.now.at(-1)! - line.before!.line[NOW.getDate()], drawn.by);
    assert.ok(line.before!.gap!.text.startsWith(rupees(Math.abs(drawn.by))));
    assert.equal(sum(line.each.map((x) => x.ids.length)), drawn.count);
    for (const all of [line.now, line.before!.line]) assert.ok(all.every((n, i) => !i || n >= all[i - 1]));
  }
});

test('a total goes with its sentence: the parts when it names the largest, and the month’s line when it compares', () => {
  const { drawn } = figure({ as: 'total', of: MONTH });
  const parts = draw(split('budget'), l, NOW)!;
  assert.ok(drawn.as === 'total' && parts.as === 'split');
  const [top] = parts.parts;
  assert.equal(only(pictureOf(drawn, { inside: parts, say: `You spent ${rupees(drawn.amount)}, and ${rupees(top.amount)} of it on food.` }), 'whole').parts[0].size, top.amount);
  assert.equal(pictureOf(drawn, { inside: parts, say: `${rupees(Math.abs(drawn.by!))} less than by 26 November. Food got ${rupees(top.amount)}.` })?.is, 'climb');
});

test('an old answer whose payments changed since never draws another amount', () => {
  const { drawn } = figure({ as: 'total', of: MONTH });
  const later = { ...l, spends: [...l.spends, pay('new', '2026-12-26T09:00:00', 700)] };
  assert.notEqual(pictureOf(drawn, { ledger: later })?.is, 'climb');
});

test('the likely end of the month is the amount he says, inside its lowest and highest', () => {
  const { drawn, f } = figure({ as: 'forecast', of: MONTH });
  const { ahead, now, amount } = only(f, 'climb');
  assert.ok(drawn.as === 'forecast' && ahead);
  assert.equal(ahead.middle, drawn.middle);
  assert.ok(ahead.low <= ahead.middle && ahead.middle <= ahead.high && now.at(-1) === amount);
  assert.ok(ahead.text.includes(rupees(drawn.middle)));
});

test('the steps lead from last month to this one, each from where the one before it ended', () => {
  for (const show of [undefined, 'times'] as const) {
    const { drawn, f } = figure({ as: 'versus', of: MONTH, than: 'last_month', show });
    const { steps, most } = only(f, 'steps');
    assert.ok(drawn.as === 'versus');
    const size = (i: 0 | 1) => (show ? drawn.slices[i].count : drawn.slices[i].amount);
    assert.deepEqual([steps[0].to, steps.at(-1)!.to], [size(1), size(0)]);
    steps.slice(1, -1).forEach((x, i) => { assert.equal(x.from, steps[i].to); assert.equal(x.is, x.to > x.from ? 'more' : 'less'); });
    assert.equal(steps.at(-2)!.to, steps.at(-1)!.to);
    assert.ok(steps.every((x) => x.to <= most && x.to >= 0));
    assert.equal(steps.at(-1)!.name, `1–${drawn.till} Dec`);
  }
});

test('two shops stand on one scale, and the larger one says by how much', () => {
  const { drawn, f } = figure({ as: 'versus', of: { ...MONTH, names: ['Swiggy'] }, than: { ...MONTH, names: ['Zomato'] } });
  const { sides, more } = only(f, 'pair');
  assert.ok(drawn.as === 'versus' && more);
  assert.deepEqual(sides.map((x) => x.size), drawn.slices.map((x) => x.amount));
  assert.equal(more.size, Math.abs(sides[0].size - sides[1].size));
  assert.equal(only(figure({ as: 'versus', of: { ...MONTH, names: ['Swiggy'] }, than: { ...MONTH, names: ['Nobody at all'] } }).f, 'pair').title, 'Only Swiggy');
});

test('months say what is usual, and this one how far it may still go', () => {
  const { drawn, f } = figure({ as: 'months', of: MONTH });
  const { columns, usual, most } = only(f, 'columns');
  assert.ok(drawn.as === 'months');
  assert.deepEqual(columns.map((x) => x.size), drawn.months.map((m) => m.amount));
  if (usual) assert.equal(usual.size, drawn.amount);
  const ahead = draw({ as: 'forecast', of: MONTH }, l, NOW);
  assert.ok(ahead?.as === 'forecast');
  assert.equal(columns.at(-1)!.soft, ahead.middle);
  assert.ok(columns.slice(0, -1).every((x) => x.soft === undefined) && columns.every((x) => (x.soft ?? 0) <= most));
});

test('this month is only said to be the highest so far', () => {
  const ledger = { ...l, spends: [...l.spends, pay('big', '2026-12-18T10:00:00', 100_000)] };
  assert.equal(only(figure({ as: 'months', of: MONTH }, { ledger }).f, 'columns').title, 'December is already the highest');
});

test('one very large day is cut, and the others keep their shape', () => {
  const spends = [pay('a', '2026-12-21T10:00:00', 100), pay('b', '2026-12-22T10:00:00', 200), pay('c', '2026-12-23T10:00:00', 40_000)];
  const { columns, top, most } = only(figure({ as: 'split', by: 'day', of: { period: 'this_week' } }, { ledger: { ...l, spends } }).f, 'columns');
  assert.equal(columns[top].size, 40_000);
  assert.equal(most, 400);
});

test('one payment is shown as itself, and none as nothing', () => {
  const one = { ...l, spends: [pay('a', '2026-12-21T10:00:00', 100)] };
  for (const by of ['budget', 'place'] as const) assert.deepEqual(figure(split(by), { ledger: one }).f, { is: 'payments', ids: ['a'] });
  assert.deepEqual(figure({ as: 'total', of: MONTH }, { ledger: one, ...PARTS }).f, { is: 'payments', ids: ['a'] });
  const none = { ...l, spends: [] };
  for (const look of [split('budget'), split('day'), split('weekday'), { as: 'total', of: MONTH }, { as: 'months', of: MONTH }, { as: 'forecast', of: MONTH }, { as: 'list', of: MONTH, order: 'latest' }] as Look[]) assert.equal(figure(look, { ledger: none, ...PARTS }).f, undefined, look.as);
});

test('what repeats stands on the weeks to come, in the order of its days', () => {
  const drawn = drawRepeats(l as unknown as Known, NOW);
  const f = only(pictureOf(drawn), 'coming');
  assert.ok(drawn.as === 'repeats');
  const near = drawn.list.filter((r) => r.on <= '2027-01-29');
  assert.ok(f.title.includes(rupees(sum(near.map((r) => r.amount)))) || f.title.startsWith('All of it'));
  assert.equal(f.lines.length, drawn.list.length);
  assert.equal(f.from, '2026-12-21');
  for (const [day, { line }] of Object.entries(f.on)) assert.equal(drawn.list.find((r) => r.key === f.lines[line].key)!.on, day);
  assert.deepEqual(Object.entries(f.on).filter(([, x]) => x.soon).map(([day]) => day), near.map((r) => r.on).filter((d) => d <= '2026-12-28'));
});

test('the bills he lists stand on the weeks to come, and past charges never do', () => {
  const next = leavingNext(l, NOW, 'en-IN');
  const line = (u: (typeof next)[number]) => `${u.merchant}, ${rupees(u.amount)}, ${dueDay(u.inDays, u.on, 'en-IN')}`;
  const a: AskAnswer = { headline: rupees(next[0].amount), after: `for ${next[0].merchant}`, fraction: 0, tone: 'plain', text: '', lines: next.slice(1, 5).map(line) };
  const card = (x: AskAnswer) => ({ id: 'c1', is: 'answer', a: x }) as Card;
  const f = only(figureOf(card(a), l, NOW, 'en-IN'), 'coming');
  assert.deepEqual(f.lines.map((x) => x.title), next.slice(0, 5).map((u) => u.merchant));
  assert.equal(f.told, undefined);
  assert.equal(only(figureOf(card(a), l, NOW, 'en-IN', a.lines!.join('\n')), 'coming').told, true);
  assert.equal(figureOf(card({ ...a, lines: next.slice(0, 3).map((u) => `${u.merchant}, ${rupees(u.amount)}, on 2 December`) }), l, NOW, 'en-IN'), undefined);
});

test('a pair says how many times as much only when that is nearly true', () => {
  const title = (more: number) => {
    const spends = [pay('a', '2026-12-20T12:00:00', more), { ...pay('b', '2026-12-21T12:00:00', 1000), merchant: 'Zomato' }];
    return only(figure({ as: 'versus', of: { ...MONTH, names: ['Swiggy'] }, than: { ...MONTH, names: ['Zomato'] } }, { ledger: { ...l, spends } }).f, 'pair').title;
  };
  assert.deepEqual([1260, 1500, 1800, 2030].map(title), ['Swiggy took the most', 'Swiggy took 1.5 times as much', 'Swiggy took the most', 'Swiggy took twice as much']);
});

test('the same money split twice is drawn once', () => {
  const cards = (['budget', 'place'] as const).map((by) => ({ id: by, is: 'look', look: split(by), drawn: draw(split(by), l, NOW)! }) as Card);
  const all = figuresOf(cards, l, NOW, 'en-IN', '');
  assert.equal(all.get('budget')?.is, 'whole');
  assert.equal(all.get('place'), undefined);
});

test('a budget, the goal and what is free are one whole with named parts', () => {
  for (const route of [{ kind: 'category_left', categoryId: categories[0].id }, { kind: 'goal' }, { kind: 'left' }] as const) for (const lang of LANGS) {
    const f = only(figureOf({ id: 'c1', is: 'answer', a: answer(route, l, NOW, lang) }, l, NOW, lang), 'bar');
    assert.ok(f.title && f.parts.length === 2 && f.parts.every((x) => x.size >= 0 && x.text.includes('₹')), route.kind);
  }
  assert.equal(barTitle([{ text: '', size: 1000, is: 'gone' }, { text: '', size: 250, is: 'over' }], 'en-IN'), '25% over the budget');
  assert.equal(barTitle([{ text: '', size: 1000, is: 'gone' }, { text: '', size: 0, is: 'low' }], 'en-IN'), 'Nothing is left');
});

test('a plan’s bars hold the whole price, whoever pays for it', () => {
  const want = { item: 'shoes', amount: 2000, categoryId: 'shopping', on: NOW };
  const plan = (x: object) => ({ want, steps: [], left: 0, short: 0, later: false, verdict: 'fits' as const, ...x });
  const move = { do: 'move' as const, from: 'travel', to: 'shopping', amount: 350, leaves: 450 };
  const holds = (p: NonNullable<ReturnType<typeof planOf>>) => assert.equal(p.own + sum(p.lent.map((x) => x.amount)) + Math.min(p.short, p.wants), p.wants);
  const lent = planOf(plan({ verdict: 'room', steps: [move] }), 4000)!;
  assert.deepEqual(lent, { spent: 2350, left: 1650, over: 0, wants: 2000, own: 1650, from: ['travel'], lent: [{ id: 'travel', amount: 350 }], stays: 0, short: 0 });
  // Once it is done the budget is larger by what was moved, and the card still says the same.
  assert.deepEqual(planOf(plan({ verdict: 'room', steps: [move] }), 4350, true), lent);
  const short = planOf(plan({ verdict: 'waits', short: 1200 }), 4000)!;
  const gone = planOf(plan({ verdict: 'waits', short: 2100 }), 4000)!;
  const room = planOf(plan({ left: 500 }), 4000)!;
  assert.deepEqual([short.spent, short.left, gone.spent, gone.left, gone.over, room.spent, room.left], [3200, 800, 4000, 0, 100, 1500, 2500]);
  [lent, short, gone, room].forEach(holds);
  assert.equal(planOf(plan({ verdict: 'first' }), 4000), undefined);
});

test('every title is in the language of the answer', () => {
  const looks: Look[] = [split('budget'), split('place'), split('day'), split('weekday'), split('hour'), { as: 'total', of: MONTH }, { as: 'forecast', of: MONTH }, { as: 'months', of: MONTH }, { as: 'versus', of: MONTH, than: 'last_month' }];
  for (const lang of ['hi-IN', 'mr-IN'] as const) for (const look of looks) {
    const f = figure(look, { lang, ...PARTS }).f;
    assert.ok(f && 'title' in f, look.as);
    assert.match(f.title, /[\u0900-\u097F]/);
  }
  assert.equal(pictureCopy['mr-IN'].topWeekday('शनिवार', false), 'सर्वात जास्त खर्च शनिवारी');
});

test('a picture of 1,600 payments is worked out in a few milliseconds', () => {
  const spends = Array.from({ length: 1600 }, (_, i): Spend => ({ ...l.spends[i % l.spends.length], id: `m${i}`, at: new Date(+NOW - i * 2.6 * 3_600_000).toISOString() }));
  const ledger = { ...l, spends };
  const looks: Look[] = [split('budget'), split('day'), { as: 'total', of: MONTH }, { as: 'months', of: MONTH }, { as: 'versus', of: MONTH, than: 'last_month' }];
  for (const look of looks) {
    const drawn = draw(look, ledger, NOW)!;
    pictureOf(drawn, { ledger });
    const took = Array.from({ length: 9 }, () => { const t = performance.now(); pictureOf(drawn, { ledger }); return performance.now() - t; }).sort((a, b) => a - b)[4];
    // Far above what it takes, so that a busy machine doesn't fail it.
    assert.ok(took < 40, `${look.as} took ${took.toFixed(1)} ms`);
  }
});
