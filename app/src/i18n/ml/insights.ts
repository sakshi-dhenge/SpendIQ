import type { feeWords as Fees, insightCopy as Copy } from '../insights.ts';
import { rupees } from '../../core/format.ts';
import { date as dated, feeFor, words } from '../insightHelpers.ts';
import { at, from as out, on, within, to } from './forms.ts';

const ML = 'ml-IN';
const date = (day: string) => dated(day, ML);
const times = (n: number) => (n === 1 ? 'ഒരു തവണ' : n === 2 ? 'രണ്ടു തവണ' : `${n} തവണ`);

export const feeWords: (typeof Fees)['en-IN'] = {
  bounced: 'ബൗൺസായ പേയ്മെന്റിന്', late: 'വൈകി അടച്ചതിന്', balance: 'ബാലൻസ് കുറഞ്ഞതിന്', sms: 'SMS അലർട്ടിന്', limit: 'ലിമിറ്റ് കടന്നതിന്', foreign: 'വിദേശ കറൻസിയിൽ കൊടുത്തതിന്', interest: 'പലിശ', cash: 'ക്യാഷ് എടുത്തതിന്', card: 'കാർഡിന്റെ ഫീസ്',
};

export const insightCopy: (typeof Copy)['en-IN'] = {
  double: (f) => ({ title: `${at(f.place)} രണ്ടു തവണ കൊടുത്തോ?`, note: `${on(date(f.on))} ${f.minutes === 1 ? 'ഒരു മിനിറ്റ്' : `${f.minutes} മിനിറ്റ്`} ഇടവിട്ട് ${rupees(f.amount)} വീതം രണ്ടു തവണ. ഒന്ന് അബദ്ധമാണെങ്കിൽ, തിരിച്ചു ചോദിക്കൂ.`, action: 'പേയ്മെന്റ് കാണാം' }),
  short: (f) => ({ title: `${within(date(f.by))} ${rupees(f.need)} കൂടി വേണം`, note: `അതിന് മുമ്പ് ${out(f.bank || 'ബാങ്ക്')} ${rupees(f.leaves)} പോകും, അവിടെ ഇപ്പോൾ ${rupees(f.has)} ഉണ്ട്.`, action: 'എന്തൊക്കെ പോകുമെന്ന് കാണാം' }),
  part_paid: (f) => ({ title: `കാർഡ് ബില്ലിൽ ${rupees(f.left)} ബാക്കി`, note: `${f.card}, അടയ്ക്കേണ്ട തീയതി ${date(f.due)}${f.late ? ' ആയിരുന്നു' : ''}. അടുത്ത ബിൽ വരെ വിട്ടാൽ, ഏകദേശം ${rupees(f.interest)} പലിശ വരും.`, action: 'കാർഡ് കാണാം' }),
  fees: (f) => ({ title: `ബാങ്ക് ഫീസായി ${rupees(f.all)} പോയി`, note: `${f.count === 1 ? `${feeFor(f.name, ML)}, ${date(f.on)}.` : `ഈയിടെ ${f.count} ചാർജ്. ഏറ്റവും വലുത് ${rupees(f.most)}, ${feeFor(f.name, ML)}.`} ഇത് തിരിച്ചു തരാൻ ബാങ്കിനോട് ചോദിക്കാം.`, action: 'പേയ്മെന്റ് കാണാം' }),
  twice: (f) => ({ title: `ഒരേസമയം ${f.count === 2 ? 'രണ്ട്' : f.count} ${{ music: 'മ്യൂസിക്', video: 'സ്ട്രീമിങ്', storage: 'സ്റ്റോറേജ്', ai: 'AI' }[f.job]} പ്ലാൻ`, note: `${f.names}: മാസം ${rupees(f.all)}. ${f.least} ഇല്ലെങ്കിൽ അതിൽ ${rupees(f.saves)} മിച്ചം വരും.`, action: 'പതിവ് പേയ്മെന്റുകൾ കാണാം' }),
  price_up: (f) => ({ title: `${f.name} ${rupees(f.more)} കൂടി`, note: `മുമ്പ് ${rupees(f.was)}, ഇപ്പോൾ ${rupees(f.now)}. വർഷത്തിൽ ${rupees(f.year)} കൂടുതൽ.`, action: 'പതിവ് പേയ്മെന്റുകൾ കാണാം' }),
  orders: (f) => ({ title: `ഈ മാസം ${f.count} ഫുഡ് ഓർഡർ`, note: `ആകെ ${rupees(f.all)}, ഓരോന്നും ഏകദേശം ${rupees(f.each)}. അടുത്ത മാസം രണ്ടെണ്ണം കുറച്ചാൽ ഏകദേശം ${rupees(f.saves)} മിച്ചം വരും.`, action: 'ഫുഡ് കാണാം' }),
  visits: (f) => ({ title: `${f.app}: ${times(f.opened)} തുറന്നു, ${f.paid ? `${times(f.paid)} പണം കൊടുത്തു` : 'പേയ്മെന്റ് ഇല്ല'}`, note: '7 ദിവസത്തിൽ, എനിക്ക് കാണാവുന്ന പേയ്മെന്റുകളിൽ നിന്ന്.', action: 'പേയ്മെന്റുകൾ കാണാം' }),
  baskets: (f) => ({ title: `${f.count} ചെറിയ ഗ്രോസറി ഡെലിവറി`, note: `ഈ മാസം ഓരോന്നും ഏകദേശം ${rupees(f.each)}. ഓരോന്നിനും വേറെ ചാർജ് വരാം, ഒരുമിച്ച് ഓർഡർ ചെയ്താൽ ഒരു തവണ മതി.`, action: 'ഗ്രോസറി കാണാം' }),
  cabs: (f) => ({ title: `${f.count} ക്യാബ് റൈഡ്, ${rupees(f.all)}`, note: `ഒരു റൈഡിന് ഏകദേശം ${rupees(f.each)}, നിങ്ങളുടെ മെട്രോ യാത്രയ്ക്ക് ഏകദേശം ${rupees(f.fare)}. രണ്ടെണ്ണം മാറ്റിയാൽ ${rupees(f.keeps)} മിച്ചം വരും.`, action: 'യാത്ര കാണാം' }),
  big_one: (f) => ({ title: `ഒറ്റ പേയ്മെന്റിൽ ${words(ML, f).budget} കടന്നു`, note: `${f.place}, ${rupees(f.amount)}. ${f.without ? `അതില്ലായിരുന്നെങ്കിൽ ${rupees(f.without)} ബാക്കിയുണ്ടായേനെ.` : 'അതില്ലായിരുന്നെങ്കിൽ കൃത്യം ബജറ്റിൽ നിന്നേനെ.'}`, action: 'ബജറ്റ് കാണാം' }),
  month: (f) => ({ title: `${words(ML, f).on} പതിവിലും ${rupees(f.by)} ${f.way === 'less' ? 'കുറവ്' : 'കൂടുതൽ'}`, note: `ഇതുവരെ ${f.spent ? rupees(f.spent) : 'ഒന്നുമില്ല'}. കഴിഞ്ഞ രണ്ട് മാസം ഈ ദിവസം വരെ ഏകദേശം ${rupees(f.usual)}.`, action: 'ബജറ്റ് കാണാം' }),
  free: (f) => ({ title: `${rupees(f.of)} സേവ് ചെയ്യാം`, note: `${f.all ? `${to(f.goal)} ഇനി ${rupees(f.amount)} മാത്രം മതി` : f.days < 1 ? `വെർച്വൽ വാലറ്റിൽ ഇട്ടാൽ, ${f.goal} കുറച്ചുകൂടി അടുത്താകും` : `വെർച്വൽ വാലറ്റിൽ ഇട്ടാൽ, ${f.goal} ${f.days === 1 ? 'ഒരു ദിവസം' : `${f.days} ദിവസം`} നേരത്തെ എത്തും`}. കാർഡിനും ബില്ലുകൾക്കും ബജറ്റുകൾക്കും ഉള്ള പണം നേരത്തെ മാറ്റിവെച്ചിട്ടുണ്ട്.`, action: 'എങ്ങനെയെന്ന് കാണാം' }),
  refund: (f) => ({ title: `${out(f.place)} ${rupees(f.amount)} തിരിച്ചു വന്നു`, note: f.budget ? `അത് വീണ്ടും ${at(words(ML, f).budget)} ഉണ്ട്.` : 'അത് ഇനി ചെലവായി കൂട്ടില്ല.', action: 'പേയ്മെന്റ് കാണാം' }),
};
