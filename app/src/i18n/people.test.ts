import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { accountsNow } from '../core/accounts.ts';
import { rupees } from '../core/format.ts';
import { categoryState, countable, type Payment } from '../core/money.ts';
import { goalState } from '../core/goal.ts';
import { moneyNow, partsOf, placesOf } from '../core/moneyNow.ts';
import { nudgesIn, skipsIn, withoutPaid } from '../core/skips.ts';
import type { Category, Goal, Profile, Skip, Spend, Told, Visit } from '../core/types.ts';
import { PEOPLE, peopleCopy, type PersonId } from './people.ts';

type State = { demo: boolean; demoClock: string; profile: Profile; categories: Category[]; goal: Goal; spends: Payment[]; skips: Skip[]; told: Told[]; sample: { visits: Visit[]; nudges: Visit[] } };
const open = (id: PersonId) => {
  const file = JSON.parse(readFileSync(new URL(`../../public/people/${id}.json`, import.meta.url), 'utf8')) as Record<string, string>;
  return { file, s: JSON.parse(file.spendiq).state as State };
};
const sum = (rows: Spend[]) => rows.reduce((n, x) => n + x.amount, 0);
const others = PEOPLE.map((p) => p.id).filter((id) => id !== 'sample');

test('a person of the live demo agrees with their own payments', () => {
  for (const id of others) {
    const { s } = open(id);
    const now = new Date(s.demoClock);
    const states = s.categories.map((c) => categoryState(c, s.spends, now));
    // Somebody whose budgets were made for them: one or two over, never by much.
    const over = states.filter((x) => x.left < 0);
    assert.ok(over.length >= 1 && over.length <= 2 && over.every((x) => -x.left < x.limit * 0.25), id);
    assert.equal(states.filter((x) => x.tone === 'low').length, 1, id);
    const [g, { free }] = [goalState(s, now), moneyNow(s, now)];
    const p = placesOf(free!);
    assert.equal(p.card + p.coming + p.budgets + p.cushion + p.goal + p.free, accountsNow(s.told, s.spends, now).inBank, id);
    const boxes = partsOf(free!);
    assert.deepEqual([boxes.free + boxes.wallet + boxes.rest, boxes.free, boxes.wallet], [boxes.bank, Math.max(0, free!.free), p.goal], id);
    assert.deepEqual([g.wallet, g.saved], [p.goal, p.goal + g.paid], id);
    // The money of a skip is in the wallet exactly when the skip says so.
    assert.deepEqual(s.goal.wallet!.filter((r) => r.by === 'skip').map((r) => [r.id, r.amount]), s.skips.filter((k) => k.goal).map((k) => [k.id, k.goal]), id);
    assert.ok(g.from.skip > 0 && g.from.pay + g.from.free > 0 && withoutPaid(s.skips, s.spends).length === s.skips.length, id);
    const { shown, skipped, ordered } = nudgesIn({ nudges: s.sample.nudges, skips: s.skips, spends: s.spends }, now);
    assert.deepEqual([skipped, ordered > 1, shown > skipped + ordered], [skipsIn(s.skips, now).length, true, true], id);
    assert.ok(s.sample.nudges.every((n) => s.sample.visits.some((v) => v.pkg === n.pkg && v.at === n.at)), id);
  }
});

test('the line under each name is what their December says, in every language', () => {
  const [student, emis, family] = (['student', 'emis', 'family'] as const).map((id) => open(id).s);
  const now = new Date(student.demoClock);
  const small = countable(student.spends, now).filter((x) => x.amount < 200);
  const money = accountsNow(emis.told, emis.spends, now);
  const groceries = categoryState(family.categories.find((c) => c.id === 'groceries')!, family.spends, now);
  const says: Record<Exclude<PersonId, 'sample'>, string[]> = { student: [String(small.length), rupees(sum(small))], emis: [rupees(money.next!.left), rupees(money.inBank!)], family: [rupees(-groceries.left)] };
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) for (const [id, facts] of Object.entries(says)) for (const fact of facts) assert.ok(peopleCopy[lang][id as PersonId].line.includes(fact), `${lang} ${id}: ${fact}`);
});

test('a person’s file never answers for the visitor about AI, and holds nothing of the sample month', () => {
  for (const id of others) {
    const { file, s } = open(id);
    assert.equal(file['spendiq-ai'], undefined);
    assert.ok(s.demo && JSON.parse(file['spendiq-jobs']).state.watches.length === 0 && s.spends.every((x) => !x.id.startsWith('demo-')), id);
  }
});
