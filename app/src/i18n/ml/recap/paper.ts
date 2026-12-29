import type { paperCopy as Copy } from '../../recap/paper.ts';
import { dayName, longDate, rupees, weekdayName } from '../../../core/format.ts';
import { at, hour, of as ofIt, than, turned } from '../forms.ts';

const ML = 'ml-IN';
const whole = (words: string) => (words.length < 24 ? words.replaceAll(' ', '\u00a0') : words);
/** Before a noun: "ഒരു", "രണ്ട്". */
const COUNTS = ['പൂജ്യം', 'ഒരു', 'രണ്ട്', 'മൂന്ന്', 'നാല്', 'അഞ്ച്', 'ആറ്', 'ഏഴ്', 'എട്ട്', 'ഒൻപത്', 'പത്ത്', 'പതിനൊന്ന്', 'പന്ത്രണ്ട്'];
const n12 = (n: number) => COUNTS[n] ?? String(n);
/** Alone: "ഒരെണ്ണം", "രണ്ടെണ്ണം". */
const alone = (n: number) => { const w = n12(n); return n === 1 ? 'ഒരെണ്ണം' : w.endsWith('്') ? `${w.slice(0, -1)}െണ്ണം` : `${w} എണ്ണം`; };
const span = (from: number, to: number) => (from <= 0 ? (to >= 24 ? 'ദിവസം മുഴുവൻ' : `${hour(to)} വരെ`) : to >= 24 ? `${hour(from)}-ന് ശേഷം` : `${hour(from)} മുതൽ ${hour(to)} വരെ`);

export const paperCopy: (typeof Copy)['en-IN'] = {
  paper: (month) => `${month} വാർത്തകൾ`,
  sections: { danger: 'കൂടുതൽ ചെലവായ സമയം', loyal: 'വീണ്ടും വീണ്ടും പോയ ഇടം', leak: 'ചെറിയ പേയ്മെന്റുകൾ, ആകെ', veto: 'വേണ്ടെന്ന് വെച്ചത്', goal: 'നിങ്ങളുടെ ലക്ഷ്യം', badge: 'മാസത്തിലെ ബാഡ്ജ്' },
  edition: (soFar) => (soFar ? 'ഇതുവരെ' : 'മാസം മുഴുവൻ'),
  from: (d) => `${turned(longDate(d, ML)).replace(/ (\d+)$/, ' 1–$1')}, ${d.getFullYear()}`,
  on: (d) => `${dayName(d, ML)}, ${turned(longDate(d, ML))}, ${d.getFullYear()}`,
  less: (percent, x) => `${at(x.month)} ചെലവ് ${percent}% കുറവ്`,
  more: (percent, x) => `${at(x.month)} ചെലവ് ${percent}% കൂടുതൽ`,
  same: (x) => `${x.month}, ${x.before}: രണ്ടും ഒരുപോലെ`,
  alone: (x) => `${ofIt(x.month)} ആകെ ചെലവ്`,
  payments: (p, x) => `${x.soFar ? 'ഇതുവരെ ചെലവായത്' : 'ആകെ ചെലവായത്'}, ${p.count} പേയ്മെന്റിൽ.`,
  then: (n, x) => `${at(x.before)}${x.soFar ? ' ഇതേ ദിവസം വരെ' : ''}: ${rupees(n)}.`,
  regular: 'പതിവ് പേയ്മെന്റുകൾ ഇതിലില്ല.',
  warning: 'കാലാവസ്ഥാ മുന്നറിയിപ്പ്',
  hours: (p) => `${weekdayName(p.weekday, ML)}, ${span(p.from, p.to)}`,
  share: (p) => `ഫുഡ്, ഷോപ്പിങ് ചെലവിൽ നിന്ന്: ${rupees(p.of)}-ൽ ${rupees(p.spent)}.`,
  regularAt: (shop) => `${shop}: പതിവ് സ്ഥലം`,
  visits: (p) => `${n12(p.visits)} ${p.food ? 'ഓർഡർ' : 'തവണ'}`,
  each: (n) => `ഓരോ തവണയും ഏകദേശം ${rupees(n)}`,
  drops: (n) => `തുള്ളി തുള്ളിയായി ${rupees(n)}`,
  small: (p) => `${n12(p.count)} പേയ്മെന്റ്, ഓരോന്നും ${rupees(p.under)}-ൽ താഴെ. യാത്രാച്ചെലവ് ഇതിൽ കൂട്ടിയിട്ടില്ല.`,
  often: (names) => `ഏറ്റവും കൂടുതൽ തവണ: ${names.map(whole).join(', ')}.`,
  noes: (n) => `ചെലവായില്ല, ${n12(n)} തവണ വേണ്ടെന്ന് പറഞ്ഞതുകൊണ്ട്`,
  largest: (item, n) => `വേണ്ടെന്ന് വെച്ചതിൽ വലുത്: ${item}, ${n}.`,
  stopped: (name, n) => `${name} നിർത്തിയെന്ന് നിങ്ങൾ പറഞ്ഞു, ${rupees(n)}.`,
  packed: (goal, percent, isTrip) => `${goal}, ${percent}% ${isTrip ? 'റെഡി' : 'എത്തി'}`,
  of: (p) => `${rupees(p.target)}-ൽ ${rupees(p.saved)}`,
  sources: (p) => (p.added && p.fromSkips ? `നിങ്ങൾ ഇട്ടത് ${rupees(p.added)}, ${whole(`വേണ്ടെന്ന് വെച്ചതിൽ നിന്ന് ${rupees(p.fromSkips)}.`)}` : p.fromSkips ? 'എല്ലാം വേണ്ടെന്ന് വെച്ചതിൽ നിന്ന്.' : 'എല്ലാം നിങ്ങൾ ഇട്ടത്.'),
  began: (percent, x) => `${ofIt(x.month)} തുടക്കത്തിൽ ${percent}%`,
  winner: (x) => `${ofIt(x.month)} സമ്മാനം`,
  who: { slayer: 'സബ്സ്ക്രിപ്ഷന് വിട', midnight: 'പാതിരാ ഫുഡി', after8: 'രാത്രി 8 കഴിഞ്ഞുള്ള ഫുഡി', minimalist: 'മിതമായ ചെലവ്', sayer: '“വേണ്ട” എക്സ്പർട്ട്', tracker: 'കണക്കിൽ കിറുകൃത്യം' },
  why: {
    slayer: ({ count }) => `${n12(count)} പ്ലാൻ നിർത്തിയെന്ന് നിങ്ങൾ പറഞ്ഞു.`,
    midnight: ({ count, of }) => `${n12(of!)} ഫുഡ് ഓർഡറിൽ ${alone(count)} ${whole('രാത്രി 11-ന് ശേഷം.')}`,
    after8: ({ count, of }) => `${n12(of!)} ഫുഡ് ഓർഡറിൽ ${alone(count)} ${whole('രാത്രി 8-ന് ശേഷം.')}`,
    minimalist: ({ count }, x) => `${count === 1 ? 'ബജറ്റിനുള്ളിൽ' : `${n12(count)} ബജറ്റും ലിമിറ്റിനുള്ളിൽ`}, ${than(x.before)} ചെലവും കുറവ്.`,
    sayer: ({ count }) => `${n12(count)} തവണ വേണ്ടെന്ന് പറഞ്ഞു.`,
    tracker: ({ count }) => `${count} പേയ്മെന്റ്, എല്ലാം ഒരിടത്ത്.`,
  },
  outOf: (n) => `/ ${n}`,
  end: '.',
};
