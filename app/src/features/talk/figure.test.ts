import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Card } from '../../ai/agent/types.ts';
import { answer } from '../../core/ask.ts';
import { draw, type By, type Look } from '../../core/screen.ts';
import { DEMO_NOW, seedCategories as categories, seedGoal, seedSkips, seedSpends } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import { figureOf, piecesOf } from './figure.ts';

const NOW = new Date(DEMO_NOW);
const l = { categories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, goal: seedGoal };
const sum = (ns: number[]) => ns.reduce((n, x) => n + x, 0);
const figure = (look: Look, inside?: Look) => {
  const drawn = draw(look, l, NOW)!;
  return { drawn, f: figureOf({ id: 'c1', is: 'look', look, drawn, ...(inside && { inside: draw(inside, l, NOW)! }) } as Card, l, NOW, 'en-IN') };
};
const split = (by: By, budget?: string): Look => ({ as: 'split', by, of: { period: 'this_month', ...(budget && { budget }) } });

test('every picture adds up to the amount it is about', () => {
  for (const by of ['place', 'budget', 'day', 'weekday', 'hour'] as const) {
    const { drawn, f } = figure(split(by));
    assert.ok(f && drawn.as === 'split', by);
    const parts = f.is === 'bars' ? f.bars : f.is === 'columns' ? f.columns : [];
    assert.equal(sum(parts.map((x) => x.size)), drawn.amount, by);
    assert.equal(sum(parts.map((x) => x.ids.length)), drawn.count, by);
    if (f.is === 'bars') for (const b of f.bars) assert.equal(sum(b.pieces.map((p) => p.size)), b.size, b.title);
  }
});

test('days and weekdays keep their place, also the empty ones', () => {
  const days = figure(split('day')).f;
  const week = figure(split('weekday')).f;
  assert.ok(days?.is === 'columns' && week?.is === 'columns');
  assert.equal(days.columns.length, NOW.getDate());
  assert.deepEqual(week.columns.map((x) => x.short), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  assert.equal(days.columns[days.top].size, Math.max(...days.columns.map((x) => x.size)));
});

test('two months stand on one scale under names that say how far they go', () => {
  const { drawn, f } = figure({ as: 'versus', of: { period: 'this_month' }, than: 'last_month' });
  assert.ok(f?.is === 'pair' && drawn.as === 'versus');
  assert.deepEqual(f.sides.map((x) => x.size), drawn.slices.map((x) => x.amount));
  assert.equal(f.sides[0].name, `1–${drawn.till} Dec`);
  assert.ok(f.why.length);
});

test('a budget, the goal and what is free are one whole with named parts', () => {
  for (const route of [{ kind: 'category_left', categoryId: categories[0].id }, { kind: 'goal' }, { kind: 'left' }] as const) {
    const f = figureOf({ id: 'c1', is: 'answer', a: answer(route, l, NOW, 'hi-IN') }, l, NOW, 'hi-IN');
    assert.ok(f?.is === 'whole' && f.parts.length === 2 && f.parts.every((x) => x.size >= 0 && x.text.includes('₹')), route.kind);
  }
});

test('many small payments share the last piece of a bar', () => {
  const all = Array.from({ length: 60 }, (_, i) => [`p${i}`, 10 + i] as const);
  const size = new Map<string, number>(all);
  const pieces = piecesOf(all.map(([id]) => id), (id) => size.get(id)!);
  assert.equal(pieces.length, 24);
  assert.equal(sum(pieces.map((p) => p.size)), sum([...size.values()]));
});
