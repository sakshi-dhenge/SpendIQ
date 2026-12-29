import type { shareCopy as Copy } from '../shared.ts';
import { rupees } from '../../core/format.ts';
import { at } from './forms.ts';

export const shareCopy: (typeof Copy)['en-IN'] = {
  compare: (item, price) => (price ? `${rupees(price)} · ഇതുപോലുള്ള ${item} താരതമ്യം ചെയ്യുക` : `${item} വില താരതമ്യം ചെയ്യുക`),
  lowest: 'ഞാൻ കണ്ടതിൽ ഏറ്റവും കുറഞ്ഞ വില ഇതാണ്.',
  others: (n, shop) => `അടുത്ത കുറഞ്ഞ വില ${at(shop)}, ${rupees(n)}.`,
  less: (n) => `നിങ്ങൾ അയച്ച വിലയെക്കാൾ ${rupees(n)} കുറവ്.`,
  ask: 'എന്താണ് നോക്കുന്നത്, വില എത്ര?',
};
