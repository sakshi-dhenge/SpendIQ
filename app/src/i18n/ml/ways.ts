import type { waysCopy as Copy } from '../ways.ts';
import { rupees } from '../../core/format.ts';
import { at, atAll } from './forms.ts';

const THING: Partial<Record<string, string>> = { food_app: 'ഫുഡ് ഓർഡർ', eating_out: 'പുറത്തെ ഭക്ഷണം', cab: 'ക്യാബ് റൈഡ്', online: 'ഓൺലൈൻ ഓർഡർ', store: 'കടയിലെ ഷോപ്പിങ്' };

export const waysCopy: (typeof Copy)['en-IN'] = {
  title: 'സേവ് ചെയ്യാനുള്ള വഴികൾ',
  keep: 'മാസം ലാഭിക്കാവുന്നത്',
  sooner: (goal, days) => `അങ്ങനെ ഓരോ മാസവും ${goal} ${days === 1 ? 'ഒരു ദിവസം' : `${days} ദിവസം`} നേരത്തെയാകും.`,
  then: 'പിന്നെ', also: 'ഇവയും നോക്കാം',
  less: (of, n, week) => `${week ? 'ആഴ്ചയിൽ' : 'മാസം'} ${n === 1 ? 'ഒരു' : 'രണ്ട്'} ${THING[of] ?? 'ചെലവ്'} കുറയ്ക്കാം`,
  seen: (month, count, each) => `${at(month)} ${count} തവണ, ഓരോന്നും ഏകദേശം ${rupees(each)}`,
  seenFees: (month, count, all, fees) => `${at(month)} ${count} തവണ, ${rupees(all)}. അതിൽ ഏകദേശം ${rupees(fees)} പ്ലാറ്റ്ഫോം ഫീസാണ്.`,
  card: (name, places, month, missed) => ({ title: `${places.length ? atAll(places) : 'ഓൺലൈനിൽ'} ${name} ഉപയോഗിക്കാം`, why: `${at(month)} ${rupees(missed)} വേറെ വഴിക്കാണ് കൊടുത്തത്.` }),
  cabs: (month, count, each, fare) => ({ title: 'രണ്ട് ക്യാബ് റൈഡിന് പകരം മെട്രോ', why: `${at(month)} ${count} തവണ, ഓരോന്നും ഏകദേശം ${rupees(each)}. മെട്രോയ്ക്ക് ഏകദേശം ${rupees(fare)}.` }),
  twice: (job, names, all, least) => ({ title: `ഒരു ${{ music: 'മ്യൂസിക്', video: 'സ്ട്രീമിങ്', storage: 'സ്റ്റോറേജ്', ai: 'AI' }[job]} പ്ലാൻ മതി`, why: `${names}, ആകെ മാസം ${rupees(all)}. ${least} നിർത്തിയാൽ ഇത്രയും ലാഭിക്കാം.` }),
  plan: (name, when) => ({ title: `${name} നിർത്താം`, why: `പുതുക്കുന്നത് ${when}. ഇനി ഉപയോഗിക്കുന്നില്ലെങ്കിൽ മാത്രം.` }),
  lower: (w, n) => `${w.budget} ${rupees(n)} കുറയ്ക്കുക`,
  lowered: (w, limit) => `${w.budget} ഇപ്പോൾ മാസം ${rupees(limit)}`,
  see: 'കാണാം', plans: 'രണ്ട് പ്ലാനും കാണാം', theCard: 'കാർഡ് കാണാം',
  later: 'ഇപ്പോൾ വേണ്ട', laterSaid: 'ശരി, ഈ മാസം വേണ്ട',
  none: { title: 'ഇതുവരെ പ്രത്യേകിച്ച് ഒന്നും കണ്ടില്ല', note: 'മാസം മുന്നോട്ട് പോകുമ്പോൾ നിങ്ങളുടെ ഓർഡറും റൈഡും പ്ലാനും നോക്കാം.' },
  now: (n) => `അതുകൂടാതെ, ബാങ്കിൽ ${rupees(n)} അധികമുണ്ട്, അത് ഇന്നുതന്നെ സേവ് ചെയ്യാം.`,
  home: (n) => `മാസം ${rupees(n)} ലാഭിക്കാം`,
  homeNote: (first, more) => (more ? `${first}, വേറെ ${more} കൂടി` : first),
  go: 'വഴികൾ കാണാം', choose: 'തുടങ്ങാൻ ഒന്ന് തിരഞ്ഞെടുക്കൂ',
  start: { title: 'സേവ് ചെയ്യാൻ ഏത് വഴിയിൽ തുടങ്ങണം?', note: 'ചാണക്യയോട് സംസാരിച്ചു നോക്കാം' },
};
