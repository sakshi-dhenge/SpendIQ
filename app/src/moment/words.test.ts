import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from '../core/seed.ts';
import { dayTotals, weigh } from '../core/money.ts';
import type { Lang, Spend } from '../core/types.ts';
import { widgetOn } from '../guard/widget.ts';
import { momentCopy } from '../i18n/moment.ts';
import { widgetCopy } from '../i18n/widget.ts';
import { categoryWords } from '../i18n/words.ts';
import { pillFor } from './pillData.ts';

const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
const food = seedCategories[0];
const over: Spend = { id: 'o', at: '2026-12-20T13:00:00', merchant: 'x', amount: 1000, categoryId: 'food', source: 'voice' };
/** Money for a day or per day, and money counted in days. "Set aside for today" is their own plan, so it may stay. */
const DAILY = /a day\b|per day|for today|today[’']s|days of|tomorrow has|रोज़|रोज|आज के|आजच|आजसाठी|दिन के|दिन का पैसा|दिवसां|दिवसाचे|कल के लिए|उद्यासाठी/i;

/** Every line of a copy table, with each sentence built from the same made-up values. */
function lines(lang: Lang): string[] {
  const c = momentCopy[lang];
  const w = categoryWords(lang, food);
  return [
    ...[...Object.values(c), ...Object.values(widgetCopy[lang])].filter((x) => typeof x === 'string'),
    ...Object.values(widgetCopy[lang].pin),
    ...[340, 0].flatMap((n) => [c.leaves(n, w), c.notWas(n, 840, w), c.leftAfter(n, w), c.leftNow(n, w), c.stays(n, w)]),
    c.leftFor(840, w), c.leftOf(840, 5000), c.overOf(840, 5000), c.daysToGo(1), c.daysToGo(6), c.overBy(210, w), c.nowOver(210, w), c.kept(500, w), c.kept(500),
    ...[true, false].flatMap((fits) => [[0, 700], [0, 0], [210, -210]].map(([overBy, left]) => c.spoken({ item: 'Biryani', fits, overBy, left }, w))),
  ];
}

test('nothing on the pill, the card, the widget or read aloud is an amount for a day', () => {
  for (const lang of LANGS) {
    const said = lines(lang).filter((x) => x !== momentCopy[lang].setAside);
    for (const spends of [seedSpends, [...seedSpends, over]]) {
      for (const date of ['2026-12-26T21:00:00', '2026-12-31T21:00:00', '2027-01-01T09:00:00']) {
        const t = new Date(date);
        for (const k of seedCategories) {
          const { month, today } = dayTotals(k, spends, t);
          const p = pillFor(k, month, today);
          said.push(p.text, p.label, p.spent, p.title, p.detail);
        }
        const note = { id: 'n', at: date, categoryId: 'food', words: 'dal', shown: 0 };
        const day = widgetOn({ demo: false, categories: seedCategories, spends, goal: seedGoal, skips: seedSkips, profile: { lang } }, [note], t);
        said.push(day.caption, day.detail, ...day.notes.map((n) => n.detail));
      }
    }
    for (const x of said) assert.doesNotMatch(x, DAILY, lang);
  }
});

test('the alert over other apps is in English, whatever the app speaks', () => {
  for (const k of seedCategories) {
    const { month, today } = dayTotals(k, seedSpends, new Date('2026-12-26T21:00:00'));
    assert.doesNotMatch(JSON.stringify(pillFor(k, month, today)), /[\u0900-\u097F]/);
  }
});

test('the card says what the budget would have, in every language', () => {
  const v = weigh(500, food, seedSpends, seedProfile, seedGoal, seedSkips, new Date('2026-12-26T21:00:00'));
  const say = LANGS.map((lang) => [momentCopy[lang], categoryWords(lang, food)] as const);
  assert.deepEqual(say.map(([c, w]) => c.leaves(v.after.left, w).replaceAll('\u00a0', ' ')), ['This leaves ₹340 for food.', 'इसके बाद खाने के लिए ₹340 बचेंगे।', 'यानंतर खाण्यासाठी ₹340 उरतील.']);
  assert.deepEqual(say.map(([c, w]) => c.notWas(v.after.left, v.before.left, w).replaceAll('\u00a0', ' ')), ['Food goes from ₹840 to ₹340.', 'खाने के लिए ₹840 की जगह ₹340 बचेंगे।', 'खाण्यासाठी ₹840 ऐवजी ₹340 उरतील.']);
});
