import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isLater, LANGS, type Lang } from '../../core/langs.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import type { Spend } from '../../core/types.ts';
import { agentCopy } from '../../i18n/agent.ts';
import { languageCopy } from '../../i18n/language.ts';
import { loadWords } from '../../i18n/load.ts';
import { maskWords, newNames } from '../names.ts';
import { calls, says, server, watch } from './pretend.ts';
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
  assert.equal(server.asked.length, 3);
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

test('a question in another language is put into plain English for the phone, which then works out the same as for an English one', async () => {
  const ENGLISH: Record<string, string> = {
    'எனக்கு 50000 போனஸ் வந்தால் என்ன செய்யணும்?': 'What should I do if I get a bonus of ₹50,000?',
    'मला वाटेल ते विचारतो, पैसे उरले तर?': 'Do I have any money lying idle?',
    'nanna dudda elli idabeku?': 'So where should it go?',
    'ਖਾਣੇ ਲਈ ਕਿੰਨਾ ਬਚਿਆ ਹੈ?': 'How much is left for food?',
    'আমি ৫০০ টাকা দিয়েছি': 'I paid ₹500 for food',
    'నాకు 7000 కావాలి': 'I need 9000',
  };
  // A letter with a dot below can be written in two ways, and the phone sends one of them.
  server.plain = (heard) => Object.entries(ENGLISH).find(([own]) => own.normalize('NFC') === heard.normalize('NFC'))?.[1];
  const seen = () => server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n');
  try {
    const ask = talking('ta-IN');
    server.replies = [says('சரி.')];
    const own = 'எனக்கு 50000 போனஸ் வந்தால் என்ன செய்யணும்?';
    await ask(own);
    assert.match(seen(), /₹50,000 comes once/);
    assert.equal(server.asked[0].heard, own, 'he reads their own words');
    server.replies = [says('ठीक.')];
    const then = talking('mr-IN');
    await then('मला वाटेल ते विचारतो, पैसे उरले तर?');
    assert.match(seen(), /₹10,531 is free to save/);
    server.replies = [says('Sari.')];
    await then('nanna dudda elli idabeku?');
    assert.match(seen(), /move the ₹10,531 that is free/, 'a question after it knows what was asked before');
    server.replies = [says('ਠੀਕ ਹੈ।')];
    await talking('pa-IN')('ਖਾਣੇ ਲਈ ਕਿੰਨਾ ਬਚਿਆ ਹੈ?');
    assert.match(seen(), /₹840/);
    server.replies = [says('ঠিক আছে।')];
    const paid = await talking('bn-IN')('আমি ৫০০ টাকা দিয়েছি');
    assert.ok(!paid.cards.some((c) => c.is === 'done') && !server.asked[0].steps.some((s) => s.calls.some((c) => c.name === 'do')), 'nothing is done from the English of it');
    server.replies = [says('సరే.')];
    await talking('te-IN')('నాకు 7000 కావాలి');
    assert.equal(server.asked[0].steps.length, 0, 'a figure that got lost makes the English worthless');
  } finally { server.plain = undefined; }
});

test('without that English he answers as before', async () => {
  server.plain = () => { throw new Error('too slow'); };
  server.replies = [says('சாப்பாட்டுக்கு இந்த மாதம் ₹5,160 செலவாச்சு.')];
  try { assert.equal((await talking('ta-IN')('சாப்பாட்டுக்கு எவ்வளவு செலவு?')).by, 'ai'); } finally { server.plain = undefined; }
});
