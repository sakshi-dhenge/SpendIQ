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
    arrived: ['has my salary come?', 'salary aa gayi kya', 'पगार जमा झाला का?'],
    payday: ['What is my next payday?', 'When is my next payday?', 'अगली सैलरी कब आएगी?', 'पगार कधी येणार?', 'meri salary kab aayegi?'], over: ['Which budgets have I crossed?', 'How much over am I in total?'], due: ['Any bills due before New Year?', 'what is due this week?', 'इस महीने कौन से बिल हैं?'],
    on_card: ['How much of it was on my credit card?', 'card se kitna kharch hua?', 'कार्ड से कितना खर्च हुआ?'],
    lasts: ['Will my money last till payday?', 'is it enough till salary?', 'क्या पैसे सैलरी तक चलेंगे?', 'पगारापर्यंत पैसे पुरतील का?', 'mahine ke end tak paise chalenge?'],
  })) for (const heard of all) assert.equal(factIn(heard, NOW), fact, heard);
  for (const heard of ['Where did my salary go?', 'my rent is 12000', 'how much is left till salary?', 'What did I spend on food last month?', 'can I rent a car for 3000?', 'when is my card bill due?', 'which card should I use on Amazon?']) assert.equal(factIn(heard, NOW), undefined, heard);
});

test('each has a whole answer in three languages, whatever the phone knows', () => {
  const poor = { ...l, spends: [], told: [], profile: { ...l.profile, monthlyPay: 0 } } as World;
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) for (const world of [l, poor]) for (const fact of ['rent', 'pay', 'lasts', 'arrived', 'over', 'on_card', 'due'] as const) {
    const a = factAnswer(fact, world, NOW, lang, 'due before new year');
    if (a) assert.doesNotMatch(`${a.headline} ${a.after} ${a.text}`, /undefined|NaN|-₹|₹-/, `${lang} ${fact}`);
    else assert.equal(world === poor && ['lasts', 'on_card'].includes(fact), true, fact);
  }
  assert.equal(factAnswer('pay', l, NOW, 'en-IN')?.headline, '₹60,000');
});
