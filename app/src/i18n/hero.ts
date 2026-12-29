import { inEvery } from './every.ts';

/** The live demo's guide, beside the names and sentences it shares with `tour.ts`. English in every language until these are translated. */
const en = {
  /** From wherever a row has taken the phone. */
  home: 'Back to Home',
  notify: { name: 'Smart notifications', text: 'A bill, a renewal or a low budget, told in time with one thing to do.' },
  gather: { name: 'Automatic tracking', text: 'Reads bank texts and emails securely. Add statements or UPI Lite screenshots.' },
  /** Heard after the name of a row they have opened. */
  tried: 'Tried',
};

export const heroCopy = inEvery<typeof en>('heroCopy', { 'en-IN': en, 'hi-IN': en, 'mr-IN': en });
