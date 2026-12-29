import type { whereCopy as Copy } from '../where.ts';
import { rupees } from '../../core/format.ts';
import { at, of } from './forms.ts';

const ORDERS = ['food_app', 'quick', 'online'];

export const whereCopy: (typeof Copy)['en-IN'] = {
  title: 'പണം എവിടെ പോയി',
  all: 'എല്ലാ സ്ഥലങ്ങളും കാണാം',
  rest: 'ബാക്കിയെല്ലാം',
  none: 'ഈ മാസം ഇതുവരെ ചെലവില്ല',
  spentIn: (month) => `${of(month)} ചെലവ്`,
  times: (kind, n) => `${n} ${ORDERS.includes(kind) ? 'ഓർഡർ' : kind === 'cab' ? 'റൈഡ്' : 'പേയ്മെന്റ്'}`,
  most: (name, total, times) => `കടകളിലും ആപ്പുകളിലും ഏറ്റവും കൂടുതൽ ചെലവായത് ${name}: ${rupees(total)}, ${times}.`,
  line: (name, total, times) => `${name} ${rupees(total)}, ${times}`,
  loose: { health: 'ഹെൽത്ത്', fun: 'സിനിമ, വിനോദം', bills: 'ബില്ലുകൾ', people: 'ആളുകൾ', cash: 'ക്യാഷ്', local: 'മറ്റു കടകൾ', unsorted: 'തരംതിരിച്ചിട്ടില്ല' },
  tag: {
    food_app: 'ആപ്പ്', eating_out: 'ഹോട്ടൽ', quick: 'ഡെലിവറി', grocery: 'കട', online: 'ഓൺലൈൻ', store: 'കട', cab: 'റൈഡ്', travel: 'യാത്ര', fuel: 'പെട്രോൾ, ഡീസൽ', health: '', fun: '', subscription: 'സബ്സ്ക്രിപ്ഷൻ',
    bills: 'ബിൽ', loan: 'തിരിച്ചടവ്', insurance: 'പ്രീമിയം', invest: 'നിക്ഷേപം', person: '', cash: '', local: '',
  },
  outside: (n) => `ഇതിൽ ${rupees(n)} നിങ്ങളുടെ ബജറ്റുകൾക്ക് പുറത്താണ്.`,
  move: { to: (name) => `${name} എവിടെ ചേർക്കണം`, none: 'ബജറ്റ് ഇല്ല', done: (name, to) => (to ? `${name} ഇപ്പോൾ ${to} ബജറ്റിലാണ്, അടുത്ത തവണയും അവിടെത്തന്നെ ചേരും.` : `${name} ഇപ്പോൾ ഒരു ബജറ്റിലും ഇല്ല.`), hint: 'ഒന്നിൽ ടാപ്പ് ചെയ്ത് അത് എന്താണെന്ന് പറയൂ, ഞാൻ ഓർത്തുവെക്കാം.', ai: 'AI തരംതിരിച്ചത്' },
  sheet: { other: 'മറ്റുള്ളവ', none: 'ബജറ്റ് ഇല്ല', invest: 'നിക്ഷേപം', loan: 'ലോൺ', insurance: 'ഇൻഷുറൻസ്', once: (to) => `ഇത് മാത്രം ഇപ്പോൾ ${to} ബജറ്റിൽ.`, earlier: (n) => `മുമ്പ് ${n} എണ്ണം കൂടി`, split: 'മറ്റുള്ളവരുമായി പങ്കിടാം', less: 'ഒരാളെ കുറയ്ക്കുക', more: 'ഒരാളെ കൂട്ടുക' },
  apartTitle: 'വേറെയായി വെച്ചവ',
  apartNote: 'ഈ പേയ്മെന്റുകൾ ചെലവിൽ കൂട്ടിയിട്ടില്ല.',
  apart: { goal: 'ലക്ഷ്യത്തിന് കൊടുത്തത്', invest: 'നിക്ഷേപം', loan: 'EMI, ലോൺ', insurance: 'ഇൻഷുറൻസ്', subscription: 'പതിവ് പേയ്മെന്റുകൾ' },
  paidFor: { invest: (when) => `നിക്ഷേപം, ${when}`, loan: (when) => `EMI-ക്കും ലോണിനും കൊടുത്തത്, ${when}`, insurance: (when) => `ഇൻഷുറൻസിന് കൊടുത്തത്, ${when}` },
  included: 'ചെലവിൽ കൂട്ടിയിട്ടുണ്ട്',
  manage: 'വരാനുള്ള പേയ്മെന്റുകൾ കാണാം',
  back: (n) => `${rupees(n)} തിരിച്ചു വന്നു`,
  at: (place, when) => `${at(place)} ചെലവായത്, ${when}`,
};
