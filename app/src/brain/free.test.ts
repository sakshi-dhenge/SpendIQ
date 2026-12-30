import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { moneyText } from '../ai/agent/facts.ts';
import type { ToolCtx } from '../ai/agent/context.ts';
import { answer } from '../core/ask.ts';
import { rupees } from '../core/format.ts';
import { canAdd } from '../core/goal.ts';
import { dayKey } from '../core/money.ts';
import { moneyNow } from '../core/moneyNow.ts';
import { nthPayday, paydays } from '../core/pay.ts';
import { running } from '../core/repeats.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../core/seed.ts';
import { earlierSpends } from '../core/seedEarlier.ts';
import { insightsOf } from './insights/index.ts';
import { nowCards, type Ledger } from './now.ts';
import { tillPayday } from './nextMonth.ts';

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
type Saved = Ledger & { demoClock: string };
const people: [string, Saved][] = [
  ['sample', { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile, told: seedTold, demoClock: DEMO_NOW }],
  ...['student', 'emis', 'family'].map((id): [string, Saved] => [id, JSON.parse(read(`../../public/people/${id}.json`).spendiq).state]),
  ...(read('../../sim/samples.json') as { who: string; saved: { spendiq: string } }[]).map((p): [string, Saved] => [p.who, JSON.parse(p.saved.spendiq).state]),
];
/** Home and "Your money" draw `FreeRow`, which shows this. */
const shown = (l: Ledger, now: Date) => Math.abs(moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free!.free);

function same(l: Ledger, now: Date, where: string) {
  const all = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  // A small balance that the day's payments take below zero isn't known, so nobody says what is free.
  if (!all.free) { assert.equal(all.accounts.quiet.length, 1, where); return 0; }
  const free = all.free.free;
  assert.equal(answer({ kind: 'money', of: 'free' }, l, now, 'en-IN').headline, rupees(shown(l, now)), where);
  assert.ok(moneyText('free', { l, now, lang: 'en-IN', heard: 'how much is free?' } as ToolCtx).startsWith(rupees(shown(l, now))), where);
  assert.equal(tillPayday({ ...l, payday: l.payday ?? 1 }, now)!.there, moneyNow({ ...l, payday: l.payday ?? 1, told: l.told ?? [] }, now, l.choices).free!.free, where);
  const said = insightsOf(l, now).find((x) => x.kind === 'free');
  if (said) assert.equal(said.facts.of, free, where);
  const cards = nowCards(l, now).filter((k) => k.kind === 'pay' || k.kind === 'left');
  // What leaves before the next pay, counted here once more by hand, without what a budget may keep for it.
  const told = l.told ?? [];
  const pay = paydays(told, now).length || l.payday ? nthPayday(1, { told, payday: l.payday }, now) : undefined;
  const month = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const by = pay && +pay < +month ? pay : pay ?? month;
  const leaves = running(l.spends, now, l.choices).filter((u) => dayKey(u.on) >= dayKey(now) && +u.on < +by).reduce((n, u) => n + u.amount, 0);
  const { accounts } = moneyNow({ ...l, told }, now, l.choices);
  if (accounts.inBank! < accounts.onCards + leaves) {
    assert.ok(free <= 0, `${where}: ₹${free} is called free, and ₹${accounts.onCards + leaves} still leaves of ₹${accounts.inBank}`);
    assert.deepEqual([canAdd(l, now), cards.length, said], [0, 0, undefined], where);
  }
  return 1;
}

test('how much is free is one number on Home, on “Your money”, in Chanakya’s words, in a notice and till payday, for everyone in the demo', () => {
  for (const [who, l] of people.slice(0, 4)) assert.equal(same(l, new Date(l.demoClock), who), 1, who);
});

test('it is the same on every day of the invented people, and nothing is offered while a bill before the next pay isn’t covered', () => {
  let [known, days] = [0, 0];
  for (const [who, l] of people) for (let back = 60; back >= 0; back -= 2) {
    const now = new Date(+new Date(l.demoClock) - back * 86_400_000);
    const account = l.told?.find((r) => r.kind === 'balance')?.account ?? 'HDFC';
    for (const amount of [1500, 9000, 40_000]) days++, known += same({ ...l, told: [...(l.told ?? []).filter((r) => r.kind !== 'balance' && Date.parse(r.at) <= +now), { kind: 'balance', account, at: now.toISOString(), amount }] }, now, `${who}, ${dayKey(now)}, ₹${amount}`);
  }
  assert.ok(known > days * 0.9, `${known} of ${days}`);
});

test('no page works it out for itself', () => {
  const src = new URL('../', import.meta.url);
  const uses = (readdirSync(src, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !/\.test\.ts$/.test(f) && readFileSync(new URL(f, src), 'utf8').includes('freeToSave('));
  assert.deepEqual(uses.sort(), ['core/accounts.ts', 'core/ahead.ts', 'core/moneyNow.ts']);
  assert.match(readFileSync(new URL('screens/accounts.page.tsx', src), 'utf8'), /<FreeRow /);
});
