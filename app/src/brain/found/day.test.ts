import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { server, watch } from '../../ai/agent/pretend.ts';
import type { Lang } from '../../core/types.ts';
import type { Ledger } from '../now.ts';
import { firstLineHolds, saidHolds } from './holds.ts';
import type { Choice } from './types.ts';

const { agentFor, newTalk } = await import('../../ai/agent/run.ts');
const { useStore } = await import('../../state/store.ts');
const { offerFor } = await import('../../state/found.ts');
const { world } = await import('../../state/did.ts');
const { nudgeFor } = await import('../../moment/nudge.ts');
const { waysOf } = await import('../ways.ts');
const { helloFor, leadOf, questionsOf, readDay, startersOf } = await import('./day.ts');

const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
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
const reply = (more: object) => ({ home: { fact: '', title: '', note: '' }, tell: false, hello: { fact: '', line: '' }, asks: [], banners: [], ...more });

test('her words stand only where the phone said the same', () => {
  const own = { title: '₹687 less on shopping than usual', note: '₹240 so far. By this day in the last two months it was about ₹927.' };
  const ok = (title: string, note: string, lang: Lang = 'en-IN', mine = own) => saidHolds(mine, { title, note }, lang, ['Swiggy', 'Shopping']);
  assert.ok(ok('₹687 less on shopping', 'You spent ₹240 so far, against about ₹927 by this day in the last two months.'));
  for (const [title, note] of [
    ['₹687 more on shopping', 'You spent ₹240 so far, against about ₹927 by this day in the last two months.'],
    ['₹690 less on shopping', 'You spent ₹240 so far, against about ₹927 by this day in the last two months.'],
    ['₹687 less on shopping', 'You spent about ₹927 so far, against ₹240 by this day in the last two months.'],
    ['₹687 less on shopping', 'That is ₹687 under what you spent by this day in the last two months.'],
    ['You saved ₹687 on shopping', 'You spent ₹240 so far, and it was about ₹927 by this day in the last two months.'],
    ['₹687 less on shopping', 'You spent ₹240 so far because Swiggy took the rest of it in these two months.'],
    ['Great month for shopping', 'You spent ₹687 less than usual, which is ₹240 so far.'],
    ['₹687 Less On Shopping', 'You spent ₹240 so far, against about ₹927 by this day in the last two months.'],
    ['₹687 less on shopping', 'You spent ₹240 so far — about ₹927 by this day in the last two months.'],
    ['Shopping is calmer', 'You spent ₹240 so far, against about ₹927 by this day in the last two months.'],
    ['', 'You spent ₹240 so far, against about ₹927 by this day in the last two months.'],
  ]) assert.ok(!ok(title, note), `${title} | ${note}`);
  // Eight orders are not eight rupees, and "रकम" is no "कम".
  const orders = { title: 'इस महीने खाने के 8 ऑर्डर', note: 'कुल ₹2,167, हर बार करीब ₹270।' };
  assert.ok(ok('खाने के 8 ऑर्डर', 'इस महीने कुल रकम ₹2,167 रही, हर बार करीब ₹270।', 'hi-IN', orders));
  assert.ok(!ok('खाने के ₹8 के ऑर्डर', 'इस महीने कुल रकम ₹2,167 रही, हर बार करीब ₹270।', 'hi-IN', orders));
  assert.ok(!ok('खाने के 8 ऑर्डर', 'इस महीने कम ऑर्डर हुए, कुल ₹2,167, हर बार करीब ₹270।', 'hi-IN', orders));
  assert.ok(!ok('खाने के 8 ऑर्डर', 'आप हर बार करीब ₹2,167 खर्च करते हैं, यानी ₹270।', 'hi-IN', orders), 'says a man');
  assert.ok(!ok('खाने के 8 ऑर्डर', 'नवंबर में कुल ₹2,167, हर बार करीब ₹270।', 'hi-IN', orders), 'another month');
  // What ten orders came to isn't the price of one.
  const way = { title: 'One fewer food order a week', note: 'You could keep ₹1,280 a month. 10 in December, ₹3,484.' };
  assert.ok(ok(way.title, 'You could keep ₹1,280 a month. December had 10, for ₹3,484 in all.', 'en-IN', way));
  assert.ok(!ok(way.title, 'You could keep ₹1,280 a month, from 10 orders of ₹3,484 in December.', 'en-IN', way));
  assert.ok(!ok(way.title, 'You could keep ₹1,280 a month. December had 10, ₹3,484 each.', 'en-IN', way));
  assert.ok(!ok('खाने के 8 ऑर्डर', 'इस महीने हर ऑर्डर पर ₹2,167।', 'hi-IN', { title: 'इस महीने खाने के 8 ऑर्डर', note: 'कुल ₹2,167 हुए।' }));
  // Two directions in one sentence could be swapped with every word still there.
  const shift = 'More on Uber, less on Ola. Uber went from ₹900 to ₹1,400. Ola fell from ₹800 to ₹300.';
  assert.ok(!firstLineHolds(shift, 'More on Ola, less on Uber, which went from ₹900 to ₹1,400.', 'en-IN', []));
});

test('what comes back is used only where it was offered, and it changes Home, her page and the banner', () => {
  const { l, now } = open('emis');
  const o = offerFor(l, now, none)!;
  const by = (list: { id: string; line: string }[], is: RegExp) => list.find((x) => is.test(x.line))!;
  const way = by(o.request.facts, /food order/);
  const cabs = by(o.request.facts, /Cabs/);
  const [food] = o.request.banners;
  const asks = [o.request.asks[3], o.request.asks[5]];
  const day = readDay(reply({
    home: { fact: way.id, title: 'One fewer food order a week', note: 'You could keep ₹1,280 a month. December had 10, for ₹3,484 in all.' }, tell: true,
    hello: { fact: cabs.id, line: 'All ₹935 on cabs so far this month went between 5 am and noon.' },
    asks: [asks[1].id, 'q99', asks[0].id, asks[1].id], banners: [food[3].id, food[0].id, 'b7_1'],
  }), o.sent, l, now)!;
  const today = { ...l, found: day };
  assert.deepEqual([leadOf(today, now)!.hers, leadOf(today, now)!.note], [true, 'You could keep ₹1,280 a month. December had 10, for ₹3,484 in all.']);
  assert.ok(waysOf(l, now).some((w) => `way:${w.id}` === day.id), 'an insight has the same name as this way');
  assert.equal(day.tell, false, 'an idea for saving waits on Home');
  assert.equal(helloFor(today, now), 'All **₹935** on cabs so far this month went between 5 am and noon.');
  assert.deepEqual(startersOf(today, now).slice(0, 2), [asks[1].line, asks[0].line]);
  assert.equal(startersOf(today, now).length, 3);
  assert.equal(nudgeFor(today, l.categories.find((c) => c.id === 'food')!, now)!.detail, food[3].line);
  // The next day, in another language, or once the numbers moved, the phone's own words are back.
  const later = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 13);
  assert.equal(leadOf(today, later), undefined);
  assert.equal(leadOf({ ...today, profile: { ...l.profile, lang: 'hi-IN' } }, now), undefined);
  const more = { ...today, spends: [...l.spends, { ...l.spends.find((s) => /swiggy/i.test(s.merchant) && s.at.startsWith('2026-12'))!, id: 'new', amount: 777 }] };
  const moved = leadOf(more, now);
  assert.ok(!moved || (!moved.hers && !moved.note.includes('₹3,484')));
});

test('with AI off, or nothing chosen, everything is as the phone says it', () => {
  for (const id of PEOPLE) for (const lang of LANGS) {
    const { l, now } = open(id, lang);
    assert.equal(leadOf(l, now), undefined);
    const empty: Choice = { day: '2026-12-26', lang, id: '' };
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
