import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { server, watch } from '../../ai/agent/pretend.ts';
import { LANGS, type Lang } from '../../core/langs.ts';
import { loadWords } from '../../i18n/load.ts';
import type { Ledger } from '../now.ts';
import type { Choice } from './types.ts';

const { agentFor, newTalk } = await import('../../ai/agent/run.ts');
const { useStore } = await import('../../state/store.ts');
const { offerFor } = await import('../../state/found.ts');
const { world } = await import('../../state/did.ts');
const { nudgeFor } = await import('../../moment/nudge.ts');
const { waysOf } = await import('../ways.ts');
const { helloFor, leadOf, questionsOf, readDay, startersOf } = await import('./day.ts');

for (const l of LANGS) assert.ok(await loadWords(l), `${l} has its words`);
useStore.getState().finishSetup(true);
const sample = useStore.getState();
const PEOPLE = ['sample', 'student', 'emis', 'family'] as const;
const monthOf = { sample: undefined, ...Object.fromEntries(PEOPLE.slice(1).map((id) => [id, JSON.parse(JSON.parse(readFileSync(new URL(`../../../public/people/${id}.json`, import.meta.url), 'utf8')).spendiq).state])) } as Record<string, object | undefined>;
function open(id: string, lang: Lang = 'en-IN'): { l: Ledger; now: Date } {
  useStore.setState({ ...(monthOf[id] ?? sample), demo: true, ready: true } as never);
  useStore.getState().setProfile({ lang });
  return { l: world(), now: new Date(useStore.getState().demoClock) };
}
const none = { muted: [], rests: {}, liked: [] };

test('what comes back is used only where it was offered, and it changes Home, his page and the banner', () => {
  const { l, now } = open('emis');
  const o = offerFor(l, now, none)!;
  const by = (list: { id: string; line: string }[], is: RegExp) => list.find((x) => is.test(x.line))!;
  const way = by(o.request.facts, /food order/);
  const cabs = by(o.request.facts, /Cabs/);
  const [food] = o.request.banners;
  const asks = [o.request.asks[3], o.request.asks[5]];
  const day = readDay({ home: way.id, tell: true, hello: cabs.id, asks: [asks[1].id, 'q99', asks[0].id, asks[1].id], banners: [food[3].id, food[0].id, 'b7_1'] }, o.sent, l, now)!;
  const today = { ...l, found: day };
  assert.equal(leadOf(today, now)!.title, 'One fewer food order a week');
  assert.ok(waysOf(l, now).some((w) => `way:${w.id}` === day.id), 'an insight has the same name as this way');
  assert.equal(day.tell, false, 'an idea for saving waits on Home');
  assert.equal(helloFor(today, now)!.replaceAll('**', ''), cabs.line);
  assert.match(helloFor(today, now)!, /\*\*₹935\*\*/);
  assert.deepEqual(startersOf(today, now).slice(0, 2), [asks[1].line, asks[0].line]);
  assert.equal(startersOf(today, now).length, 3);
  assert.equal(nudgeFor(today, l.categories.find((c) => c.id === 'food')!, now)!.detail, food[3].line);
  // Another language says the same in its own words. The next day, or once the numbers moved, it is worked out again.
  assert.match(leadOf({ ...today, profile: { ...l.profile, lang: 'hi-IN' } }, now)!.title, /[\u0900-\u097f]/);
  assert.equal(leadOf(today, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 13)), undefined);
  const more = { ...today, spends: [...l.spends, { ...l.spends.find((s) => /swiggy/i.test(s.merchant) && s.at.startsWith('2026-12'))!, id: 'new', amount: 777 }] };
  assert.doesNotMatch(leadOf(more, now)?.note ?? '', /₹3,484/);
});

test('he orders the tips for the goal by their marks, and nothing else counts as one', () => {
  const { l, now } = open('sample');
  const o = offerFor(l, now, none)!;
  const goal = o.request.goal!;
  assert.match(goal[0].line, /^Put ₹5,000 aside today\. \d+ days sooner\.$/);
  const read = (reply: unknown, at = l) => readDay({ home: '', tell: false, hello: '', goal: reply }, o.sent, at, now)!.goal;
  assert.deepEqual(read([goal[1].id, 'g9', goal[0].id, goal[1].id]), { of: 'goa', tips: [o.sent.real.get(goal[1].id), o.sent.real.get(goal[0].id)] });
  for (const bad of [undefined, 'g1', ['g9'], o.request.facts.map((f) => f.id)]) assert.equal(read(bad), undefined);
  // Its money went somewhere else since it was offered.
  assert.equal(read([goal[0].id], { ...l, profile: { ...l.profile, cushion: 30_000 } }), undefined);
});

test('with AI off, or nothing chosen, everything is as the phone says it', () => {
  for (const id of PEOPLE) for (const lang of LANGS) {
    const { l, now } = open(id, lang);
    assert.equal(leadOf(l, now), undefined);
    const empty: Choice = { day: '2026-12-26', id: '' };
    assert.deepEqual([helloFor({ ...l, found: empty }, now), startersOf({ ...l, found: empty }, now)], [helloFor(l, now), startersOf(l, now)]);
    assert.deepEqual(l.categories.map((c) => nudgeFor({ ...l, found: empty }, c, now)), l.categories.map((c) => nudgeFor(l, c, now)));
  }
});

test('the phone alone has an answer to every question that can be offered, in every language', async () => {
  for (const id of PEOPLE) for (const lang of LANGS) {
    const all = questionsOf(open(id, lang).l, open(id, lang).now);
    assert.ok(all.length >= 6 && new Set(all.map((x) => x.id)).size === all.length);
    for (const q of all) {
      const { now } = open(id, lang);
      server.mode = 'mock';
      const { turn } = await watch((on, signal) => agentFor({ talk: newTalk(), lang, ai: false, ledger: () => ({ ...world(), watches: [] }) as never, now: () => now })(q.line, on, signal));
      const shown = turn!.cards.some((c) => c.is === 'answer' || c.is === 'look' || c.is === 'done');
      assert.ok(shown, `${id} ${lang}: ${q.line} → ${turn!.say}`);
    }
  }
});
