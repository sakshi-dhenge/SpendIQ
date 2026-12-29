import type { nudgeWords as Copy } from '../nudges.ts';
import { rupees } from '../../core/format.ts';
import { at, than, to } from './forms.ts';

export const nudgeWords: (typeof Copy)['en-IN'] = {
  plan: (amount, what) => ({ title: `ഇന്ന് ${what} ${rupees(amount)} മാറ്റിവെച്ചിട്ടുണ്ട്`, body: 'ഇത് നേരത്തെ ബജറ്റിൽ കൂട്ടിയിട്ടുണ്ട്.' }),
  watch: (items, prices, sample) => ({ title: `ഇന്നത്തേക്ക് മാറ്റിവെച്ചത്: ${items.join(', ')}`, body: prices.length ? `${sample ? 'സാമ്പിൾ വില. ' : ''}അവസാനം കണ്ട വില: ${prices.join(', ')}.` : 'ഇപ്പോൾ നോക്കട്ടെ?' }),
  wish: (item, amount) => ({ title: `${item} ഇപ്പോഴും വേണോ?`, body: `24 മണിക്കൂർ ആലോചിക്കാൻ വെച്ചതാണ്. വേണ്ടെന്ന് വെച്ചാൽ ${rupees(amount)} ചെലവാകില്ല.` }),
  reached: (cat, amount) => ({ title: `${cat.name} ${rupees(amount)} ആയി`, body: 'ഇത് പറയാൻ നിങ്ങൾ ആവശ്യപ്പെട്ടിരുന്നു. എവിടെ ചെലവായെന്ന് നോക്കാം?' }),
  month: (month, goal) => ({ title: `${month} കഴിഞ്ഞു`, body: `വല്ലതും ബാക്കിയുണ്ടെങ്കിൽ, ഒറ്റ ടാപ്പിൽ ${to(goal)} വേണ്ടി വെർച്വൽ വാലറ്റിൽ ഇടാം.` }),
  debit: (merchant, amount) => ({ title: `നാളെ ${merchant} ${rupees(amount)} എടുക്കും`, body: 'ഇപ്പോഴും ഉപയോഗിക്കുന്നുണ്ടോ? UPI ആപ്പിലോ കാർഡ് ആപ്പിലോ നിർത്താൻ ഇനിയും സമയമുണ്ട്.' }),
  over: (cat, by, from) => ({ title: `${than(cat.budget)} ${rupees(by)} കൂടുതലായി`, body: `നിങ്ങൾ അവസാനം നോക്കുമ്പോൾ ${at(from.budget)} ഇടമുണ്ടായിരുന്നു. ശരിയെന്ന് പറഞ്ഞാൽ മാറ്റാം.` }),
  tight: (cat, left) => ({ title: `മാസാവസാനം വരെ ${cat.budget} ടൈറ്റാണ്`, body: `നിങ്ങൾ അവസാനം നോക്കുമ്പോൾ ${rupees(left)} ബാക്കിയുണ്ടായിരുന്നു. അടുത്ത തവണ വാങ്ങും മുമ്പ് എന്നോട് ചോദിക്കൂ.` }),
  used: (cat) => ({ title: `ഈ മാസത്തെ ${cat.budget} തീർന്നു`, body: 'അടുത്ത തവണ വാങ്ങും മുമ്പ് എന്നോട് ചോദിക്കൂ, ഇടമുണ്ടോ എന്ന് നോക്കാം.' }),
  channel: 'അലർട്ടുകൾ',
  settings: {
    title: 'അലർട്ടുകൾ',
    on: 'നിങ്ങൾ ആവശ്യപ്പെട്ടത്, വേറെ അധികമൊന്നുമില്ല',
    off: 'ഓഫാണ്. ഞാൻ മിണ്ടാതിരിക്കും.',
    blocked: 'ഫോൺ ഇത് തടയുന്നു. അനുവദിക്കാൻ ടാപ്പ് ചെയ്യൂ.',
    show: 'ഒരു അലർട്ട് കാണിക്കൂ',
    showNote: 'ഏകദേശം 5 സെക്കൻഡിൽ വരും',
    coming: 'വരുന്നുണ്ട്',
    nothing: 'ഇന്ന് പറയാൻ തക്ക ഒന്നുമില്ല, അതുകൊണ്ട് മിണ്ടാതിരിക്കും',
    close: 'അടയ്ക്കുക',
  },
};
