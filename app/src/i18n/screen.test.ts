import assert from 'node:assert/strict';
import { test } from 'node:test';
import { draw, type By, type Look, type Money } from '../core/screen.ts';
import { DEMO_NOW, seedCategories as categories, seedGoal, seedSkips, seedSpends } from '../core/seed.ts';
import { earlierSpends } from '../core/seedEarlier.ts';
import { isLater, LANGS, shareOf, type Lang } from '../core/langs.ts';
import { loadWords } from './load.ts';
import { leadingText, partName, spokenRupees, wordsFor } from './screen.ts';

const NOW = new Date(DEMO_NOW);
/** The three whose words these tests hold to the letter. */
const FIRST: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
for (const l of LANGS) assert.ok(await loadWords(l), `${l} has its words`);
const ledger = { categories, spends: [...earlierSpends, ...seedSpends], goal: seedGoal, skips: seedSkips };
const words = (look: Look, lang: Lang = 'en-IN', l = ledger) => wordsFor(draw(look, l, NOW)!, l, NOW, lang);
const food: Money = { period: 'this_month', budget: 'food' };
const than = 'last_month' as const;

test('an amount is said the way people say it', () => {
  const said = (n: number) => FIRST.map((lang) => spokenRupees(n, lang));
  assert.deepEqual(said(5160), ['about five thousand rupees', 'क़रीब पाँच हज़ार रुपये', 'साधारण पाच हजार रुपये']);
  assert.deepEqual(said(1831), ['about eighteen hundred rupees', 'क़रीब अठारह सौ रुपये', 'साधारण अठराशे रुपये']);
  assert.deepEqual(said(2500), ['two and a half thousand rupees', 'ढाई हज़ार रुपये', 'अडीच हजार रुपये']);
  assert.deepEqual(said(350), ['three hundred fifty rupees', 'साढ़े तीन सौ रुपये', 'साडेतीनशे रुपये']);
  assert.deepEqual(said(100), ['one hundred rupees', 'एक सौ रुपये', 'शंभर रुपये']);
  assert.deepEqual(said(123_400), ['about one lakh twenty thousand rupees', 'क़रीब एक लाख बीस हज़ार रुपये', 'साधारण एक लाख वीस हजार रुपये']);
  for (let n = 1; n < 20_000_000; n = Math.ceil(n * 1.07)) for (const x of said(n)) assert.doesNotMatch(x, /undefined|\d/, String(n));
});

test('the reason comes with how often, and the voice says it without the exact amount', () => {
  assert.deepEqual(words({ as: 'versus', of: food, than }), {
    lead: 'more on food than by 26 November', note: 'Eating out is ₹879 more: 10 times, it was 3. Delivery apps are ₹49 less.',
    spoken: 'It’s more, mostly because of eating out: ten times, it was three. In all, about eight hundred rupees more.',
  });
  assert.equal(words({ as: 'total', of: food }).lead, 'on food this month');
});

test('asked why it is more when it is less, it says less', () => {
  const w = FIRST.map((lang) => words({ as: 'versus', of: { period: 'this_month', budget: 'shopping' }, than }, lang));
  assert.match(w[0].lead, /^less on shopping/);
  assert.match(w[0].spoken, /^It’s less/);
  assert.match(w[1].spoken, /^कम /);
  assert.match(w[2].spoken, /^खर्च कमी /);
});

test('a month that was only partly seen is not compared, and it says why', () => {
  const from = (day: string) => ({ ...ledger, spends: ledger.spends.filter((s) => s.at >= day) });
  assert.match(words({ as: 'versus', of: food, than }, 'en-IN', from('2026-11-18')).note, /^I’ve only seen November from 18 November/);
  assert.match(words({ as: 'versus', of: food, than }, 'en-IN', from('2026-12-01')).note, /^I haven’t seen any of November/);
  assert.equal(words({ as: 'versus', of: food, than }, 'en-IN', from('2026-12-01')).lead, 'on food this month');
});

test('the later languages say digits with their own word for rupees, rounded like the others', () => {
  for (const lang of LANGS.filter(isLater)) for (const [n, near] of [[5160, 5000], [1831, 1800], [123_400, 120_000]]) {
    const said = spokenRupees(n, lang);
    assert.equal(Number(said.replace(/\D/g, '')), near, `${lang}: ${said}`);
    assert.doesNotMatch(said, /[₹A-Za-z]|\d{6}/, said);
    assert.ok(shareOf(said, lang) > 0.9, said);
  }
});

test('every look has words in every language, with no minus sign, and the voice names no shop and no exact amount', () => {
  const all: Money = { period: 'this_month' };
  const of: Money[] = [{ ...all, time: 'night' }, { ...food, days: 'weekends' }, { ...all, days: 'weekdays', time: 'morning' }, all, food, { ...all, budget: 'shopping' }, { ...all, period: 'last_month' }, { ...all, period: 'today' }, { ...all, names: ['Swiggy'] }, { ...food, without: ['Zomato'] }, { ...all, above: 500 }, { ...all, names: ['petrol'] }, { ...all, span: { from: '2026-11-01', to: '2026-11-30' } }];
  const pairs: [Money, Money][] = [[{ ...all, names: ['Swiggy'] }, { ...all, names: ['Zomato'] }], [food, { ...all, budget: 'shopping' }], [{ ...food, days: 'weekdays' }, { ...food, days: 'weekends' }], [all, { ...all, span: { from: '2026-10-01', to: '2026-10-31' } }], [{ ...all, time: 'morning' }, all]];
  const shows = [{}, { show: 'times' as const }];
  const looks = of.flatMap((x): Look[] => [...shows.slice(1).flatMap((show): Look[] => [{ as: 'total', of: x, ...show }, { as: 'versus', of: x, than, ...show }, ...(['budget', 'place', 'day', 'weekday', 'hour'] as By[]).map((by) => ({ as: 'split' as const, of: x, by, ...show }))]), { as: 'total', of: x }, ...(['budget', 'place', 'day', 'weekday', 'hour'] as By[]).map((by) => ({ as: 'split' as const, of: x, by })), { as: 'versus', of: x, than }, { as: 'list', of: x, order: 'largest' }, { as: 'list', of: x, order: 'latest' }]);
  for (const [a, b] of pairs) for (const show of shows) looks.push({ as: 'versus', of: a, than: b, ...show });
  const shops = [...new Set(ledger.spends.map((s) => s.merchant))].filter((m) => m !== 'Metro');
  for (const look of looks) {
    const d = draw(look, ledger, NOW);
    if (!d) { assert.equal(look.as === 'versus' && look.of.period, 'today'); continue; }
    for (const lang of LANGS) {
      const w = wordsFor(d, ledger, NOW, lang);
      const names = d.as === 'split' ? d.parts.map((p) => partName(p, d.by, ledger, lang)) : d.as === 'versus' ? d.movers.map((m) => partName(m, 'reason', ledger, lang)) : [];
      for (const x of [w.lead, w.note, w.spoken, ...names]) { assert.ok(x); assert.doesNotMatch(x, /undefined|NaN|[-−]₹|₹[-−]/, `${lang} ${JSON.stringify(look)}: ${x}`); }
      assert.ok(!shops.some((m) => w.spoken.includes(m)) && !w.spoken.includes('₹'), w.spoken);
      if (lang !== 'en-IN') { assert.doesNotMatch(w.spoken, /[A-Za-z]/, `${lang}: ${w.spoken}`); assert.ok(shareOf(w.spoken, lang) > 0.9, `${lang}: ${w.spoken}`); assert.doesNotMatch([w.lead, w.note].join(' ').replace(new RegExp([...shops, 'Metro', 'petrol', 'Phone cover', 'Kurta'].join('|'), 'gi'), ''), /[A-Za-z]/); }
    }
  }
});

test('a comparison says only what differs, and names both sides with their amounts', () => {
  const all: Money = { period: 'this_month' };
  const look: Look = { as: 'versus', of: { ...food, days: 'weekdays' }, than: { ...food, days: 'weekends' } };
  assert.deepEqual(FIRST.map((lang) => words(look, lang).lead), ['more on weekdays than on weekends, on food this month', 'वीकेंड से ज़्यादा कामकाजी दिनों में, इस महीने खाने पर', 'वीकेंडपेक्षा जास्त कामाच्या दिवसांत, या महिन्यात खाण्यावर']);
  assert.deepEqual(words({ as: 'versus', of: { ...all, names: ['Swiggy'] }, than: { ...all, names: ['Zomato'] } }), {
    lead: 'more on Swiggy than on Zomato, this month', note: 'On Swiggy: ₹1,831, 6 payments. On Zomato: ₹900, 4 payments.', spoken: 'The first one is more, by about nine hundred rupees.',
  });
});

test('a count leads with payments, picked payments with their name, and a missing time is said', () => {
  const swiggy = draw({ as: 'total', of: { period: 'this_month', names: ['Swiggy'] }, show: 'times' }, ledger, NOW)!;
  assert.deepEqual(FIRST.map((lang) => leadingText(swiggy, lang)), ['6 payments', '6 पेमेंट', '6 पेमेंट्स']);
  assert.equal(leadingText(draw({ as: 'total', of: food }, ledger, NOW)!, 'en-IN'), '₹5,160');
  const ids = ledger.spends.filter((s) => s.merchant === 'Swiggy').slice(0, 2).map((s) => s.id);
  assert.equal(words({ as: 'picked', title: 'Late dinners', ids }).lead, 'Late dinners, 2 payments');
  const l = { ...ledger, spends: [...ledger.spends, { ...ledger.spends[0], id: 'x', at: '2026-12-10T12:00:00', amount: 70 }] };
  assert.match(words({ as: 'total', of: { period: 'this_month', time: 'night' } }, 'en-IN', l).note, /One payment came without a time, so it isn’t in this\.$/);
});
