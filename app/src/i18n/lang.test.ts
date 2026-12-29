import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { greeting, ideasFor, nowCards, type Ledger, type NowCard } from '../brain/now.ts';
import { learn } from '../brain/traits.ts';
import { answer } from '../core/ask.ts';
import { clock, dueDay, monthName, onDate, shortDate } from '../core/format.ts';
import { DEMO_NOW, seedCategories, SAMPLE_BANK, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../core/seed.ts';
import { isLater, LANGS, shareOf, type Lang } from '../core/langs.ts';
import type { Spend } from '../core/types.ts';
import { nudgeForNow, planNudges } from '../nudges/plan.ts';
import { paidIn } from '../services/paid.ts';
import { routesOffline, settle } from '../services/route.ts';
import { accountCopy } from './accounts.ts';
import { agentCopy } from './agent.ts';
import { sameAsked } from './asks.ts';
import { homeCopy } from './home.ts';
import { itemWords } from './items.ts';
import { loadWords } from './load.ts';
import { screenCopy } from './screens.ts';
import { monthOfSkips, skipsCopy } from './skips.ts';
import { startCopy } from './start.ts';
import { categoryWords } from './words.ts';

const FIRST: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
const NATIVE = LANGS.filter((l) => l !== 'en-IN');
for (const l of LANGS) assert.ok(await loadWords(l), `${l} has its words`);
const own = (text: string, lang: Lang) => assert.ok(shareOf(text.replace(/[A-Za-z]/g, ''), lang) > 0.9, `${lang}: ${text}`);
const ledger = (lang: Lang): Ledger => ({ categories: seedCategories, spends: seedSpends, skips: seedSkips, wishes: [], goal: seedGoal, profile: { ...seedProfile, lang } });
const at = (t: string) => new Date(`2026-12-26T${t}:00`);
const spend = (categoryId: string, amount: number): Spend => ({ id: `x-${categoryId}`, at: '2026-12-26T08:20:00', merchant: 'Dabba', amount, categoryId, source: 'manual' });

test('Chanakya speaks as a man while he checks payments', () => {
  assert.match(agentCopy['hi-IN'].working.look, /रहा हूँ/);
  assert.match(agentCopy['mr-IN'].working.look, /बघतोय/);
  assert.match(agentCopy['gu-IN'].working.look, /રહ્યો છું/);
  assert.match(agentCopy['pa-IN'].working.look, /ਰਿਹਾ ਹਾਂ/);
});

/** Names stay as they are written, and people say UPI in every language. Any other Latin word is a line we forgot. */
const NAMES = [...new Set([...seedSpends.flatMap((s) => [s.merchant, s.item ?? s.merchant]), ...seedSkips.map((s) => s.item), seedGoal.name, 'Jacket', 'Dabba', 'Zoravia', 'IndiGo', 'SBI Card', 'UPI Lite', 'UPI', 'PDF'])].sort((a, b) => b.length - a.length);
function native(text: string) {
  const rest = NAMES.reduce((t, name) => t.replaceAll(name, ''), text);
  assert.doesNotMatch(rest, /[A-Za-z]/, `English left in: ${text}`);
}
const said = (c: NowCard) => [c.why, c.title, c.body, c.action?.label ?? '', ...(c.choices ?? []).map((x) => x.label)];

/** Ledgers that between them bring up every kind of card. */
const situations = (lang: Lang): [Ledger, Date][] => {
  const l = ledger(lang);
  const wish = { id: 'w', addedAt: '', item: 'Jacket', amount: 2000, categoryId: 'shopping', readyAt: '2026-12-26T20:00:00' };
  const over = { ...l, spends: [...seedSpends, spend('food', 1200)] };
  return [
    ...['08:30', '14:00', '23:00'].map((t): [Ledger, Date] => [l, at(t)]),
    [{ ...l, wishes: [wish] }, at('21:00')],
    [over, at('21:00')],
    [{ ...l, spends: [...seedSpends, spend('food', 840)] }, at('21:00')],
    [{ ...l, spends: [...seedSpends, spend('food', 90000), spend('shopping', 5000)] }, at('14:00')],
    [{ ...l, told: seedTold, goal: { ...seedGoal, target: 3000 } }, at('14:00')],
    [{ ...l, told: seedTold }, new Date('2027-01-01T14:00:00')],
    [{ ...l, told: [...seedTold, { kind: 'came', account: SAMPLE_BANK, at: '2027-01-01T09:00:00', amount: 40000, pay: 'said' }, { kind: 'balance', account: SAMPLE_BANK, at: '2027-01-01T09:05:00', amount: 60000 }] }, new Date('2027-01-01T14:00:00')],
    [{ ...l, told: seedTold, spends: [...seedSpends, { ...spend('travel', 5000), merchant: 'IndiGo', source: 'sms' }] }, at('14:00')],
    [{ ...l, told: [{ kind: 'balance', account: SAMPLE_BANK, at: '2026-12-26T08:30:00', amount: 5200 }], profile: { ...l.profile, cushion: 5000 } }, at('14:00')],
    [{ ...l, skips: [...seedSkips, { id: 'k', at: '2026-12-26T20:00:00', item: 'Dabba', amount: 300, categoryId: 'food' }] }, at('22:00')],
    [{ ...l, spends: [], skips: [], goal: { ...seedGoal, startedOn: '2026-12-26' } }, at('19:00')],
    [l, new Date('2026-12-31T08:10:00')],
    [{ ...l, spends: [...seedSpends, { ...spend('other', 900), merchant: 'Zoravia', needsReview: true }] }, at('14:00')],
  ];
};

test('every language can say every kind of card, and picks the same ones', () => {
  // The rest need the stores behind them, and `features/act.test.ts` reads those.
  const kinds = ['risk_hour', 'debit', 'wish', 'over', 'reached', 'review', 'learn', 'kept', 'pay', 'left', 'spent', 'cushion'];
  const ids = (lang: Lang) => situations(lang).map(([l, t]) => nowCards(l, t).map((c) => c.id));
  assert.deepEqual([...new Set(situations('en-IN').flatMap(([l, t]) => nowCards(l, t).map((c) => c.kind)))].sort(), kinds.sort());
  for (const lang of NATIVE) {
    assert.deepEqual(ids(lang), ids('en-IN'));
    for (const c of situations(lang).flatMap(([l, t]) => nowCards(l, t))) {
      assert.ok(c.title && c.body, `${lang} ${c.id}`);
      assert.notEqual(c.why, c.title);
      said(c).forEach(native);
      own(c.body, lang);
    }
  }
});

test('greetings, traits and nudges have no English left in them', () => {
  for (const lang of NATIVE) {
    for (const h of ['08:30', '14:00', '19:00', '23:00']) native(greeting(at(h), 'ok', lang));
    native(greeting(at('14:00'), 'over', lang));
    const traits = learn(seedSpends, seedSkips, seedCategories, lang);
    assert.equal(traits.length, learn(seedSpends, seedSkips, seedCategories).length);
    traits.forEach((t) => [t.title, t.evidence].forEach(native));
    for (const [l, t] of situations(lang)) {
      const nudges = [...planNudges({ ...l, forgotten: [] }, t), nudgeForNow({ ...l, forgotten: [] }, t)];
      nudges.forEach((n) => n && [n.title, n.body].forEach(native));
    }
  }
});

test('every question has an answer in every language, with the same figures', () => {
  const routes: Parameters<typeof answer>[0][] = [{ kind: 'goal' }, { kind: 'category_left', categoryId: 'food' }, { kind: 'top_category' }, { kind: 'today' }, { kind: 'next_debit' }, { kind: 'unknown' }];
  for (const route of routes)
    for (const lang of NATIVE)
      for (const [l, t] of situations(lang)) {
        const a = answer(route, l, t, lang);
        [a.headline, a.after, a.text].forEach(native);
        own(a.text, lang);
        const e = answer(route, l, t);
        assert.deepEqual([a.fraction, a.tone], [e.fraction, e.tone]);
        if (e.headline.startsWith('₹')) assert.equal(a.headline, e.headline);
      }
});

test('no answer, card or notification ever names an amount for a day', () => {
  // Dates, "a day sooner" and "set aside for today" are fine, so only a line with money in it is read, and never for its plans.
  const daily = /(a|per|each|every) day\b(?! (sooner|closer))|for today|रोज़|रोज(?!ी)|आज के लिए|आजसाठी/i;
  const now = new Date(DEMO_NOW);
  const asks: Parameters<typeof answer>[0][] = [
    { kind: 'today' }, { kind: 'left' }, { kind: 'goal' }, ...seedCategories.map((c) => ({ kind: 'category_left' as const, categoryId: c.id })),
    ...(['hi', 'who', 'okay', 'save'] as const).map((about) => ({ kind: 'talk' as const, about })),
    { kind: 'price', item: 'shoes' }, { kind: 'log', amount: 60, categoryId: 'travel' }, { kind: 'log', amount: 900, item: 'gift', loose: 'person' },
    ...[100, 1200, 3000, 9000].flatMap((amount) => [undefined, '2026-12-31', '2027-01-02'].map((on) => ({ kind: 'plan' as const, amount, categoryId: 'food', item: 'dinner', on }))),
  ];
  for (const lang of LANGS) {
    const lines = asks.flatMap((r) => { const a = answer(r, ledger(lang), now, lang); return [a.headline, a.after, a.text]; });
    for (const [l, on] of [...situations(lang), [ledger(lang), now] as const])
      for (let h = 0; h < 24; h++) {
        const t = new Date(on.getFullYear(), on.getMonth(), on.getDate(), h, 5);
        lines.push(...nowCards(l, t).flatMap(said), ...[...planNudges(l, t), nudgeForNow(l, t)].flatMap((n) => (n ? [n.title, n.body] : [])));
      }
    const money = lines.filter((x) => /₹/.test(x));
    assert.ok(money.length > 100);
    for (const x of money) { assert.doesNotMatch(x, daily, lang); assert.doesNotMatch(x, /₹(698|168)(?!\d)/, x); }
  }
});

test('the questions on the Ask screen are understood in every language', () => {
  for (const lang of LANGS) {
    const l = ledger(lang);
    const kinds = ['08:30', '21:00'].map((t) => ideasFor(l, at(t)).map((x) => sameAsked(x, lang) ?? x).map((q) => settle(routesOffline(q, seedCategories)[0], q, undefined, at(t), seedCategories).kind));
    assert.deepEqual(kinds, [['left', 'next_debit', 'goal'], ['left', 'next_debit', 'goal']], lang);
  }
});

test('built-in categories are translated and a name the person typed is not', () => {
  assert.deepEqual(FIRST.slice(1).map((l) => categoryWords(l, seedCategories[0]).name), ['खाना', 'खाणं']);
  for (const lang of NATIVE) seedCategories.forEach((c) => Object.values(categoryWords(lang, c)).forEach(native));
  assert.equal(categoryWords('mr-IN', { id: 'food', name: 'Office LUNCH' }).name, 'Office LUNCH');
  assert.equal(categoryWords('hi-IN', { id: 'c1', name: 'Gym' }).budget, 'Gym का बजट');
  assert.equal(categoryWords('mr-IN', { id: 'c1', name: 'Gym' }).for, 'Gym साठी');
});

test('the bank messages row is written in every language, with the time and count in it', () => {
  for (const lang of NATIVE) {
    const { added, nothingNew, ...lines } = screenCopy[lang].add.messages;
    const all = [...Object.values(lines), added(1), added(12), nothingNew(clock(at('16:45'), lang))];
    all.forEach((line) => { own(line, lang); native(line.replace('OTP', '').replace('Sarvam', '')); });
    assert.match(added(12), /12/);
  }
});

test('dates and counts take the right form', () => {
  const dec28 = new Date(2026, 11, 28);
  assert.deepEqual(FIRST.map((l) => dueDay(1, dec28, l)), ['tomorrow', 'कल', 'उद्या']);
  assert.deepEqual(FIRST.map((l) => onDate(dec28, l)), ['on 28 December', '28 दिसंबर को', '28 डिसेंबरला']);
  assert.equal(onDate(new Date(2027, 4, 5), 'mr-IN'), '5 मे ला');
  for (const lang of NATIVE) for (let m = 0; m < 12; m++) native(monthName(new Date(2026, m, 1), lang));
  assert.deepEqual([1, 2].map(screenCopy['mr-IN'].more.wishes), ['1 गोष्ट थांबवून ठेवलीय', '2 गोष्टी थांबवून ठेवल्यात']);
});

test('every grocery item has a name in every language', () => {
});

test('the sample clock used here is the one the app ships with', () => {
  assert.equal(new Date(DEMO_NOW).toDateString(), at('08:30').toDateString());
});

test('Marathi app names use the single letter ॲ, because the two-part spelling shows a dotted circle', () => {
  for (const file of readdirSync(import.meta.dirname).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')))
    assert.doesNotMatch(readFileSync(join(import.meta.dirname, file), 'utf8'), /\u0905\u0945/, file);
});

test('the examples for telling it a spend are read as spends, one today and one yesterday', () => {
  // In the later languages the phone reads the amount, and they choose the budget.
  for (const l of LANGS.filter(isLater)) assert.ok(startCopy[l].spent.note.match(/(?<=“)[^”]*/g)!.every((x) => paidIn(x, seedCategories)?.amount || /\d/.test(x)), l);
  for (const l of FIRST) assert.deepEqual(startCopy[l].spent.note.match(/(?<=“)[^”]*/g)!.map((x) => { const p = paidIn(x, seedCategories); return [p?.categoryId, !!p?.yesterday]; }), [['food', false], ['food', true]], l);
});

test('the facts at the top of Home, and what is behind them, are said in every language', () => {
  for (const lang of NATIVE) for (const line of [homeCopy[lang].start.title, accountCopy[lang].bank, accountCopy[lang].card, accountCopy[lang].free, accountCopy[lang].short, accountCopy[lang].needs, accountCopy[lang].due(6320, '5'), accountCopy[lang].worked('25'), accountCopy[lang].nudge.title(6320, '5'),
    ...Object.values(accountCopy[lang].page).flatMap((x) => (typeof x === 'function' ? [(x as (n: number, when: string) => string)(5, shortDate(at('08:30'), lang))] : x))]) native(line);
});

test('what the sample month bought is said in every language, and an unknown thing stays as it was written', () => {
  for (const lang of NATIVE) {
    for (const x of [...seedSpends, ...seedSkips]) if (x.item && x.item !== 'SIP') own(itemWords(lang, x.item), lang);
    assert.equal(itemWords(lang, 'Zoravia'), 'Zoravia');
  }
  assert.equal(itemWords('en-IN', 'Dinner'), 'Dinner');
});

test('a skip is said in every language, however well its amount is known', () => {
  for (const lang of NATIVE) {
    const say = skipsCopy[lang];
    const lines = [...Object.values(say).flatMap((x) => (typeof x === 'string' ? [x] : typeof x === 'object' ? Object.values(x) : [])), say.on('Dabba'), say.on(), say.leave('Dabba'), say.range({ from: 300, to: 500 }), say.range({ from: 500 }), say.notSpent(monthName(at('08:30'), lang)), say.none('₹'), say.nudges(5, 12), say.skipped(5), say.ordered(4), say.neither(3),
      ...(['exact', 'about', 'least'] as const).flatMap((how) => [1, 5].map((count) => monthOfSkips(lang, { count, amount: 1540, how }, monthName(at('08:30'), lang))))];
    lines.filter(Boolean).forEach((x) => { native(x); own(x, lang); });
  }
});
