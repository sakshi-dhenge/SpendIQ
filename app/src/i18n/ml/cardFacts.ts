import type { cardFactCopy as Copy } from '../cardFacts.ts';
import { rupees } from '../../core/format.ts';
import { on as onDay, turned, within } from './forms.ts';

export const cardFactCopy: (typeof Copy)['en-IN'] = {
  name: (bank) => `${bank} കാർഡ്`,
  owed: {
    after: (card) => `${card}, ആകെ അടയ്ക്കാനുള്ളത്`, none: (card) => `${card}: അടയ്ക്കാൻ ഒന്നുമില്ല.`, paid: (n) => `അവസാന ബിൽ ${rupees(n)} അടച്ചു.`,
    due: (n, on) => `അതിൽ ${rupees(n)} അടയ്ക്കേണ്ട തീയതി ${turned(on)}.`,
  },
  minimum: {
    after: (card) => `${card}, അടയ്ക്കേണ്ട മിനിമം തുക`, bill: (n, on) => `മുഴുവൻ ബിൽ ${rupees(n)}, അടയ്ക്കേണ്ട തീയതി ${turned(on)}. മുഴുവനും അടച്ചാൽ പലിശ വരില്ല.`,
    unknown: 'ബാങ്കിന്റെ മെസേജിൽ മിനിമം തുക ഇല്ല.', none: 'അടയ്ക്കാനുള്ള കാർഡ് ബില്ലൊന്നുമില്ല.',
  },
  limit: { after: (card) => `${card}, ഇനിയും ഉപയോഗിക്കാവുന്നത്`, said: (on) => `${onDay(on)} ബാങ്ക് പറഞ്ഞത്.`, unknown: (card) => `${card}: ലിമിറ്റിൽ എത്ര ബാക്കിയുണ്ടെന്ന് ബാങ്ക് ഇതുവരെ പറഞ്ഞിട്ടില്ല.`, line: (card, n) => `${card}: ${rupees(n)}` },
  since: { after: (card) => `${card}, അവസാന ബില്ലിന് ശേഷം`, none: (card) => `${card}: അവസാന ബില്ലിന് ശേഷം ഒന്നും വാങ്ങിയിട്ടില്ല.` },
  afterBill: { after: 'കാർഡ് ബിൽ കഴിഞ്ഞ് ബാങ്കിൽ ബാക്കി', bill: (n, on) => `ബിൽ ${rupees(n)}, ${within(on)}.` },
  afterCard: { after: 'കാർഡിലെ മുഴുവൻ തുകയും അടച്ചാൽ ബാങ്കിൽ ബാക്കി', bill: (n, on) => `കാർഡിൽ ${rupees(n)} മാത്രം ${within(on)} അടച്ചാൽ മതി.`, card: 'കാർഡ് മുഴുവൻ' },
};
