import { offlineJob } from '../../app/src/core/shopJob.ts';
import { samplePlaces } from '../../app/src/services/types.ts';
import { routesOffline } from '../../app/src/services/route.ts';
import { guessCategory, parsePurchase } from '../../app/src/services/parse.ts';
import { sampleTips } from '../../app/src/services/sampleTips.ts';
import { type Row, toSpend } from './documents.ts';
import type { CategoryHint, DocumentKind, Provider, Topic, Understood } from './provider.ts';

const SAMPLE_PURCHASE = 'Chicken biryani, five hundred rupees';
const SAMPLE_QUESTION = 'What is left for food?';
const SAMPLE_ANSWERS: Record<Topic, string> = {
  goal: 'Goa with my college friends by February, around twenty-two thousand',
  money: 'Salary on the 1st, rent eight thousand, and I send five thousand home',
};

/**
 * Made-up. The hint picks the category and is never returned. The 23 December Uber is also in the app's demo month,
 * so importing the statement there shows one payment being counted once.
 */
const SAMPLES: Record<DocumentKind, Row[]> = {
  statement: [
    { at: '2026-12-19', merchant: 'Zepto', amount: 412, ref: '635301284417', hint: 'groceries' },
    { at: '2026-12-20', merchant: 'Zomato', amount: 367, ref: '635402917730', hint: 'food' },
    { at: '2026-12-21', merchant: 'Myntra', amount: 1299, ref: '635511846205', hint: 'shopping' },
    { at: '2026-12-22', merchant: 'Rahul Patil', amount: 750, ref: '635620493318', hint: '' },
    { at: '2026-12-23', merchant: 'Uber', amount: 259, ref: '635718250946', hint: 'cab' },
    { at: '2026-12-24', merchant: 'Indian Oil', amount: 600, ref: '635809374162', hint: 'petrol' },
  ],
  upi_lite: [
    { at: '2026-12-24T08:52:00', merchant: 'Metro Card Recharge', amount: 200, hint: 'metro' },
    { at: '2026-12-24T17:15:00', merchant: 'Chai Point', amount: 40, hint: 'chai' },
    { at: '2026-12-25T11:06:00', merchant: 'Sai Kirana Store', amount: 145, hint: 'groceries' },
    { at: '2026-12-25T18:31:00', merchant: 'Balaji Snacks', amount: 60, hint: 'snack' },
  ],
  receipt: [{ at: '2026-12-25T19:42:00', merchant: 'Reliance Smart Bazaar', amount: 684, hint: 'groceries' }],
};

/** The app's own offline reading. Live mode falls back to it. */
export const parsed = (text: string, categories: CategoryHint[]): Understood => ({
  ...parsePurchase(text, categories),
  confident: guessCategory(text, categories) !== undefined,
});

/** Offline and deterministic: the same input always gives the same answer. */
export const mockProvider: Provider = {
  understand: async (said, _lang, categories) => parsed(typeof said === 'string' ? said : SAMPLE_PURCHASE, categories),

  route: async (said, _lang, categories) => {
    const heard = typeof said === 'string' ? said : SAMPLE_QUESTION;
    const [route, ...more] = routesOffline(heard, categories);
    return { heard, route, more };
  },

  // The app reads the words with its own offline reader.
  answer: async (said, _lang, asked) => ({ heard: typeof said === 'string' ? said : SAMPLE_ANSWERS[asked], answer: null }),

  places: async (names) => samplePlaces(names),

  advise: async (sheet) => sampleTips(sheet),

  shop: async (said) => {
    const heard = typeof said === 'string' ? said : 'Doodh, ande aur bread, aaj raat kahan sasta padega?';
    return { heard, job: offlineJob(heard) };
  },

  speak: async () => null,

  readDocument: async (_file, kind, categories) => ({
    spends: SAMPLES[kind].map((row) => {
      const guess = guessCategory(row.hint, categories);
      return toSpend(row, kind, guess ?? categories[0].id, guess !== undefined);
    }),
  }),
};
