import type { recapStoryCopy as Copy } from '../../recap/story.ts';
import { biggest } from '../../recap/biggest.ts';
import { rupees, weekdayName } from '../../../core/format.ts';
import { itemWords } from '../../items.ts';
import { skipAmount } from '../../skips.ts';
import { at, hour, turned } from '../forms.ts';

const ML = 'ml-IN';
const isShort = (x: string) => x.length <= 16;
const lines = (...x: (string | false | undefined)[]) => x.filter(Boolean).join('\n');
const part = (n: number) => `${Math.round(Math.min(1, n) * 100)}%`;
const hours = (from: number, to: number) => (!from && to === 24 ? '' : !from ? `, ${hour(to)} വരെ` : to === 24 ? `, ${hour(from)}-ന് ശേഷം` : `, ${hour(from)} മുതൽ ${hour(to)} വരെ`);

export const recapStoryCopy: (typeof Copy)['en-IN'] = {
  headline(p, { month, before, soFar }) {
    const then = soFar ? turned(`${p.till} ${before}`) + ' വരെ' : at(before);
    return {
      name: `നിങ്ങളുടെ ${month}${soFar ? ', ഇതുവരെ' : ''}`, title: rupees(p.total),
      line: lines(`${p.count} പേയ്മെന്റ്.`, p.before && (p.before.way === 'same' ? `${then} ആയത് ഏതാണ്ട് ഇത്രതന്നെ.` : `${then} ആയതിനെക്കാൾ ${p.before.percent}% ${p.before.way === 'less' ? 'കുറവ്' : 'കൂടുതൽ'}.`)),
    };
  },
  danger: (p) => ({ name: 'കൂടുതൽ ചെലവായ സമയം', title: `${weekdayName(p.weekday, ML)}${hours(p.from, p.to)}`, line: `അപ്പോൾ ${rupees(p.spent)} പോയി, ഫുഡ്, ഷോപ്പിങ് ചെലവിന്റെ ${p.percent}%.` }),
  loyal(p) {
    const times = `${p.visits} ${p.food ? 'ഓർഡർ' : 'തവണ'}`;
    const line = `ആകെ ${rupees(p.spent)},\nഓരോ തവണയും ഏകദേശം ${rupees(p.each)}.`;
    return { name: 'വീണ്ടും വീണ്ടും പോയ ഇടം', ...(isShort(p.shop) ? { title: `${p.shop}, ${times}`, line } : { title: `ഒരേ കട, ${times}`, line: `${p.shop}: ${line}` }) };
  },
  leak: (p) => ({ name: 'ചെറിയ പേയ്മെന്റുകൾ, ആകെ', title: `ചെറിയ പേയ്മെന്റുകളിൽ ${rupees(p.spent)}`, line: `${rupees(p.under)}-ൽ താഴെയുള്ള ${p.count} പേയ്മെന്റ്.\nയാത്രാച്ചെലവ് ഇതിൽ കൂട്ടിയിട്ടില്ല.` }),
  veto(p) {
    const most = biggest(p);
    return { name: 'വേണ്ടെന്ന് വെച്ചത്', title: `${skipAmount(ML, p)} ചെലവായില്ല`, line: lines(`${p.count} തവണ വേണ്ടെന്ന് പറഞ്ഞു.`, p.cancelled.length ? `${p.cancelled.length} പ്ലാൻ ക്യാൻസൽ ചെയ്തു.` : most && most.item.length <= 18 && `ഏറ്റവും വലുത് ${itemWords(ML, most.item)}, ${skipAmount(ML, most)}.`) };
  },
  goal(p) {
    const [was, now] = [part(p.was), part(p.now)];
    const from = lines(p.added > 0 && `നിങ്ങൾ ഇട്ടത് ${rupees(p.added)}${p.fromSkips > 0 ? ',' : '.'}`, p.fromSkips > 0 && `വേണ്ടെന്ന് വെച്ചതിൽ നിന്ന് ${rupees(p.fromSkips)}.`);
    const moved = was === now ? now : `${was} → ${now}`;
    return { name: 'നിങ്ങളുടെ ലക്ഷ്യം', counted: `${rupees(p.target)}-ൽ ${rupees(p.saved)}`, ...(isShort(p.goal) ? { title: `${p.goal}: ${moved}`, line: from } : { title: moved, line: `${p.goal}.\n${from}` }) };
  },
  badge(p, { month, soFar }) {
    const { count: n, of } = p;
    const said = {
      slayer: { title: 'സബ്സ്ക്രിപ്ഷന് വിട', line: `${at(month)} ${n} പ്ലാൻ ക്യാൻസൽ ചെയ്തു.` },
      midnight: { title: 'പാതിരാ ഫുഡി', line: `${of} ഫുഡ് ഓർഡറിൽ ${n} എണ്ണം\nരാത്രി 11-ന് ശേഷം.` },
      after8: { title: 'രാത്രി 8 കഴിഞ്ഞുള്ള ഫുഡി', line: `${of} ഫുഡ് ഓർഡറിൽ ${n} എണ്ണം\nരാത്രി 8-ന് ശേഷം.` },
      minimalist: { title: 'മിതമായ ചെലവ്', line: `${n === 1 ? 'ബജറ്റ് ലിമിറ്റിനുള്ളിൽ' : `${n} ബജറ്റും ലിമിറ്റിനുള്ളിൽ`}, ${soFar ? 'കഴിഞ്ഞ മാസം ഇതേ ദിവസം വരെ ആയതിനെക്കാൾ' : 'അതിന് മുമ്പത്തെ മാസത്തെക്കാൾ'} ചെലവും കുറവ്.` },
      sayer: { title: '“വേണ്ട” എക്സ്പർട്ട്', line: `${at(month)} ${n} തവണ വേണ്ടെന്ന് പറഞ്ഞു.` },
      tracker: { title: 'കണക്കിൽ കിറുകൃത്യം', line: `${at(month)} ${n} പേയ്മെന്റ്, എല്ലാം ഒരിടത്ത്.` },
    }[p.who];
    return { name: `നിങ്ങളുടെ ${month} ബാഡ്ജ്`, ...said };
  },
};
