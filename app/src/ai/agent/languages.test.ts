import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isLater, LANGS, type Lang } from '../../core/langs.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import type { Spend } from '../../core/types.ts';
import { agentCopy } from '../../i18n/agent.ts';
import { languageCopy } from '../../i18n/language.ts';
import { loadWords } from '../../i18n/load.ts';
import { maskWords, newNames } from '../names.ts';
import { calls, ready, says, server, watch } from './pretend.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');

const LATER = LANGS.filter(isLater);
for (const l of LATER) assert.ok(await loadWords(l), `${l} has its words`);
const talking = (lang: Lang, ai = true) => {
  const ctx = { talk: newTalk(), lang, ai, now: () => new Date(DEMO_NOW), ledger: () => ({ categories: seedCategories, spends: seedSpends, skips: seedSkips, wishes: [], goal: seedGoal, profile: { ...seedProfile, lang }, watches: [], told: seedTold, choices: {} }) as unknown as World };
  return async (heard: string) => { server.asked = []; return (await watch((on, signal) => agentFor(ctx)(heard, on, signal))).turn; };
};
const TYPED = 'indha maasam saapaattuku evvalavu selavu aachu';
const SAID = 'Saapaattuku ₹5,160 selavu aachu. Adhula Swiggy dhaan romba adhigam.';

test('with AI off, a question of their own in one of the eight gets one plain line and questions to tap, and those are answered', async () => {
  server.mode = 'mock';
  try {
    for (const lang of LATER) {
      const ask = talking(lang, false);
      const own = await ask(`${languageCopy[lang].title} ${languageCopy[lang].title}?`);
      assert.deepEqual([own.say, own.next, own.lang], [languageCopy[lang].typed, agentCopy[lang].tryThese, lang]);
      for (const q of own.next!) {
        const turn = await ask(q);
        assert.notEqual(turn.say, languageCopy[lang].typed, q);
        assert.equal(turn.lang, lang);
        assert.ok(turn.cards.length, `${lang}: ${q}`);
      }
      assert.equal(server.asked.length, 0);
    }
  } finally { server.mode = 'live'; }
});

test('with AI on, their own words go to it untouched, and the phone never takes an amount in them for a payment', async () => {
  const own = 'சாப்பாட்டுக்கு 500 ரூபாய் செலவு செய்யலாமா?';
  server.replies = [says('சாப்பாட்டுக்கு இந்த மாதம் ₹500 தாராளமாகச் செலவு செய்யலாம்.')];
  const turn = await talking('en-IN')(own);
  assert.deepEqual([server.asked[0].heard, server.asked[0].lang, server.asked[0].steps.length, turn.lang, turn.by], [own, 'ta-IN', 0, 'ta-IN', 'ai']);
  assert.ok(!turn.cards.some((c) => c.is === 'done'));
});

test('an answer in another language or with an amount nobody gave is sent back once', async () => {
  server.replies = [says('You can spend ₹500 on food this month without any trouble.'), says('சாப்பாட்டுக்கு ₹500 செலவு செய்யலாம், மாதம் சரியாக இருக்கும்.')];
  const turn = await talking('ta-IN')('சாப்பாட்டுக்கு 500 ரூபாய் செலவு செய்யலாமா?');
  assert.equal(server.asked.length, 2);
  assert.match(server.asked[1].steps.at(-1)!.results[0].text, /again in Tamil, in Tamil letters/);
  assert.match(turn.say, /^சாப்பாட்டுக்கு/);
});

test('what the server finds a typed question to be in holds for its answer, its next round, and a short question after it', async () => {
  const ask = talking('en-IN');
  server.replies = [{ ...calls(['look', { as: 'total', period: 'this_month', budget: 'food' }]), typed: 'ta-IN' }, { ...says(SAID, ['c1']), typed: 'ta-IN' }];
  const first = await ask(TYPED);
  assert.deepEqual(server.asked.map((r) => [r.lang, r.typed]), [['en-IN', undefined], ['en-IN', 'ta-IN']]);
  assert.equal(first.say, SAID);
  server.replies = [{ ...says('Rapido la inum evvalavum selavu illa, so adhu paravaayilla.'), typed: 'ta-IN' }];
  await ask('Rapido evvalavu');
  assert.equal(server.asked[0].typed, 'ta-IN');
  server.replies = [says('Your month looks fine, with room for one more dinner.')];
  await ask('What should I know about the rest of my month and next month?');
  assert.equal(server.asked[0].typed, undefined);
});

test('an English answer to a question typed in Tamil is sent back', async () => {
  server.replies = [{ ...says('You spent a lot on food this month, most of it on Swiggy.'), typed: 'ta-IN' }, { ...says('Indha maasam saapaattuku romba selavu aachu, adhula Swiggy dhaan adhigam.'), typed: 'ta-IN' }];
  const turn = await talking('en-IN')(TYPED);
  assert.match(server.asked[1].steps.at(-1)!.results[0].text, /again in Tamil typed in English letters/);
  assert.match(turn.say, /^Indha maasam/);
});

test('somebody they pay stays hidden in every alphabet', () => {
  const spends = ['Ramesh Kulkarni', 'Fatima Sheikh'].map((merchant, i): Spend => ({ id: `p${i}`, at: '2026-12-20T10:00:00', merchant, amount: 500, categoryId: 'other', source: 'sms' }));
  const names = { 'রমেশকে ৫০০ দিয়েছি': /রমেশ/, 'ரமேஷுக்கு 500 கொடுத்தேன்': /ரமேஷ்?/, 'రమేష్‌కి 500 ఇచ్చాను': /రమేష్/, 'ರಮೇಶ್‌ಗೆ 500 ಕೊಟ್ಟೆ': /ರಮೇಶ್/, 'രമേശിന് 500 കൊടുത്തു': /രമേശ്?/, 'રમેશને 500 આપ્યા': /રમેશ/, 'ਰਮੇਸ਼ ਨੂੰ 500 ਦਿੱਤੇ': /ਰਮੇਸ਼/, 'ରମେଶଙ୍କୁ 500 ଦେଲି': /ରମେଶ/, 'ஃபாத்திமாவுக்கு 500': /ஃபாத்திமா/ };
  for (const [said, name] of Object.entries(names)) {
    const out = maskWords(said, spends, newNames());
    assert.doesNotMatch(out, name, out);
    assert.match(out, /person_1/, out);
  }
  assert.equal(maskWords('இந்த மாதம் எவ்வளவு செலவு ஆச்சு?', spends, newNames()), 'இந்த மாதம் எவ்வளவு செலவு ஆச்சு?');
});

test('what the English of a question names is looked up, he reads their own words, and nothing is done from it', async () => {
  const own = 'ਖਾਣੇ ਲਈ ਕਿੰਨਾ ਬਚਿਆ ਹੈ?';
  ready('How much is left for food?', [{ name: 'read', args: { topic: 'budgets' } }]);
  server.replies = [says('ਖਾਣੇ ਲਈ ₹840 ਬਚੇ ਹਨ।')];
  const turn = await talking('pa-IN')(own);
  assert.equal(turn.by, 'ai');
  assert.deepEqual([server.asked[0].heard, server.asked[0].full], [own, 'How much is left for food?']);
  assert.match(server.asked[0].steps[0].results[0].text, /₹840/);
  ready('I need 9000', []);
  server.replies = [says('సరే.')];
  await talking('te-IN')('నాకు 7000 కావాలి');
  assert.equal(server.asked[0].full, undefined, 'a figure that got lost makes the English worthless');
  server.prepare = async () => { throw new Error('too slow'); };
  server.replies = [says('சரி, பார்க்கலாம்.')];
  try { assert.equal((await talking('ta-IN')('சாப்பாட்டுக்கு எவ்வளவு செலவு?')).by, 'ai', 'and without it he still answers'); } finally { server.prepare = undefined; }
});
