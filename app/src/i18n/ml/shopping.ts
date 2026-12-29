import type { packUnits as Units, productNames as Names, shoppingCopy as Copy } from '../shopping.ts';
import { rupees } from '../../core/format.ts';
import { at, isIn, turned } from './forms.ts';

export const productNames: (typeof Names)['en-IN'] = {
  milk: 'പാൽ', eggs: 'മുട്ട', bread: 'ബ്രെഡ്', atta: 'ആട്ട', rice: 'അരി', dal: 'പരിപ്പ്', paneer: 'പനീർ', curd: 'തൈര്', butter: 'ബട്ടർ', oil: 'എണ്ണ', sugar: 'പഞ്ചസാര', tea: 'ചായപ്പൊടി',
  coffee: 'കാപ്പിപ്പൊടി', salt: 'ഉപ്പ്', onions: 'സവാള', potatoes: 'ഉരുളക്കിഴങ്ങ്', tomatoes: 'തക്കാളി', bananas: 'പഴം', apples: 'ആപ്പിൾ', poha: 'അവൽ', soap: 'സോപ്പ്', detergent: 'സോപ്പുപൊടി',
  biscuits: 'ബിസ്കറ്റ്', pizza: 'പിസ്സ', shoes: 'ഷൂസ്', headphones: 'ഹെഡ്ഫോൺ', earbuds: 'ഇയർബഡ്സ്', phone: 'ഫോൺ', shirt: 'ഷർട്ട്', backpack: 'ബാക്ക്പാക്ക്', running: 'റണ്ണിങ്',
};

export const packUnits: (typeof Units)['en-IN'] = { g: ['ഗ്രാം', 'കിലോ'], ml: ['മില്ലി', 'ലിറ്റർ'], pc: ['', ''] };

export const shoppingCopy: (typeof Copy)['en-IN'] = {
  idea: 'പാൽ, മുട്ട, ബ്രെഡ് എവിടെയാണ് വില കുറവ്?',
  list: (xs) => xs.join(', '),
  size: (s) => `സൈസ് ${s}`,
  sample: 'സാമ്പിൾ വില',
  live: 'ഇപ്പോഴത്തെ വില',
  choices: (n, from) => (n === 1 ? `ഒരെണ്ണം കിട്ടി, ${rupees(from)}.` : `${n} എണ്ണമുണ്ട്, വില ${rupees(from)} മുതൽ.`),
  leftAt: (price, left, w) => `${rupees(price)} ആണെങ്കിൽ ${w.for} ${rupees(left)} ബാക്കി.`,
  checking: (n) => (n ? `${n} കടകളിൽ നോക്കുന്നു` : 'കടകളിൽ നോക്കുന്നു'),
  delivered: (shop, n) => `${shop}, ഡെലിവറി ഉൾപ്പെടെ ${rupees(n)}.`,
  at: (shop, noFees) => `${at(shop)}, ${noFees ? 'ഫീസ് കൂട്ടാതെ' : 'ഡെലിവറി ഉൾപ്പെടെ'}`,
  beforeFees: (shop, n) => `${shop}, ഫീസ് കൂട്ടാതെ ${rupees(n)}.`,
  row: {
    waiting: 'നോക്കുന്നു',
    ready: 'വില കിട്ടി',
    fees: (n) => `ഫീസ് ${rupees(n)} ഉൾപ്പെടെ`,
    free: 'ഡെലിവറി ഫ്രീ',
    noFees: 'ഫീസ് കാണിക്കുന്നില്ല',
    missing: (items) => `${items} ഇല്ല`,
    failed: 'നോക്കാൻ പറ്റിയില്ല',
    other: (size) => `${size} മാത്രം`,
  },
  dearerByFees: (shop) => `ഫീസ് കൂട്ടും മുമ്പ് മാത്രമാണ് ${isIn(shop)} വില കുറവ്.`,
  unknownFees: (shop) => `${shop} ഫീസ് കാണിക്കുന്നില്ല, അതുകൊണ്ട് അവിടെ വില കുറവായിരിക്കാം.`,
  leaves: (n, w) => `ഇത് കഴിഞ്ഞാൽ ${w.for} ${rupees(n)} ബാക്കി.`,
  over: (n, w) => `ഇത് ${w.for} ബാക്കിയുള്ളതിനെക്കാൾ ${rupees(n)} കൂടുതലാണ്.`,
  notNow: 'ഇപ്പോൾ വേണ്ട',
  open: (shop) => `${shop} തുറക്കുക`,
  opened: (shop) => `${shop} തുറന്നു.`,
  openedNote: 'ഓരോന്നിലും ടാപ്പ് ചെയ്ത് അവിടെ നോക്കാം. അവരുടെ ആപ്പിൽ നിങ്ങൾ തന്നെ പരിശോധിച്ച് പണം കൊടുക്കണം.',
  now: { title: 'ഇത് ഇപ്പോൾ വേണോ?', body: (left, w, date) => `${turned(date)} വരെ ${w.for} ${rupees(left)} ഉണ്ട്.`, wait: 'പിന്നെ മതി', need: 'ഇപ്പോൾ വേണം' },
  later: { title: (month) => `ഇതിന് നല്ലത് ${month} ആണ്.`, body: 'വില നോക്കിക്കൊണ്ടിരിക്കാം, മാസത്തെ ബജറ്റിൽ ഒതുങ്ങുമ്പോൾ ഒരു തവണ പറയാം.', no: 'വേണ്ട', watch: 'വില ശ്രദ്ധിക്കൂ' },
  watching: { title: (item) => `${item} നോക്കുന്നുണ്ട്.`, under: (n) => `${rupees(n)}-ൽ താഴെ`, body: 'ഒതുങ്ങുമ്പോൾ ഒരു തവണ പറയാം. അതുവരെ നിങ്ങൾ ഒന്നും ചെയ്യേണ്ട.', see: 'എന്റെ ലിസ്റ്റ് കാണാം' },
  noneUnder: (n) => `${rupees(n)}-ൽ താഴെ ഇതുവരെ ഒന്നുമില്ല.`,
  lowest: (shop, n) => `ഏറ്റവും കുറവ് ${at(shop)}, ${rupees(n)}.`,
  notFound: (item) => `${item} കിട്ടിയില്ല.`,
  notHere: 'അവിടെയില്ല',
  notFoundNote: 'എനിക്ക് നോക്കാൻ പറ്റുന്ന ഒരു കടയിലും ഇപ്പോൾ ഇതില്ല.',
  cannot: (item) => `${item} നോക്കാൻ ഇപ്പോൾ പറ്റില്ല.`,
  cannotNote: 'ഇപ്പോൾ ഗ്രോസറി വില താരതമ്യം ചെയ്യാം.',
  unclear: 'എന്താണ് നോക്കേണ്ടത്?',
  unclearNote: '“പാൽ, മുട്ട, ബ്രെഡ്” എന്നോ “3,000-ൽ താഴെ റണ്ണിങ് ഷൂസ്” എന്നോ പറയൂ.',
  failed: 'കടകളുമായി കണക്ട് ചെയ്യാൻ പറ്റിയില്ല.',
  failedNote: 'കുറച്ചു കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കൂ.',
  again: 'വീണ്ടും ശ്രമിക്കാം',
  done: 'കഴിഞ്ഞു',
};
