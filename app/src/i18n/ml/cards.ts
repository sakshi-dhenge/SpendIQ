import type { cardsCopy as Copy, cardWord as Word } from '../cards.ts';
import { rupees } from '../../core/format.ts';

export const cardsCopy: (typeof Copy)['en-IN'] = {
  pay: (card, back) => `${card} വഴി കൊടുത്താൽ ഏകദേശം ${rupees(back)} തിരിച്ചു കിട്ടും.`,
  which: (bank) => `ഇത് ഏത് ${bank} കാർഡാണ്?`,
  whichNote: 'അപ്പോൾ എത്ര തിരിച്ചു തരുമെന്ന് പറയാം.',
  other: 'വേറൊന്ന്', another: (bank) => `വേറെ ${bank} കാർഡ്`, unknown: 'ഇത് എത്ര തിരിച്ചു തരുമെന്ന് എനിക്കറിയില്ല.',
  gives: 'ഇത് തിരിച്ചു തരുന്നത്',
  where: { online: 'ഓൺലൈൻ', shops: 'കടകളിൽ', eat: 'ഫുഡ്, ഗ്രോസറി', rest: 'ബാക്കിയെല്ലാം' },
  upTo: (n) => `മാസം ${rupees(n)} വരെ`, from: (n) => `${rupees(n)} മുതലുള്ള ഓർഡറുകൾക്ക്`,
  none: 'നിങ്ങൾ വാങ്ങുന്ന സ്ഥലങ്ങളിൽ അധികമായി ഒന്നുമില്ല.',
  source: (site, when, bank) => (bank ? `വിവരം: ${site}, നോക്കിയത് ${when}.` : `വിവരം: ${site}, ബാങ്കല്ല. നോക്കിയത് ${when}.`),
};
export const cardWord: (typeof Word)['en-IN'] = 'കാർഡ്';
