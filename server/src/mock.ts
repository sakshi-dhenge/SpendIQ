import { offlineJob } from '../../app/src/core/shopJob.ts';
import { samplePlaces } from '../../app/src/services/types.ts';
import { offlineReply } from './conversation.ts';
import { guessCategory, parsePurchase } from '../../app/src/services/parse.ts';
import { sampleTips } from '../../app/src/services/sampleTips.ts';
import { type Row, toSpend } from './documents.ts';
import type { CategoryHint, DocumentKind, Provider, Understood } from './provider.ts';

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
  hear: async () => ({ heard: 'What is left for food?' }),
  understand: async (text, _lang, categories) => parsed(text, categories),
  agent: async () => ({ answer: { say: '', show: [] } }),
  converse: async (question) => offlineReply(question),
  closer: async () => ({ rows: [], title: '' }),
  answer: async (heard) => ({ heard, answer: null }),

  places: async (names) => samplePlaces(names),

  advise: async (sheet) => sampleTips(sheet),

  shop: async (heard) => ({ heard, job: offlineJob(heard) }),

  speak: async () => null,

  readDocument: async (_file, kind, categories) => ({
    spends: SAMPLES[kind].map((row) => {
      const guess = guessCategory(row.hint, categories);
      return toSpend(row, kind, guess ?? categories[0].id, guess !== undefined);
    }),
  }),
};
