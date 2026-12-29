import { inEvery } from './every.ts';

/** The live demo's guide, beside the names and sentences it shares with `tour.ts`. English in every language until these are translated. */
const en = {
  /** The bank's message, and what SpendIQ makes of it. */
  after: { name: 'After you pay', text: 'Tap Pay. The bank’s message comes, SpendIQ counts it, and says what’s left now.' },
  /** The line that everything else is folded behind. */
  more: 'What else it does',
  /** Heard after the name of a row they have opened. */
  tried: 'Tried',
};

export const heroCopy = inEvery<typeof en>('heroCopy', { 'en-IN': en, 'hi-IN': en, 'mr-IN': en });
