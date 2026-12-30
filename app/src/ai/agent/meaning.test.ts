import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SAMPLE_NOW, sample as l } from './people.ts';
import type { World } from './context.ts';

const { newTalk } = await import('./context.ts');
const { evidence } = await import('./evidence.ts');
const { judge } = await import('./proof.ts');
const { rupees } = await import('../../core/format.ts');

const now = SAMPLE_NOW;
const proofFor = (of: World = l, at = now) => evidence({ l: of, now: at, talk: newTalk(), ran: [], given: new Set() });

/** What is so in the sample month, with the way a person would say it in English, in Hindi typed in English letters, and in Hindi. */
const ROLES: Record<string, [amount: number, en: (n: string) => string, roman: (n: string) => string, hi: (n: string) => string]> = {
  inBank: [32730, (n) => `You have ${n} in the bank.`, (n) => `Aapke bank mein ${n} hain.`, (n) => `आपके बैंक में ${n} हैं।`],
  cardOwed: [8460, (n) => `You owe ${n} on your cards.`, (n) => `Cards par ${n} dena baaki hai.`, (n) => `कार्ड पर ${n} देना बाकी है।`],
  cardBill: [6320, (n) => `Your SBI Card bill is ${n}, due on 5 January.`, (n) => `SBI Card ka bill ${n} hai, 5 January tak.`, (n) => `SBI Card का बिल ${n} है, 5 जनवरी तक।`],
  minimum: [320, (n) => `The minimum due on the card is ${n}.`, (n) => `Card ka minimum due ${n} hai.`, (n) => `कार्ड का मिनिमम ड्यू ${n} है।`],
  free: [13731, (n) => `${n} is free to save now.`, (n) => `${n} abhi bachane ke liye free hain.`, (n) => `${n} अभी बचाने के लिए फ़्री हैं।`],
  goalSaved: [6050, (n) => `You have put aside ${n} for Goa.`, (n) => `Goa ke liye ${n} jama hain.`, (n) => `गोवा के लिए ${n} जमा हैं।`],
  pay: [40000, (n) => `Your monthly pay is ${n}.`, (n) => `Aapki salary ${n} hai.`, (n) => `आपकी सैलरी ${n} है।`],
  usual: [21602, (n) => `A usual month takes ${n}.`, (n) => `Aam mahine mein ${n} jaate hain.`, (n) => `आम महीने में ${n} जाते हैं।`],
  stays: [18398, (n) => `${n} of January's pay stays over.`, (n) => `January ki salary se ${n} bachenge.`, (n) => `जनवरी की सैलरी से ${n} बचेंगे।`],
  foodSpent: [5160, (n) => `Food took ${n} this month.`, (n) => `Food par is mahine ${n} gaye.`, (n) => `खाने पर इस महीने ${n} गए।`],
  foodLeft: [840, (n) => `${n} is left in Food.`, (n) => `Food mein ${n} bache hain.`, (n) => `खाने में ${n} बचे हैं।`],
  allLeft: [4190, (n) => `${n} is left in all the budgets together.`, (n) => `Sab budgets mein milakar ${n} bache hain.`, (n) => `सब बजट में मिलाकर ${n} बचे हैं।`],
  emi: [2400, (n) => `Your EMI is ${n} a month.`, (n) => `Aapki EMI ${n} hai.`, (n) => `आपकी ईएमआई ${n} है।`],
};
/** The bill is owed on the card, so this one is true. */
const ALSO_SO = new Set(['cardOwed cardBill']);
test('any true figure told as another one is caught, and told as itself it passes, in three languages', () => {
  const proof = proofFor();
  for (const lang of [1, 2, 3] as const) {
    const passed: string[] = [];
    let swapped = 0;
    for (const [a, role] of Object.entries(ROLES)) for (const [b, [amount]] of Object.entries(ROLES)) {
      const say = role[lang](rupees(amount));
      const { bad } = judge(say, proof);
      if (a === b) assert.deepEqual(bad, [], say);
      else { swapped++; if (!bad.length && !ALSO_SO.has(`${a} ${b}`)) passed.push(say); }
    }
    assert.equal(swapped, 156);
    assert.deepEqual(passed, []);
  }
});

