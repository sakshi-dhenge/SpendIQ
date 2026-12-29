import type { homeCopy as Copy } from '../home.ts';
import { rupees } from '../../core/format.ts';

const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')}, ${names.at(-1)}` : names[0]);

export const homeCopy: (typeof Copy)['en-IN'] = {
  parts: { morning: 'രാവിലെ', day: 'ഉച്ച', evening: 'വൈകിട്ട്', night: 'രാത്രി' },
  low: (w) => `${listed(w.map((x) => x.for))} കുറച്ചേ ബാക്കിയുള്ളൂ`,
  todo: 'ചെയ്യാനുള്ളത്', know: 'അറിഞ്ഞിരിക്കാൻ',
  calm: { title: 'ഇന്ന് ഒന്നും ചെയ്യാനില്ല', note: 'എന്തെങ്കിലും ഉണ്ടെങ്കിൽ പറയാം.' },
  more: (n) => `${n} എണ്ണം കൂടി കാണാം`, less: 'കുറച്ച് കാണാം',
  known: {
    renews: (name) => `${name} പുതുക്കും`, every: { week: 'എല്ലാ ആഴ്ചയും', month: 'എല്ലാ മാസവും', quarter: 'മൂന്ന് മാസം കൂടുമ്പോൾ', year: 'വർഷത്തിൽ ഒരിക്കൽ' },
    goal: (saved, early) => `${early > 0 ? `${early} ദിവസം നേരത്തെ` : 'ശരിയായി പോകുന്നു'}, ${rupees(saved)} സേവ് ആയി`,
    goalWaits: 'ഈ മാസം പണം ബാക്കിയാകും വരെ കാത്തിരിക്കാം',
    skipped: (n, days) => `${n === 1 ? 'ഒരു ചെലവ്' : `${n} ചെലവ്`} വേണ്ടെന്ന് വെച്ചതുകൊണ്ട് ${days} ദിവസം നേരത്തെ`,
  },
  pill: { debit: 'ക്യാൻസൽ ചെയ്യാൻ', how: 'എങ്ങനെ നിർത്താം', learn: 'ചേർക്കുക', reached: 'തിരഞ്ഞെടുക്കുക', move: (n) => `${rupees(n)} മാറ്റുക`, put: (n) => `${rupees(n)} ചേർക്കുക`, yes: 'ഒന്നുതന്നെ' },
  guess: { title: 'ഞാൻ ഇട്ട ബജറ്റ് ഒരു ഊഹമായിരുന്നു', note: 'സാധാരണ ചെലവാകുന്ന തുക വെക്കാം', action: 'വെക്കുക' },
  starting: (more) => `ആദ്യം ഞാൻ കണക്കാക്കിയ തുക ഈ ബജറ്റുകളിലായി വീതിച്ചു. ${more ? `${rupees(more)} കൂടി ഇതുവരെ ഒരു ബജറ്റിലും ഇല്ല. ` : ''}മാറ്റാൻ ഒന്നിൽ ടാപ്പ് ചെയ്യൂ.`,
  leftFor: (what) => `${what} ബാക്കി`,
  budgets: 'ഈ മാസം ഓരോ ബജറ്റിലും എത്ര ബാക്കി',
  budgetLeft: (n) => `ഈ മാസം ${rupees(n)} ബാക്കി`,
  budgetOver: (n) => `ഈ മാസം ${rupees(n)} കൂടുതൽ`,
  goalPlan: (saved, target) => `${rupees(target)}-ൽ ${rupees(saved)}, കണക്കിൽ മാത്രം`,
  goalDone: 'മുഴുവൻ സേവ് ആയി',
  hintSay: '31-ന് കൂട്ടുകാരുടെ കൂടെ ഡിന്നർ, 1200',
  thenShops: 'ഇനി വില താരതമ്യം ചെയ്യാം',
  start: { title: 'മാസം എത്ര പണം വരും?', text: 'അപ്പോൾ മാസം മുഴുവൻ എത്ര ബാക്കിയുണ്ടെന്ന് കാണിക്കാം.', action: 'ശമ്പളം ചേർക്കുക' },
  first: { title: 'ഇന്ന് എന്ത് ചെലവായി?', text: 'എല്ലാം ഒറ്റയടിക്ക് പറയൂ, “ചായ 20, ഓട്ടോ 80, ലഞ്ച് 150” എന്നപോലെ.', action: 'പറയാം', pay: 'ചേർക്കുക' },
};
