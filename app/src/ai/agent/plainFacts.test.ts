import assert from 'node:assert/strict';
import { test } from 'node:test';
import { earlierSpends } from '../../core/seedEarlier.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import type { World } from './context.ts';
import './pretend.ts';

const { factAnswer, factIn } = await import('./plainFacts.ts');

const NOW = new Date(DEMO_NOW);
const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, goal: seedGoal, profile: { ...seedProfile, monthlyPay: 60_000 }, told: seedTold, choices: {}, watches: [] } as unknown as World;

test('questions about the rent, the pay and whether it lasts are told apart from questions about spending', () => {
  for (const [fact, all] of Object.entries({
    rent: ['How much is my rent?', 'किराया कितना है?', 'माझं भाडं किती आहे?', 'when is my rent due?'],
    pay: ['What is my salary?', 'how much do I earn?', 'मेरी सैलरी कितनी है?', 'माझा पगार किती?'],
    lasts: ['Will my money last till payday?', 'is it enough till salary?', 'क्या पैसे सैलरी तक चलेंगे?', 'पगारापर्यंत पैसे पुरतील का?', 'mahine ke end tak paise chalenge?'],
  })) for (const heard of all) assert.equal(factIn(heard), fact, heard);
  for (const heard of ['Where did my salary go?', 'my rent is 12000', 'how much is left till salary?', 'What did I spend on food last month?', 'पगार कधी येणार?', 'can I rent a car for 3000?']) assert.equal(factIn(heard), undefined, heard);
});

test('each has a whole answer in three languages, whatever the phone knows', () => {
  const poor = { ...l, spends: [], told: [], profile: { ...l.profile, monthlyPay: 0 } } as World;
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) for (const world of [l, poor]) for (const fact of ['rent', 'pay', 'lasts'] as const) {
    const a = factAnswer(fact, world, NOW, lang);
    if (a) assert.doesNotMatch(`${a.headline} ${a.after} ${a.text}`, /undefined|NaN|-₹|₹-/, `${lang} ${fact}`);
    else assert.equal(world === poor && fact === 'lasts', true);
  }
  assert.equal(factAnswer('pay', l, NOW, 'en-IN')?.headline, '₹60,000');
});
