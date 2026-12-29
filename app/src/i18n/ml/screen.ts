import type { aloudCopy as Aloud, lookCopy as Copy } from '../screen.ts';
import { rupees } from '../../core/format.ts';
import { at, atAll, on as onDay, than as over, turned } from './forms.ts';

export const aloudCopy: (typeof Aloud)['en-IN'] = { about: (n) => `ഏകദേശം ${n}`, rupees: 'രൂപ', percent: 'ശതമാനം' };

const more = (x: boolean) => (x ? 'കൂടുതൽ' : 'കുറവ്');
const join = (...x: (string | false | undefined)[]) => x.filter(Boolean).join(' ');

type Look = (typeof Copy)['en-IN'];
const often: Look['often'] = (r, say = String) => {
  const t = (n: number) => (n === 1 ? 'ഒരു തവണ' : n === 2 ? 'രണ്ടു തവണ' : `${say(n)} തവണ`);
  if (!r.before) return `${t(r.count)}, മുമ്പ് ഒരിക്കലുമില്ല`;
  if (!r.count) return `ഇത്തവണ ഇല്ല, മുമ്പ് ${t(r.before)}`;
  return r.count === r.before ? `രണ്ടു തവണയും ${t(r.count)}, പക്ഷേ ഓരോന്നും ${more(r.more)}` : `${t(r.count)}, മുമ്പ് ${t(r.before)}`;
};

export const lookCopy: Look = {
  to: (name, on) => on ?? at(name),
  rest: 'ബാക്കിയെല്ലാം',
  unsorted: ['തിരിച്ചറിയാത്ത പേയ്മെന്റുകൾ', 'തിരിച്ചറിയാത്ത പേയ്മെന്റുകളിൽ'],
  kinds: {
    food_app: ['ഡെലിവറി ആപ്പുകൾ', 'ഡെലിവറി ആപ്പുകളിൽ'], eating_out: ['പുറത്തെ ഭക്ഷണം', 'പുറത്തെ ഭക്ഷണത്തിന്'], quick: ['ക്വിക്ക് ഡെലിവറി', 'ക്വിക്ക് ഡെലിവറിയിൽ'], grocery: ['ഗ്രോസറി കടകൾ', 'ഗ്രോസറി കടകളിൽ'], online: ['ഓൺലൈൻ ഷോപ്പിങ്', 'ഓൺലൈൻ ഷോപ്പിങ്ങിന്'], store: ['കടകൾ', 'കടകളിൽ'],
    cab: ['ക്യാബ്, ഓട്ടോ', 'ക്യാബിനും ഓട്ടോയ്ക്കും'], travel: ['യാത്ര', 'യാത്രയ്ക്ക്'], fuel: ['പെട്രോൾ, ഡീസൽ', 'പെട്രോളിനും ഡീസലിനും'], health: ['ഹെൽത്ത്', 'ഹെൽത്തിന്'], fun: ['സിനിമ, വിനോദം', 'സിനിമയ്ക്കും വിനോദത്തിനും'], subscription: ['സബ്സ്ക്രിപ്ഷൻ', 'സബ്സ്ക്രിപ്ഷന്'], bills: ['ബില്ലുകൾ', 'ബില്ലുകൾക്ക്'],
    invest: ['നിക്ഷേപം', 'നിക്ഷേപത്തിന്'], loan: ['ലോൺ തിരിച്ചടവ്', 'ലോൺ തിരിച്ചടയ്ക്കാൻ'], insurance: ['ഇൻഷുറൻസ്', 'ഇൻഷുറൻസിന്'], person: ['ആളുകൾക്ക് അയച്ചത്', 'ആളുകൾക്ക്'], cash: ['ക്യാഷ്', 'ക്യാഷായി'], local: ['മറ്റു സ്ഥലങ്ങൾ', 'മറ്റു സ്ഥലങ്ങളിൽ'],
  },
  hours: { morning: 'രാവിലെ', afternoon: 'ഉച്ചയ്ക്ക്', evening: 'വൈകിട്ട്', night: 'രാത്രി', no_time: 'സമയം അറിയില്ല' },
  atHours: { morning: 'രാവിലെ', afternoon: 'ഉച്ചയ്ക്ക്', evening: 'വൈകിട്ട്', night: 'രാത്രി', no_time: 'സമയം അറിയാത്ത പേയ്മെന്റുകളിൽ' },
  onDate: onDay,
  onWeekday: (day) => `${day}കളിൽ`,
  inMonth: at,
  names: atAll,
  inDays: (n) => `${n} ദിവസത്തിൽ`,
  onDays: { weekdays: 'പ്രവൃത്തിദിവസങ്ങളിൽ', weekends: 'വീക്കെൻഡിൽ' },
  onlyAt: (when) => `${when} മാത്രം`,
  untimed: (n) => `${n === 1 ? 'ഒരു പേയ്മെന്റിന്' : `${n} പേയ്മെന്റിന്`} സമയം അറിയില്ല, അതുകൊണ്ട് ഇതിൽ കൂട്ടിയിട്ടില്ല.`,
  without: (what) => `${what} ഇല്ലാതെ`,
  above: (n) => `${rupees(n)}-ന് മുകളിലുള്ള പേയ്മെന്റുകൾ മാത്രം`,
  spent: (on, when) => join(when, on, 'ചെലവായത്'),
  payments: (n, on, when, above) => join(when, on, above ? `${rupees(above)}-ന് മുകളിലുള്ള` : undefined, n === 1 ? 'ഒരു പേയ്മെന്റിൽ' : `${n} പേയ്മെന്റിൽ`),
  made: (on, when) => join(when, on, 'ചെയ്തത്'),
  cameTo: (n) => `ആകെ ${rupees(n)}.`,
  moreTimes: (n, x, than) => `${turned(than)} വരെ ഉണ്ടായിരുന്നതിനെക്കാൾ ${n} എണ്ണം ${more(x)}.`,
  mostTimes: (on, count) => `ഏറ്റവും കൂടുതൽ ${on}: ${count}.`,
  end: '.',
  everything: 'എല്ലാത്തിനും',
  apart: (a, b, x) => `${b} ആയതിനെക്കാൾ ${a} ${more(x)}`,
  alike: (a, b) => `${a} ആയതും ${b} ആയതും ഒരുപോലെ`,
  versus: (x, on, than, when) => join(when ? over(than) : `${turned(than)} വരെ ആയതിനെക്കാൾ`, when, on, more(x)),
  same: (than, over) => `${over ? at(than) : `${turned(than)} വരെ`} ആയ അതേ അളവ്`,
  aboutSame: 'ഏതാണ്ട് അതേ അളവാണ്.',
  more: (n, x, than) => `${turned(than)} വരെ ആയതിനെക്കാൾ ${rupees(n)} ${more(x)}.`,
  moved: (name, form, n, r) => `${form ?? at(name)} ${rupees(n)} ${more(r.more)}: ${often(r)}.`,
  alsoMoved: (name, form, n, x) => `${form ?? at(name)} ${rupees(n)} ${more(x)}.`,
  often,
  spread: 'ഇതിന് ഒറ്റ കാരണമില്ല, കുറേ ചെറിയ മാറ്റങ്ങളാണ്.',
  notSeen: (month) => `${at(month)} ഒന്നും ഞാൻ കണ്ടിട്ടില്ല, അതുകൊണ്ട് രണ്ടും താരതമ്യം ചെയ്യാൻ പറ്റില്ല.`,
  partSeen: (month, from) => (from ? `${at(month)} ${turned(from)} മുതലുള്ളതേ കണ്ടിട്ടുള്ളൂ, അതുകൊണ്ട് രണ്ടും താരതമ്യം ചെയ്യാൻ പറ്റില്ല.` : `${month} മുഴുവനായി കണ്ടിട്ടില്ല, അതുകൊണ്ട് രണ്ടും താരതമ്യം ചെയ്യാൻ പറ്റില്ല.`),
  noTime: 'ചില പേയ്മെന്റുകളുടെ സമയം അറിയില്ല, അതുകൊണ്ട് രണ്ടും ശരിയായി താരതമ്യം ചെയ്യാൻ പറ്റില്ല.',
  abroad: 'ചില കാർഡ് പേയ്മെന്റുകൾ വേറെ കറൻസിയിലാണ്, അതുകൊണ്ട് രണ്ടും ശരിയായി താരതമ്യം ചെയ്യാൻ പറ്റില്ല.',
  most: (to, percent) => `ഏറ്റവും കൂടുതൽ പോയത് ${to}, ആകെയുള്ളതിന്റെ ${percent}%.`,
  mostAt: (when, percent) => `ഭൂരിഭാഗവും പോയത് ${when}, ആകെയുള്ളതിന്റെ ${percent}%.`,
  biggestAt: (when, percent) => `ഏറ്റവും കൂടുതൽ പോയത് ${when}, ആകെയുള്ളതിന്റെ ${percent}%.`,
  overHalf: (to, n, count) => `പകുതിയിലേറെ ${to}: ${rupees(n)}, ${count}.`,
  allOf: (name, count) => `എല്ലാം ${name}, ${count}.`,
  knownFrom: (date) => `എനിക്കറിയാവുന്ന ആദ്യ പേയ്മെന്റ് ${turned(date)}-നാണ്.`,
  largest: (name, n, date) => `ഏറ്റവും വലുത് ${name}, ${rupees(n)}, ${turned(date)}.`,
  latest: (name, n, date) => `അവസാനത്തേത് ${name}, ${rupees(n)}, ${turned(date)}.`,
  shares: ['ഏതാണ്ട് മുഴുവനും', 'പകുതിയിലേറെ', 'ഏകദേശം പകുതി', 'ഏകദേശം മൂന്നിലൊന്ന്', 'ഏകദേശം കാൽ ഭാഗം'],
  each: (on, when) => join(when, on, 'ഒരു പേയ്മെന്റിന്റെ ശരാശരി'),
  eachNote: (n, all) => `${n === 1 ? 'ഒരു പേയ്മെന്റ്' : `${n} പേയ്മെന്റ്`}, ആകെ ${rupees(all)}.`,
  topOf: (n, latest, on, when) => join(when, on, latest ? 'അവസാനത്തെ' : 'ഏറ്റവും വലിയ', n === 1 ? 'പേയ്മെന്റിൽ' : `${n} പേയ്മെന്റിൽ`),
  usualMonth: (on) => join('സാധാരണ മാസത്തിൽ', on, 'ചെലവാകുന്നത്'),
  monthNote: (month, n, now, so) => `ഏറ്റവും കൂടുതൽ ${at(month)}, ${rupees(n)}. ${now} ഇതുവരെ ${rupees(so)}.`,
  heading: (on, till) => join(turned(till), 'വരെ', on, 'ചെലവാകാനിടയുള്ളത്'),
  range: (low, high, months) => (low === high ? `${months === 1 ? 'കഴിഞ്ഞ മാസത്തെ' : `കഴിഞ്ഞ ${months} മാസത്തെ`} ഇതേ ദിവസങ്ങൾ വെച്ച്.` : `${rupees(low)} മുതൽ ${rupees(high)} വരെ, കഴിഞ്ഞ ${months} മാസത്തെ ഇതേ ദിവസങ്ങൾ വെച്ച്.`),
  stillDue: (n) => `പതിവ് പേയ്മെന്റുകളിൽ ${rupees(n)} ഇനിയും പോകാനുണ്ട്, അത് ഇതിലില്ല.`,
  early: 'ഒരു മാസം മുഴുവൻ കണ്ടാലേ ഈ മാസം എങ്ങനെ തീരുമെന്ന് പറയാൻ പറ്റൂ.',
  regular: 'സാധാരണ മാസത്തിലെ പതിവ് പേയ്മെന്റുകൾ', plans: 'സാധാരണ മാസത്തിൽ സബ്സ്ക്രിപ്ഷന്', nonePlans: 'സബ്സ്ക്രിപ്ഷനൊന്നും കാണുന്നില്ല.',
  nextCharge: (n, name, amount, date) => `${n === 1 ? 'ഒരു പേയ്മെന്റ്' : `${n} പേയ്മെന്റ്`}. അടുത്തത് ${name}, ${rupees(amount)}, ${turned(date)}.`,
  noneRegular: 'എല്ലാ മാസവും വരുന്നതായി ഒന്നും കാണുന്നില്ല.',
  odd: (n) => (n ? 'പേയ്മെന്റ് നോക്കേണ്ടതാണ്' : 'അസാധാരണ പേയ്മെന്റ്'),
  noOdd: 'രണ്ടു തവണ പോയതോ വില കൂടിയതോ ഫീസോ അസാധാരണമായി വലിയ തുകയോ ഒന്നും കാണുന്നില്ല.',
  odds: {
    double: (name, n, date) => `${name}: ${onDay(date)} ${rupees(n)} രണ്ടു തവണ പോയിരിക്കാം.`,
    price_up: (name, n, _, was) => `${name} ${rupees(was)}-ൽ നിന്ന് ${rupees(n)} ആയി.`,
    fees: (name, n, date) => `${name}: ${rupees(n)} ഫീസ്, ${turned(date)}.`,
    unusual: (name, n, date, was) => `${name}: ${onDay(date)} ${rupees(n)}. സാധാരണ ഏകദേശം ${rupees(was)}.`,
    first_large: (name, n, date) => `${name} പുതിയതാണ്, ${rupees(n)}, ${turned(date)}.`,
  },
  say: {
    total: (n, count) => `${n}, ${count} പേയ്മെന്റിൽ.`,
    than: (n, x) => `കഴിഞ്ഞ മാസം ഇതേ ദിവസം വരെ ആയതിനെക്കാൾ ${n} ${more(x)}.`,
    aboutSame: 'കഴിഞ്ഞ മാസം ഇതേ ദിവസം വരെയും ഏതാണ്ട് ഇത്രതന്നെ.',
    inAll: (n) => `ആകെ ${n}.`,
    because: (x, kind, how) => `${more(x)}. പ്രധാന കാരണം ${kind}: ${how}.`,
    spread: (x) => `${more(x)}, പക്ഷേ ഒറ്റ കാരണമില്ല, കുറേ ചെറിയ മാറ്റങ്ങളാണ്.`,
    difference: (n, x) => `ആകെ ${n} ${more(x)}.`,
    first: (n, x) => `ആദ്യത്തേത് ${n} ${more(x)}.`,
    by: (n) => `വ്യത്യാസം ${n}.`,
    alike: 'രണ്ടും ഏതാണ്ട് ഒരുപോലെ.',
    count: (n) => `${n} പേയ്മെന്റ്`,
    most: (to, share) => `ഏറ്റവും കൂടുതൽ പോയത് ${to}${share ? `, ${share}` : ''}.`,
    onePlace: (share) => (share ? `ഒറ്റ സ്ഥലത്താണ് കൂടുതൽ പോയത്, ${share}.` : 'കുറേ സ്ഥലങ്ങളിൽ കുറച്ചു കുറച്ചായി പോയി.'),
    overHalf: (to) => `പകുതിയിലേറെ ${to}.`,
    at: (when, share) => `ഏറ്റവും കൂടുതൽ പോയത് ${when}${share ? `, ${share}` : ''}.`,
    largest: (n) => `അതിൽ ഏറ്റവും വലുത് ${n}.`,
  },
};
