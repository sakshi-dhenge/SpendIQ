/** node --test sim/talkOpen.ts. Use the real buttons, but never a network or voice. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { server } from '../src/ai/agent/pretend.ts';
import type { World } from '../src/ai/agent/context.ts';

const { agentFor, newTalk, openerFor, openWith, spokenOf } = await import('../src/ai/agent/run.ts');
const { takeBack } = await import('../src/ai/agent/undo.ts');
const { useStore } = await import('../src/state/store.ts');
const { insightsOf } = await import('../src/brain/insights/index.ts');
const { running, mayStop } = await import('../src/core/repeats.ts');
const { accountsNow } = await import('../src/core/accounts.ts');
const { coverFor, dayKey } = await import('../src/core/money.ts');
const { costlyDay } = await import('../src/core/heat.ts');
const { placesCopy } = await import('../src/i18n/places.ts');
const people: { who: string; saved: { spendiq: string } }[] = JSON.parse(readFileSync('public/dev/people.json', 'utf8'));

for (const person of people) test(person.who, async () => {
  const s = JSON.parse(person.saved.spendiq).state;
  assert.ok(s.demo);
  useStore.setState(s);
  const ledger = (): World => ({ ...useStore.getState(), watches: [] });
  const l = ledger();
  const now = new Date(s.demoClock);
  const day = costlyDay(l.spends, now)!.day;
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) {
    const ask = agentFor({ ledger, now: () => now, lang, ai: true, talk: newTalk() });
    const turn = await ask(placesCopy[lang].calendar.whyCostly(day), { working() {}, show() {} }, new AbortController().signal);
    const first = turn?.cards[0];
    assert.ok(first?.is === 'look' && first.drawn.as === 'list' && first.drawn.ids.length);
    for (const id of first.drawn.ids) {
      const date = new Date(l.spends.find(x => x.id === id)!.at);
      assert.ok(date.getDay() === day && date < now);
    }
    assert.equal(turn!.say, spokenOf(turn!));
  }
  const topics = new Map<string, string>();
  for (const c of l.categories) {
    topics.set('budget-' + c.id, coverFor(c.id, l.categories, l.spends, now) ? 'move' : 'budget');
    topics.set('tell-2026-12-100-' + c.id, 'tell');
  }
  for (const x of insightsOf(l, now)) topics.set('costs-' + x.id + '-home', x.kind);
  for (const u of running(l.spends, now)) if (mayStop(u)) topics.set(`debit-${u.merchant}-${dayKey(u.on)}`, 'debit');
  for (const c of accountsNow(l.told!, l.spends, now).cards) if (c.bill) topics.set(`bill-${c.account}-${c.bill.due}`, 'bill');
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) for (const [about, kind] of topics) {
    const ctx = { ledger, now: () => now, lang, ai: true, talk: newTalk() };
    const notice = openerFor(about, 'STALE', 'STALE', ctx);
    const initial = (await openWith(notice, ctx))!;
    assert.equal(initial.lead, 'words');
    assert.equal(initial.say, spokenOf(initial));
    assert.doesNotMatch(initial.say, /STALE|undefined/);
    assert.equal(initial.by, 'phone');
    const card = initial.cards[0];
    if (['bill', 'short', 'free', 'part_paid', 'ahead'].includes(kind)) assert.equal(card?.is, 'answer', about);
    else if (notice.proof.length) assert.ok(card?.is === 'look' && card.drawn.as === (kind === 'month' ? 'versus' : 'list'), about);
    if (['bill', 'short', 'free', 'part_paid'].includes(kind)) assert.ok(initial.here);
    if (['bill', 'debit', 'move'].includes(kind)) assert.ok(initial.next?.[0], about);
    if (!initial.next?.length) continue;
    assert.ok(initial.next.length <= 2);
    const result = await agentFor({ ...ctx, ai: false })(initial.next[0], { working() {}, show() {} }, new AbortController().signal);
    const first = result?.cards[0];
    assert.ok(first, about);
    if (first.is === 'done') {
      assert.ok(first.undo && takeBack(first.undo), about);
      assert.deepEqual(ledger().categories, l.categories);
    } else assert.notEqual(kind, 'move', about);
  }
  assert.equal(server.asked.length, 0);
  console.log([...topics.values()].join(', '));
});
