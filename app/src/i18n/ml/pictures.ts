import type { pictureCopy as Copy, pictureHours as Hours } from '../pictures.ts';
import { rupees } from '../../core/format.ts';
import { from as out, than, turned, within } from './forms.ts';

export const pictureHours: (typeof Hours)['en-IN'] = { morning: 'രാവിലെ', afternoon: 'ഉച്ചയ്ക്ക്', evening: 'വൈകിട്ട്', night: 'രാത്രി', no_time: 'സമയം അറിയാത്തവ' };

const most = (what: string, times: boolean) => `${what}: ഏറ്റവും കൂടുതൽ ${times ? 'പേയ്മെന്റ്' : 'ചെലവ്'}`;

export const pictureCopy: (typeof Copy)['en-IN'] = {
  below: (month, since) => `${since ? `${turned(since)} മുതൽ` : 'മാസം മുഴുവൻ'} ${than(month)} കുറവ്`,
  above: (month, since) => `${since ? `${turned(since)} മുതൽ` : 'മാസം മുഴുവൻ'} ${than(month)} കൂടുതൽ`,
  near: (month) => `ഏതാണ്ട് ${month} പോലെ തന്നെ`,
  ahead: (n, date) => `${turned(date)} വരെ ഏകദേശം ${rupees(n)} കൂടി`, about: (n) => `ഏകദേശം ${rupees(n)}`,
  topDay: (day, _on, times) => most(day, times),
  topWeekday: (day, times) => most(day, times),
  topHour: (part, times) => most(pictureHours[part], times),
  topMonth: (month, times) => most(month, times),
  already: (month) => `${month} ഇപ്പോൾത്തന്നെ ഏറ്റവും കൂടുതൽ`,
  usual: (n) => `സാധാരണ ${rupees(n)}`,
  cut: 'സ്ഥലം പോരാത്തതിനാൽ ഇതിന്റെ ഉയരം കുറച്ചാണ് കാണിക്കുന്നത്',
  most: (name, half) => (half ? `പകുതിയിലേറെ ${name}` : `ഏറ്റവും കൂടുതൽ ${name}`),
  reason: (name) => `ഏറ്റവും വലിയ മാറ്റം ${name}`,
  times: (name, n) => `${name} ${n === 2 ? 'ഇരട്ടി' : `${n} മടങ്ങ്`}`,
  higher: (name) => `${name} കൂടുതൽ`, alike: 'ഏതാണ്ട് ഒരുപോലെ', only: (name) => `${name} മാത്രം`,
  leaves: (n, date) => `${within(date)} ${rupees(n)} പോകും`, allLeaves: (date) => `${within(date)} മുഴുവനും പോകും`,
  left: (p) => (p ? `${p}% ബാക്കി` : 'ഒന്നും ബാക്കിയില്ല'), free: (p) => `അതിൽ ${p}% സേവ് ചെയ്യാം`, saved: (p) => `${p}% എത്തി`,
  goes: (from, to) => `${from}%-ൽ നിന്ന് ${to}% ആകും`, over: (p) => `ബജറ്റിനെക്കാൾ ${p}% കൂടുതൽ`,
  plan: {
    now: 'ഇപ്പോൾ', after: 'ശേഷം', short: (n) => `${rupees(n)} കുറവ്`,
    room: 'ഇതിന് ഇടമുണ്ട്', all: 'ബാക്കി മുഴുവൻ ഇതിന് പോകും', over: 'ബജറ്റിൽ ബാക്കിയുള്ളതിനെക്കാൾ കൂടുതൽ',
    from: (from) => `${out(from.budget)} എടുക്കാം`,
  },
  stays: (p) => `ശമ്പളത്തിന്റെ ${p}% ബാക്കി`, overPay: 'ശമ്പളത്തെക്കാൾ കൂടുതൽ',
};
