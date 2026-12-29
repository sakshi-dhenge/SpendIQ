import type { About, whatIfCopy as Copy } from '../whatIf.ts';
import { rupees } from '../../core/format.ts';
import { at, on, turned } from './forms.ts';

const list = (names: string[]) => names.join(', ');
const label = (a: About): string => (a.is === 'orders' ? 'ഓർഡർ' : a.is === 'cabs' ? 'ക്യാബ്' : a.is === 'names' ? list(a.names) : a.name);

export const whatIfCopy: (typeof Copy)['en-IN'] = {
  title: 'മാസം മിച്ചം',
  list,
  lead: (a, how) => {
    if (typeof how === 'object') return a.is === 'orders' ? `${how.fewer} ഓർഡർ കുറച്ചാൽ` : a.is === 'cabs' ? `${how.fewer} ക്യാബ് കുറച്ചാൽ` : a.is === 'names' ? `${list(a.names)}: ${how.fewer} പേയ്മെന്റ് കുറച്ചാൽ` : `${a.on} ${how.fewer} പേയ്മെന്റ് കുറച്ചാൽ`;
    if (a.is === 'orders') return how === 'half' ? 'ഓർഡർ പകുതിയാക്കിയാൽ' : 'ഫുഡ് ഡെലിവറി വേണ്ടെന്ന് വെച്ചാൽ';
    if (a.is === 'cabs') return how === 'half' ? 'ക്യാബ് യാത്രകൾ പകുതിയാക്കിയാൽ' : 'ക്യാബ് വേണ്ടെന്ന് വെച്ചാൽ';
    if (a.is === 'names') return how === 'half' ? `${list(a.names)} ചെലവ് പകുതിയാക്കിയാൽ` : `${list(a.names)} വേണ്ടെന്ന് വെച്ചാൽ`;
    return how === 'half' ? `${a.on} ചെലവാകുന്നത് പകുതിയാക്കിയാൽ` : `${a.on} ഒന്നും ചെലവാക്കിയില്ലെങ്കിൽ`;
  },
  label,
  keeps: (lead, n) => `${lead} മാസം ${n} മിച്ചം വരും`,
  none: (name, date) => `ഒന്നും വേണ്ടെന്ന് വെച്ചില്ലെങ്കിൽ ഒന്നും മാറില്ല${name ? `: ${name} തീയതി അതുതന്നെ, ${turned(date ?? '')}` : ''}.`,
  more: (n) => `മാസം ${n} കൂടുതൽ`,
  goal: (name, sooner, date) => `. അങ്ങനെ ${name} ${sooner} നേരത്തെ, ${on(date)} എത്തും.`,
  moreGoal: (name, sooner, date) => ` വെച്ചാൽ ${name} ${sooner} നേരത്തെ, ${on(date)} എത്തും.`,
  same: (name, date) => `. ${name} തീയതി അതുതന്നെ, ${turned(date)}: മാറ്റം ഒരു ദിവസത്തിൽ താഴെയാണ്.`,
  short: (n) => `. സാധാരണ മാസത്തിൽ ശമ്പളത്തെക്കാൾ ${rupees(n)} കൂടുതൽ ചെലവാകുന്നുണ്ട്, അതുകൊണ്ട് ഇത് ആദ്യം അതിലേക്ക് പോകും.`,
  year: (n) => `, വർഷത്തിൽ ${rupees(n)}.`,
  moreYear: (n) => ` വെച്ചാൽ വർഷത്തിൽ ${rupees(n)}.`,
  span: (days) => (days >= 14 ? `${Math.round(days / 7)} ആഴ്ച` : days === 1 ? 'ഒരു ദിവസം' : `${days} ദിവസം`),
  basis: (months, usual) => (!months ? 'ഈ മാസം ഇതുവരെയുള്ളത് വെച്ച്.' : months === 1 ? (usual ? `കഴിഞ്ഞ മാസം ${rupees(usual)} ചെലവായി.` : 'കഴിഞ്ഞ മാസം ചെലവായ അത്രയും.') : `കഴിഞ്ഞ ${months} മാസത്തെ ശരാശരി${usual ? ` ${rupees(usual)}` : ''}.`),
  card: {
    aMonth: 'മാസം മിച്ചം', moreAMonth: 'മാസം കൂടുതൽ', count: (month, out, all) => `${month}: ${all}-ൽ ${out} വേണ്ടെന്ന് വെച്ചു.`, hint: 'മാറ്റാൻ ഒന്നിൽ ടാപ്പ് ചെയ്യൂ.',
    kept: 'മിച്ചം', today: 'ഇന്ന്', was: (date) => `മുമ്പ് ${turned(date)}`, sooner: (span) => `${span} നേരത്തെ`, sameDay: 'അതേ ദിവസം',
    short: 'സാധാരണ മാസത്തിലെ കുറവ്', shortNote: 'മിച്ചം വരുന്നത് ആദ്യം ഇതിലേക്ക് പോകും.', year: 'ഒരു വർഷത്തിൽ',
    payment: (n, out) => `${rupees(n)}, ${out ? 'വേണ്ടെന്ന് വെച്ചു' : 'കൊടുത്തത്'}`,
    do: (month) => `${at(month)} ഇത് ചെയ്യുക`, sets: (w, n, usual) => `${w.budget} ${rupees(n)}: സാധാരണ ${rupees(usual)}, അതിൽ മിച്ചം കുറച്ചത്`,
    set: (w, n, date) => `${turned(date)} മുതൽ ${w.budget} ${rupees(n)}`,
  },
};
