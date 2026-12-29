import assert from 'node:assert/strict';
import { test } from 'node:test';
import { draw } from '../../core/screen.ts';
import { seedProfile } from '../../core/seed.ts';
import type { Spend } from '../../core/types.ts';
import { foundOpening } from '../../i18n/found.ts';
import { insightWords } from '../../i18n/insights.ts';
import { planNudges } from '../../nudges/plan.ts';
import { insightsOf } from '../insights/index.ts';
import { knownOf } from '../know.ts';
import type { Ledger } from '../now.ts';
import { leadOf } from './day.ts';
import { patternsOf, verified } from './prove.ts';
import type { Choice, Claim } from './types.ts';

const now = new Date('2026-12-20T13:00:00');
const claim = (shape: Claim['shape']): Claim => ({ shape, subject: 'Uber', other: shape === 'shift' ? 'Ola' : '', when: shape === 'cluster' ? 'evening' : 'all' });
const paid = (merchant: string, amounts: number[][]) => amounts.flatMap((values, i) => values.map((amount, j): Spend => {
  const at = `2026-${12 - i}-${String(j + 1).padStart(2, '0')}T18:30:00`;
  return { id: merchant + at, merchant, at, source: 'sms', amount, categoryId: 'travel' };
}));
const payments = (value: number, n = 5) => Array(n).fill(value);
function ledger(spends: readonly Spend[]): Ledger {
  const background = paid('Cash', [payments(10, 12), payments(10, 12), payments(10, 12)]);
  return { spends: [...spends, ...background], categories: [], profile: seedProfile, skips: [], wishes: [],
    goal: { name: '', startedOn: '2026-10-01', target: 0, planDays: 0 } };
}
const up = paid('Uber', [payments(400), payments(200), payments(190)]);
const down = paid('Ola', [payments(130), payments(300), payments(280)]);

test('each shape words only the proven payments and draws the current slice in every language', () => {
  for (const [shape, rows] of [
    ['shift', [...up, ...down]], ['cluster', up], ['creep', up],
    ['win', paid('Uber', [payments(120), payments(200), payments(400)])],
    ['more_for_less', paid('Uber', [payments(100, 8), payments(400), payments(350)])],
  ] as const) {
    const l = ledger(rows);
    const [result] = verified(l, now, [], [claim(shape)]);
    assert.ok(result, shape);
    const x = result.insight;
    assert.deepEqual(new Set(x.proof), new Set(rows.map(s => s.id)));
    for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) {
      const opening = foundOpening(x, lang);
      const picture = draw(opening.picture, l, now);
      assert.ok(picture?.as === 'list');
      assert.equal(picture.amount, x.facts.part || x.facts.total);
      assert.equal(picture.ids.length, x.facts.partCount || x.facts.count);
      assert.doesNotMatch(opening.title + opening.note, /undefined|NaN|because|[+-]₹/);
      assert.match(opening.note, /₹/);
    }
  }
});

test('the chat opens just the payments in the cluster and keeps the other payments as evidence', () => {
  const rows = up.map((s, i) => i === 0 ? { ...s, at: s.at.replace('18:30', '08:30') } : s);
  const l = ledger(rows);
  const [{ insight }] = verified(l, now, [], [claim('cluster')]);
  const picture = draw(foundOpening(insight, 'en-IN').picture, l, now);
  assert.ok(picture?.as === 'list');
  assert.deepEqual([picture.amount, picture.ids.length, insight.proof.length], [1600, 4, 15]);
  assert.ok(!picture.ids.includes(rows[0].id));
});

test('a shift in frequency compares the average bill even when one missing visit could explain the total', () => {
  const delivery = paid('Blinkit', [payments(350, 6), payments(500, 3), payments(650, 2)]);
  const shop = paid('DMart', [[620, 720], [980, 1140], [960, 1080]]);
  const l = ledger([...delivery, ...shop].map(s => ({ ...s, categoryId: 'groceries' })));
  const [result] = verified(l, now, [], [{ ...claim('shift'), subject: 'quick', other: 'DMart' }]);
  const x = result.insight;
  assert.deepEqual([x.facts.count, x.facts.lastCount, x.facts.otherTotal, x.facts.otherLast], [6, 3, 670, 1060]);
  assert.match(insightWords(x, 'en-IN').note, /average payment at DMart fell from ₹1,060 to ₹670/);
});

test('no comparison with missing history, foreign gaps, overlap, a one-off or an unrelated peer', () => {
  const l = ledger([...up, ...down]);
  const c = claim('shift');
  for (const unsafe of [
    { ...l, spends: l.spends.filter(s => !s.at.startsWith('2026-10')) },
    { ...l, told: [{ kind: 'foreign' as const, amount: 1, at: '2026-11-04', account: '' }] },
    { ...l, quiet: ['travel'] },
    ledger([...paid('Uber', [[2000, 10, 10, 10, 10], payments(200), payments(200)]), ...down]),
    ledger([...up, ...down.map(s => ({ ...s, needsReview: true }))]),
  ]) assert.deepEqual(verified(unsafe, now, [], [c]), []);
  assert.deepEqual(verified(l, now, [{ kind: 'cabs', id: 'cabs', facts: {}, proof: [up[0].id] }], [c]), []);
  assert.deepEqual(verified(l, now, [], [{ ...c, other: 'cab' }]), []);
  assert.deepEqual(verified(ledger([...up, ...down.map(s => ({ ...s, merchant: 'Zepto' }))]), now, [], [{ ...c, other: 'Zepto' }]), []);
});

test('every pattern is found without being proposed, the strongest first, one for each kind, over the dates all three months have', () => {
  assert.deepEqual(patternsOf(ledger([...up, ...down]), now, []).map((x) => [x.claim.shape, x.claim.subject]), [['shift', 'Uber']]);
  const orders = paid('Swiggy', [payments(300), payments(700), payments(720)]).map((s) => ({ ...s, categoryId: 'food' }));
  const both = patternsOf(ledger([...up, ...orders]), now, []).map((x) => x.claim);
  assert.equal(new Set(both.map((c) => c.subject)).size, 2);
  for (const c of both) assert.equal(verified(ledger([...up, ...orders]), now, [], [c]).length, 1, c.shape);
  assert.deepEqual(patternsOf(ledger([...up, ...orders]), now, [], both.map((c) => c.subject)).filter((x) => both.some((c) => c.subject === x.claim.subject)), []);
  const l = ledger([...up.map((s) => ({ ...s, shared: { people: 2, paid: s.amount * 2 } })), { ...up[0], id: 'plan', source: 'plan', amount: 9876 }, { ...up[1], id: 'end', at: '2026-12-31T08:00:00', amount: 9876 }]);
  const [last] = verified(l, new Date('2026-12-31T20:00:00'), [], [claim('creep')]);
  assert.deepEqual([last.insight.facts.through, last.insight.facts.count, last.insight.facts.total], [30, 5, 2000]);
});

test('Home, late taps and notifications use the current proof, with the two-per-week and spacing limits', () => {
  const found: Choice = { day: '2026-12-20', lang: 'en-IN', id: 'found:2026-12-20', claim: claim('creep'), tell: true };
  const l = { ...ledger(up), found };
  const first = (x: Ledger, t = now) => knownOf(x, t, leadOf(x, t))[0];
  const current = insightsOf(l, now).find(x => x.kind === 'found')!;
  assert.equal(first(l).note, insightWords(current, 'en-IN').note);
  const sent = (day: number) => ({ id: 'x', about: 'budget-travel', at: `2026-12-${day}T10:00:00` });
  const planned = (ledger: Ledger, days: number[]) => planNudges(ledger, now, days.map(sent)).filter(n => n.about.startsWith('costs-found:'));
  const [nudge] = planned(l, []);
  assert.equal(nudge.body, first(l).note);
  assert.equal(nudge.when.getHours(), 18);
  assert.deepEqual(planned(l, [19]), []);
  assert.deepEqual(planned(l, [15, 17]), []);
  assert.deepEqual(planned({ ...l, found: { ...found, seen: true } }, []), []);
  assert.deepEqual(planned({ ...l, found: { ...found, tell: false } }, []), [], 'most days are not worth one');
  // Payments that changed since, or another day, leave nothing of it.
  const fewer = { ...l, spends: l.spends.slice(4) };
  assert.equal(leadOf(fewer, now), undefined);
  assert.ok(!insightsOf(fewer, now).some(x => x.kind === 'found'));
  assert.ok(!insightsOf(l, new Date('2026-12-21T13:00:00')).some(x => x.kind === 'found'));
  assert.ok(!first(l, new Date('2026-12-21T13:00:00'))?.daily);
});
