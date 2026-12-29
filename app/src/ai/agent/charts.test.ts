import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEMO_NOW, seedCategories as categories, seedSpends } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import { draw, type Look, type Money } from '../../core/screen.ts';
import type { Lang, Spend } from '../../core/types.ts';
import type { Chart } from '../../features/talk/chart.ts';
import { changedTo, shownOf, type Figure } from '../../features/talk/figure.ts';
import { FORM_NAMES, FORMS, formLines, readSpec, type Spec } from './charts.ts';
import type { World } from './context.ts';
import { saidInLetters } from './letters.ts';
import { picturesFor } from './pictures.ts';
import { argsProblem, mended } from './tools.ts';
import type { Card, Turn } from './types.ts';
import { shownAgain, wishIn } from './wishes.ts';

const NOW = new Date(DEMO_NOW);
const world = (spends: Spend[] = [...earlierSpends, ...seedSpends]) => ({ categories, spends, skips: [], goal: { name: '', target: 0, startedOn: '', planDays: 0, picture: '' } }) as unknown as World;
const l = world();
const MONTH: Money = { period: 'this_month' };
const FOOD: Money = { ...MONTH, budget: 'food' };
const cardOf = (look: Look, spec?: Spec, w = l): Card => ({ id: 'c1', is: 'look', look, drawn: draw(look, w, NOW)!, ...(spec && { draw: spec }) });
const shown = (look: Look, spec?: Spec, w = l, lang: Lang = 'en-IN') => shownOf([cardOf(look, spec, w)], w, NOW, lang, '').get('c1');
const sum = (ns: number[]) => ns.reduce((n, x) => n + x, 0);
const total = (of: Money, w = l) => { const d = draw({ as: 'total', of }, w, NOW); return d?.as === 'total' ? d.amount : 0; };
/** What a picture adds up to, where it holds one whole. */
function adds(f: Figure | Chart): number | undefined {
  if (f.is === 'bars') return f.sides ? undefined : sum(f.bars.map((b) => b.size));
  if (f.is === 'pie') return sum(f.slices.map((x) => x.size));
  if (f.is === 'table') return f.rows.find((r) => r.foot)!.cells.length === f.heads.length && f.heads.length === 2 ? f.rows.find((r) => r.foot)!.cells[0].size : undefined;
  if (f.is === 'whole') return sum(f.parts.map((x) => x.size));
  if (f.is === 'days') return sum(f.days.map((x) => x.size));
  return f.is === 'climb' ? f.now.at(-1) : undefined;
}

test('every way to see one month’s money adds up to the same amount, and each opens its own payments', () => {
  for (const [look, of] of [[{ as: 'split', of: MONTH, by: 'budget' }, MONTH], [{ as: 'split', of: MONTH, by: 'place' }, MONTH], [{ as: 'split', of: FOOD, by: 'day' }, FOOD], [{ as: 'split', of: FOOD, by: 'weekday' }, FOOD]] as [Look, Money][]) {
    const card = cardOf(look);
    const s = shown(look)!;
    assert.ok(s.ways.length >= 3 && s.ways.length <= 4, `${look.as}: ${s.ways.map((w) => w.key)}`);
    assert.ok(s.ways.some((w) => w.key === s.way));
    for (const { key } of s.ways) {
      const to = shownOf([changedTo(card, key, l, NOW, 'en-IN', '')], l, NOW, 'en-IN', '').get('c1')!;
      assert.equal(to.way, key);
      assert.deepEqual(to.ways.map((w) => w.key), s.ways.map((w) => w.key), 'the choices stay where they were');
      const all = adds(to.figure);
      if (all !== undefined && !key.includes('month')) assert.equal(all, total(of), key);
      if (to.figure.is === 'bars') for (const b of to.figure.bars) assert.equal(sum(b.ids.map((id) => l.spends.find((x) => x.id === id)!.amount)), b.size);
    }
  }
});

test('month on month is bars, its pieces add up, and only the month that isn’t over may still grow', () => {
  const look: Look = { as: 'months', of: FOOD };
  const f = shown(look, { as: 'bars', by: 'month' })!.figure;
  assert.ok(f.is === 'bars' && !f.lie);
  assert.deepEqual(f.bars.map((b) => b.size), [3300, 5020, 5160]);
  assert.ok(f.bars.slice(0, -1).every((b) => b.soft === undefined) && f.bars.at(-1)!.soft! > 5160);
  const split = shown(look, { as: 'bars', by: 'month', split: 'place' })!.figure;
  assert.ok(split.is === 'bars' && split.bars.every((b) => sum(b.pieces!.map((p) => p.size)) === b.size));
  const table = shown({ as: 'months', of: MONTH }, { as: 'table', by: 'budget', split: 'month' })!.figure;
  assert.ok(table.is === 'table');
  for (const r of table.rows) assert.equal(sum(r.cells.slice(0, -1).map((c) => c.size)), r.cells.at(-1)!.size, r.name);
});

test('two shops share one scale, and the month before stands beside this one up to the same day', () => {
  const two = shown({ as: 'versus', of: { ...MONTH, names: ['Swiggy'] }, than: { ...MONTH, names: ['Zomato'] } })!;
  assert.equal(two.figure.is, 'pair');
  assert.ok(!two.ways.some((w) => w.form === 'steps' || w.form === 'pie'));
  const v = shown({ as: 'versus', of: FOOD, than: 'last_month' }, { as: 'bars', by: 'place', against: 'last_month' })!.figure;
  assert.ok(v.is === 'bars' && v.sides?.length === 2 && v.lie);
  assert.equal(sum(v.bars.map((b) => b.size)), 5160);
  assert.equal(sum(v.bars.map((b) => b.before!)), 4330);
});

test('two things over the months are named by the larger one, and a month that isn’t over stays open', () => {
  const pair: Look = { as: 'versus', of: { ...MONTH, names: ['Zomato'] }, than: { ...MONTH, names: ['Swiggy'] } };
  for (const as of ['bars', 'line'] as const) assert.match((shown(pair, { as, by: 'month' })!.figure as Chart).title, /Swiggy/);
  const line = (of: Money, by: 'month' | 'day') => { const f = shown({ as: 'months', of }, { as: 'line', by, split: 'place' })!.figure; return f.is === 'lines' ? f.open : 'no lines'; };
  assert.equal(line(FOOD, 'month'), true);
  assert.equal(line(FOOD, 'day'), undefined);
});

test('a picture is of the money it was asked about and of nothing else, in every form', () => {
  const idsIn = (x: unknown): string[] => (Array.isArray(x) ? x.flatMap(idsIn) : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => (k === 'ids' ? (v as string[]) : idsIn(v))) : []);
  const OUT: Money = { ...MONTH, names: ['eating out'] };
  for (const money of [OUT, FOOD, { ...MONTH, names: ['Swiggy'] }] as Money[]) {
    const own = new Set(['this_month', 'last_month'].flatMap((period) => { const d = draw({ as: 'list', of: { ...money, period: period as 'this_month' }, order: 'latest' }, l, NOW); return d?.as === 'list' ? d.ids : []; }));
    const october = (id: string) => l.spends.find((s) => s.id === id)!.at.startsWith('2026-10');
    for (const look of [{ as: 'total', of: money }, { as: 'split', of: money, by: 'weekday' }, { as: 'split', of: money, by: 'place' }, { as: 'months', of: money }, { as: 'versus', of: money, than: 'last_month' }] as Look[]) for (const as of FORM_NAMES) for (const by of [undefined, ...FORMS[as].by]) {
      const s = shown(look, { as, ...(by && { by }) });
      assert.ok(idsIn(s?.figure).every((id) => own.has(id) || october(id)), `${money.names ?? money.budget} ${look.as} ${as} ${by}`);
    }
  }
  const day = shown({ as: 'split', of: OUT, by: 'weekday' }, { as: 'bars', by: 'weekday' })!.figure;
  assert.ok(day.is === 'bars' && day.bars[day.mark].size === 1100 && day.bars[day.mark].key === '5');
});

test('two places are one bar each, whichever form was asked for, and one result is drawn once', () => {
  const pair: Look = { as: 'versus', of: { ...MONTH, names: ['Swiggy'] }, than: { ...MONTH, names: ['Zomato'] } };
  for (const as of ['bars', 'parts', 'pie', 'calendar', 'list', 'steps'] as const) {
    const f: Figure | Chart = shown(pair, { as, ...(as !== 'steps' && as !== 'list' && as !== 'calendar' && { by: 'place' as const }) })!.figure;
    assert.ok(f.is === 'pair', `${as}: ${f.is}`);
    assert.deepEqual(f.sides.map((x) => [x.name, x.size]), [['Swiggy', 1831], ['Zomato', 900]]);
  }
  const table = shown(pair, { as: 'table', by: 'place' })!.figure;
  assert.ok(table.is === 'table' && table.rows.every((r) => r.cells.every((x) => x.size > 0)));
  const left = (id: string): Card => ({ id, is: 'answer', a: { headline: '', bar: [{ is: 'gone', size: 5160, text: '₹5,160 spent' }, { is: 'left', size: 840, text: '₹840 left' }] }, draw: { as: 'bars', by: 'budget' } }) as unknown as Card;
  const on = (say: string) => [...shownOf([left('a'), left('b')], l, NOW, 'en-IN', say).values()].map((x) => x?.figure.is);
  assert.deepEqual(on('Food has **₹840** left.'), ['bars', undefined]);
  assert.deepEqual(on('Food has taken **₹5,160**.'), ['bar', undefined]);
});

test('a picture of other money than the sentence gives way to the one that has it', () => {
  const card = (id: string, look: Look): Card => ({ ...cardOf(look), id });
  const [all, out] = [card('c1', { as: 'split', of: MONTH, by: 'weekday' }), card('c2', { as: 'split', of: { ...MONTH, names: ['eating out'] }, by: 'weekday' })];
  const ran = [{ card: all, text: 'Saturday ₹4,270. Friday ₹2,970.' }, { card: out, text: 'Friday ₹1,100. Saturday ₹519.' }];
  const ids = (say: string, chosen = [all]) => picturesFor(say, chosen, ran, undefined, true).map((c) => c.id);
  assert.deepEqual(ids('Eating out is highest on Fridays, **₹1,100**.'), ['c2']);
  assert.deepEqual(ids('Saturdays cost the most, **₹4,270**.'), ['c1']);
  assert.deepEqual(ids('Saturdays cost the most.'), ['c1']);
  assert.deepEqual(ids('Your goal needs ₹31,000 more.'), []);
});

test('an answer in Hinglish has its picture in Hinglish', () => {
  const s = saidInLetters(shown({ as: 'split', of: MONTH, by: 'budget' }, { as: 'pie' }, l, 'hi-IN')!.figure, 'hi-IN');
  assert.ok(s.is === 'pie' && s.slices[0].name === 'Khana' && !/[\u0900-\u097f]/.test(s.title + s.slices.map((x) => x.name).join('')));
});

test('one giant one is cut, many become everything else, and too little to draw is left out', () => {
  const pay = (id: string, day: number, merchant: string, amount: number): Spend => ({ id, at: `2026-12-${String(day).padStart(2, '0')}T10:00:00`, merchant, amount, categoryId: 'food', source: 'manual' });
  const many = world(Array.from({ length: 14 }, (_, i) => pay(`m${i}`, i + 1, `Shop number ${String.fromCharCode(65 + i)}`, 100 + i)));
  const f = shown({ as: 'split', of: MONTH, by: 'place' }, { as: 'bars', by: 'place' }, many)!.figure;
  assert.ok(f.is === 'bars' && f.bars.length === 6 && f.bars.at(-1)!.rest && !f.bars[f.mark].rest);
  assert.equal(sum(f.bars.map((b) => b.size)), total(MONTH, many));
  const top = shown({ as: 'split', of: MONTH, by: 'place' }, { as: 'bars', by: 'place', top: 3 }, many)!.figure;
  assert.ok(top.is === 'bars' && top.bars.length === 4);
  // Fourteen shops together are more than half. The largest one isn't.
  assert.ok(!/half/.test(f.title), f.title);
  const giant = shown({ as: 'split', of: MONTH, by: 'place' }, { as: 'bars', by: 'place' }, world([pay('a', 1, 'Aa', 100), pay('b', 2, 'Bb', 200), pay('c', 3, 'Cc', 40_000)]))!.figure;
  assert.ok(giant.is === 'bars' && giant.most < 40_000);
  assert.equal(shown({ as: 'split', of: MONTH, by: 'budget' }, { as: 'pie' }, world([])), undefined);
});

test('a chart that can’t be drawn becomes the next best one, never other months, and none is none', () => {
  const calendar = shown({ as: 'split', of: FOOD, by: 'place' }, { as: 'steps' })!;
  assert.equal(calendar.figure.is, 'steps');
  const one = shown({ as: 'split', of: { ...MONTH, names: ['Swiggy'] }, by: 'place' }, { as: 'pie' })!;
  assert.notEqual(one.figure.is, 'pie');
  assert.ok(!/month/.test(one.way!));
  assert.equal(shown({ as: 'total', of: MONTH }, { as: 'none' }), undefined);
  // An answer whose payments changed since keeps no chart that says something else.
  const old = cardOf({ as: 'split', of: FOOD, by: 'place' }, { as: 'bars', by: 'place' });
  const later = world([...l.spends, { id: 'new', categoryId: 'food', merchant: 'Swiggy', amount: 999, at: '2026-12-20T09:00:00', source: 'manual' as const }]);
  assert.notEqual(shownOf([old], later, NOW, 'en-IN', '').get('c1')?.figure.is, 'bars');
});

test('the model’s spec is put right or left out, and never costs a round', () => {
  assert.deepEqual(readSpec({ as: 'bar', by: 'category', top: 5 }), { as: 'bars', by: 'budget', top: 5 });
  assert.deepEqual(readSpec({ as: 'table', by: 'budgets', across: 'months', size: 3 }), { as: 'table', by: 'budget', split: 'month' });
  assert.deepEqual(readSpec({ as: 'calendar', by: 'month' }), { as: 'calendar' });
  for (const bad of [undefined, null, 'bars', [], {}, { as: 'radar' }]) assert.equal(readSpec(bad), undefined);
  for (const bad of ['bars', { as: 'radar' }, { as: 'bars', by: 'colour', top: 900, measure: 'median' }, 7]) {
    assert.equal(argsProblem('answer', mended('answer', { say: 'Food took ₹5,160.', show: ['c1'], draw: bad })), undefined, JSON.stringify(bad));
  }
  for (const form of FORM_NAMES) for (const by of [undefined, ...FORMS[form].by]) assert.equal(argsProblem('answer', { say: 'x', show: [], draw: { as: form, ...(by && { by }) } }), undefined);
  assert.ok(FORM_NAMES.every((form) => formLines().includes(`${form}: `)));
});

const ASKED: [string, string][] = [
  ['and how much spent month on month on food', 'months food bars.month'], ['swiggy har mahine kitna', 'months Swiggy bars.month'], ['खाने पर हर महीने कितना खर्च हुआ?', 'months food bars.month'], ['खाण्यावर दर महिन्याला किती खर्च झाला?', 'months food bars.month'],
  ['Which days did I order food this month?', 'split food calendar.day'], ['kaunse din zyada kharch hota hai', 'split  bars.weekday'], ['week by week spending', 'total  bars.week'], ['top 5 shops', 'split  bars.place'],
  ['kis time pe zyada kharch hota hai', 'split  bars.hour'], ['mahine ke end tak kitna kharch hoga', 'forecast  line.day'], ['kyun badha kharch', 'versus  steps'], ['table mein dikhao', 'split  table'], ['How much is left for food? Just the number.', '  none'],
  ['how much did I spend on food each day this month', 'split food calendar.day'], ['roz kitna kharch hua is mahine', 'split  calendar.day'], ['this month against last month by weekday', 'versus  bars.weekday.last'], ['is mahine vs pichhle mahine by weekday', 'versus  bars.weekday.last'],
  ['food and groceries month by month', 'versus food/groceries bars.month'], ['Zomato vs Swiggy month by month', 'versus Zomato/Swiggy bars.month'],
  ['Which day of the week do I spend most on eating out?', 'split eating out bars.weekday'], ['बाहर खाने पर हर महीने कितना खर्च', 'months बाहर खाने bars.month'],
  // One month back is no row of months, and what a day may cost or comes to is one amount.
  ['pichhle mahine kitna kharch hua', ''], ['How much can I spend each day this month?', ''], ['how much do I spend each day on average', ''],
  // Bills, saving and sums sound alike and are other questions.
  ['How much is going out every month for music and cloud storage together', ''], ['मेरे कौन कौन से पैसे हर महीने अपने आप कटते हैं', ''], ['हर महीने कितना अलग रखूँ', ''], ['14 टक्के, 12 महिने', ''], ['How much can I spend by month end?', ''], ['If I stop Netflix every month, how soon is Goa?', ''], ['Good morning', ''],
];
test('how they want to see it is read from their own words', () => {
  const said = (q: string) => { const w = wishIn(q, undefined, l, NOW); const of = w?.look && 'of' in w.look ? w.look.of : undefined; const than = w?.look?.as === 'versus' && typeof w.look.than === 'object' ? `/${w.look.than.budget ?? w.look.than.names?.join()}` : ''; return w ? `${w.look?.as ?? ''} ${of?.budget ?? of?.names?.join() ?? ''}${than} ${[w.draw.as, w.draw.by, w.look?.as === 'versus' && w.draw.by && w.draw.against && 'last'].filter(Boolean).join('.')}` : ''; };
  assert.deepEqual(ASKED.map(([q]) => [q, said(q)]), ASKED);
});

test('the same money is shown another way when that is all they ask', () => {
  const turn = { id: 't', at: DEMO_NOW, heard: 'x', lang: 'en-IN', say: 'x', by: 'phone', cards: [cardOf({ as: 'months', of: FOOD }, { as: 'bars', by: 'month' })] } as unknown as Turn;
  const to = (q: string) => { const w = shownAgain(q, turn, l, NOW); return w && [w.look?.as, w.draw.as, w.draw.by, w.draw.top, (w.look as { of: Money }).of.budget].join(' '); };
  assert.equal(to('as a table'), 'months table month  food');
  assert.equal(to('pie chart dikhao'), 'split pie place  food');
  assert.equal(to('Show it by weekday.'), 'split bars weekday  food');
  assert.equal(to('last six months instead'), 'months bars month 6 food');
  assert.equal(to('टेबल में दिखाओ'), 'months table month  food');
  for (const q of ['groceries by month', 'how much on Zomato as a table', 'thanks', 'and last month?']) assert.equal(to(q), undefined, q);
});
