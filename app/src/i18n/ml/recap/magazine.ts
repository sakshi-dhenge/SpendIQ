import type { magazineCopy as Copy } from '../../recap/magazine.ts';
import { rupees } from '../../../core/format.ts';
import { at, hour } from '../forms.ts';

const list = (of: string[]) => of.join(', ');

export const magazineCopy: (typeof Copy)['en-IN'] = {
  credit: 'സാമ്പിൾ ചിത്രം',
  payments: (n) => `${n} പേയ്മെന്റ്`,
  versus: (b, m) => {
    const before = m.till ? `${m.before} ${m.till} വരെ` : at(m.before);
    const said = !b ? undefined : b.way === 'same' ? `${before} ആയത് ഏതാണ്ട് ഇത്രതന്നെ` : `${before} ആയതിനെക്കാൾ ${b.percent}% ${b.way === 'less' ? 'കുറവ്' : 'കൂടുതൽ'}`;
    if (m.till) return said ? `ഇതുവരെ, ${said}.` : `${m.now} ${m.till} വരെ.`;
    return said ? `${said}.` : 'ഇത് മാസം മുഴുവനുള്ളതാണ്.';
  },
  danger: 'കൂടുതൽ ചെലവായ സമയം',
  weekday: (day) => day,
  hours: (from, to) => (to === 24 ? (from ? `${hour(from)}-ന് ശേഷം` : 'ദിവസം മുഴുവൻ') : from ? `${hour(from)} മുതൽ ${hour(to)} വരെ` : `${hour(to)} വരെ`),
  part: (percent) => `ഫുഡ്, ഷോപ്പിങ് ചെലവിന്റെ ${percent}%.`,
  partOf: (spent, of) => `${rupees(of)}-ൽ ${rupees(spent)}.`,
  loyal: 'വീണ്ടും വീണ്ടും പോയ ഇടം',
  visits: (n, food) => `${n} ${food ? 'ഓർഡർ' : 'തവണ'}`,
  each: (spent, each) => `ആകെ ${rupees(spent)}, ഓരോ തവണയും ഏകദേശം ${rupees(each)}.`,
  leak: 'ചെറിയ പേയ്മെന്റുകൾ, ആകെ',
  drip: 'തുള്ളി തുള്ളിയായി',
  small: (n, under) => `${rupees(under)}-ൽ താഴെയുള്ള ${n} പേയ്മെന്റ്.`,
  places: (names) => `ഏറ്റവും കൂടുതൽ തവണ ${list(names)}. യാത്രാച്ചെലവ് ഇതിൽ കൂട്ടിയിട്ടില്ല.`,
  noTravel: 'യാത്രാച്ചെലവ് ഇതിൽ കൂട്ടിയിട്ടില്ല.',
  veto: 'വേണ്ടെന്ന് വെച്ചത്',
  unspent: 'ചെലവായില്ല',
  saidNo: (n) => `${n === 1 ? 'ഒരു' : n} തവണ വേണ്ടെന്ന് പറഞ്ഞു.`,
  largest: (item, amount) => `ഏറ്റവും വലുത് ${item}, ${amount}.`,
  cancelled: (names) => `ക്യാൻസൽ ചെയ്തത് ${list(names)}.`,
  goal: 'നിങ്ങളുടെ ലക്ഷ്യം', goa: 'ഗോവ',
  there: (percent) => `${percent}% എത്തി`,
  saved: (saved, target) => `${rupees(target)}-ൽ ${rupees(saved)}.`,
  from: (added, skips) => `${[added ? `നിങ്ങൾ ഇട്ടത് ${rupees(added)}` : '', skips ? `വേണ്ടെന്ന് വെച്ചതിൽ നിന്ന് ${rupees(skips)}` : ''].filter(Boolean).join(', ')}.`,
  badge: (month) => `നിങ്ങളുടെ ${month} ബാഡ്ജ്`,
  who: (who, n, of) => ({
    slayer: { name: ['സബ്സ്ക്രിപ്ഷന്', 'വിട'], mark: 'ക്യാൻസൽ', why: `${n} പ്ലാൻ ക്യാൻസൽ ചെയ്തു.` },
    midnight: { name: ['പാതിരാ', 'ഫുഡി'], mark: `/ ${of}`, why: `${of} ഫുഡ് ഓർഡറിൽ ${n} എണ്ണം രാത്രി 11-ന് ശേഷം.` },
    after8: { name: ['രാത്രി 8 കഴിഞ്ഞുള്ള', 'ഫുഡി'], mark: `/ ${of}`, why: `${of} ഫുഡ് ഓർഡറിൽ ${n} എണ്ണം രാത്രി 8-ന് ശേഷം.` },
    minimalist: { name: ['മിതമായ', 'ചെലവ്'], mark: 'ബജറ്റ്', why: 'എല്ലാ ബജറ്റും ലിമിറ്റിനുള്ളിൽ, കഴിഞ്ഞ മാസത്തെക്കാൾ ചെലവും കുറവ്.' },
    sayer: { name: ['“വേണ്ട”', 'എക്സ്പർട്ട്'], mark: 'തവണ', why: `${n} തവണ വേണ്ടെന്ന് പറഞ്ഞു.` },
    tracker: { name: ['കണക്കിൽ', 'കിറുകൃത്യം'], mark: 'പേയ്മെന്റ്', why: `${n} പേയ്മെന്റ്, എല്ലാം ഒരിടത്ത്.` },
  })[who],
};
