import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { bookOf } from '../../core/book.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import type { Ledger } from '../now.ts';
import { candidates, edition, offerFor, readPicks } from './editor.ts';
import type { RecapAsk } from './wire.ts';
import { moreFacts } from './facts.ts';
import { recapOf, type Page } from './index.ts';

const sample: Ledger = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile, told: seedTold };
const now = new Date(DEMO_NOW);
const r = recapOf(sample, now, 0)!;
const ask: RecapAsk = { facts: offerFor(r) };
const id = (p: Page) => p.is === 'feature' ? p.fact.id : p.is;

test('the four invented months differ from each other and from their own November, without AI', () => {
  const months = new Set<string>();
  for (const name of ['sample', 'student', 'family', 'emis']) {
    const ledger = name === 'sample' ? sample : JSON.parse(JSON.parse(readFileSync(new URL(`../../../public/people/${name}.json`, import.meta.url), 'utf8')).spendiq).state;
    const list = (back: number) => {
      const raw = recapOf(ledger, now, back)!;
      const pages = edition(raw).pages;
      assert.equal(pages[0], raw.pages[0]);
      assert.equal(pages.at(-1), raw.pages.at(-1));
      assert.ok(pages.length >= 7 && pages.length <= 10);
      assert.equal(new Set(pages.map(id)).size, pages.length);
      for (const fact of offerFor(raw)) assert.doesNotMatch(JSON.stringify(fact), /undefined|NaN|@|!|\d{6}|Swiggy|Metro/);
      return pages.map(id).join(',');
    };
    const december = list(0);
    assert.notEqual(december, list(1));
    months.add(december);
  }
  assert.equal(months.size, 4);
});

test('only recognised places contribute, gaps are whole days, time-free statements never count as morning or night', () => {
  const rows = bookOf(['Swiggy', 'Zomato', 'Uber', 'Uber', 'Uber', 'Uber', 'Zepto', 'Zepto', 'Fatima Demowala', 'Smilecraft Dental Clinic', 'Unknown'].map((merchant, i) => ({
    merchant, source: 'statement' as const, id: String(i), at: `2026-12-${i === 0 ? '01' : '08'}T12:00:00`, categoryId: 'food', amount: i < 8 ? 100 : 500,
  }))).rows;
  const facts = moreFacts(rows.reverse(), 26);
  const get = (id: string) => facts.find(f => f.id === id);
  assert.deepEqual(get('gap'), { id: 'gap', days: 6, from: 2, to: 7, weight: 62 });
  assert.deepEqual(get('journeys'), { id: 'journeys', count: 4, spent: 400, weight: 75.5 });
  assert.equal(get('clock'), undefined);
  assert.equal(get('repeat')?.id, 'repeat');
  assert.equal(get('busy')?.id, 'busy');
  const busy = get('busy');
  assert.ok(busy?.id === 'busy' && busy.count === 7 && busy.places === 3);
});

test('the editor chooses among the pages the phone offered, in its order, and too few change nothing', () => {
  const pages = ask.facts.map((f) => f.id).filter((x) => x !== 'goal' && x !== 'veto').slice(0, 5).reverse();
  assert.equal(ask.facts.length, candidates(r).length);
  const picks = readPicks(ask, { pages: [...pages, pages[0], 'invented'] });
  assert.deepEqual(picks, pages);
  assert.deepEqual(edition(r, picks).pages.slice(1, -1).map(id), pages);
  assert.deepEqual(edition(r, ['goal', ...pages, 'veto']).pages.slice(1, -1).map(id), [...pages, 'veto', 'goal'], 'the goal closes the month');
  for (const reply of [{ pages: pages.slice(1) }, { pages: [{ id: pages[0] }] }, undefined]) assert.deepEqual(edition(r, readPicks(ask, reply)), edition(r));
});

test('the sample comparisons reconcile and the cumulative line crosses halfway on its stated day', () => {
  const facts = r.extras!.map(({ weight: _, ...f }) => f);
  assert.deepEqual(facts.filter(f => f.id !== 'halfway'), [
    { id: 'baskets', quick: 2150, grocery: 1950 },
    { id: 'clock', morning: 2680, night: 1811 },
    { id: 'gap', days: 4, from: 11, to: 14 },
    { id: 'journeys', count: 5, spent: 1100 },
    { id: 'orders', delivery: 2731, out: 2429 },
    { id: 'repeat', amount: 60, times: 10, spent: 600, place: 'Metro' },
    { id: 'weekend', weekends: 6120, weekdays: 7190 },
  ]);
  const half = facts.find(f => f.id === 'halfway')!;
  assert.deepEqual([half.day, half.running[half.day - 2], half.running[half.day - 1], half.running.at(-1)], [13, 6580, 7300, 13310]);
  const before = recapOf(sample, now, 1)!;
  const three = before.extras!.find(f => f.id === 'three')!;
  assert.deepEqual([three.amounts, three.percent], [[3499, 1850, 1140], 41]);
});
