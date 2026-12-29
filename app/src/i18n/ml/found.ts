import type { askCopy as Ask, foundCopy as Copy, foundKinds as Kinds, foundLines as Lines, foundTimes as Times } from '../found.ts';

export const foundCopy: (typeof Copy)['en-IN'] = { noticed: 'ചാണക്യ ശ്രദ്ധിച്ചത്', options: 'ഓപ്ഷനുകൾ', dismiss: 'ഇത് ഉപകരിച്ചില്ല', quiet: 'ഇതിനെക്കുറിച്ച് ഇനി പറയില്ല', payments: 'ഈ പേയ്മെന്റുകൾ' };

export const askCopy: (typeof Ask)['en-IN'] = {
  where: (c) => `ഈ മാസം ${c.on} എവിടെയൊക്കെ ചെലവായി?`, less: (c) => `${c.on} എങ്ങനെ കുറച്ച് ചെലവാക്കാം?`, versus: (c) => `കഴിഞ്ഞ മാസത്തെ അപേക്ഷിച്ച് ${c.on} എത്ര ചെലവായി?`,
  shop: (name) => `ഈ മാസം ${name} ചെലവ് എത്രയാണ്?`, bill: 'എന്റെ കാർഡ് ബിൽ എപ്പോഴാണ് അടയ്ക്കേണ്ടത്?', plans: 'ഏതൊക്കെ സബ്സ്ക്രിപ്ഷന് ഞാൻ പണം കൊടുക്കുന്നുണ്ട്?',
};

export const foundKinds: (typeof Kinds)['en-IN'] = { food_app: 'ഫുഡ് ഡെലിവറി', eating_out: 'പുറത്തു നിന്നുള്ള ഭക്ഷണം', quick: 'ഗ്രോസറി ഡെലിവറി', grocery: 'ഗ്രോസറി കട', cab: 'ക്യാബ്', travel: 'യാത്ര', fuel: 'പെട്രോൾ, ഡീസൽ', online: 'ഓൺലൈൻ ഷോപ്പിങ്', store: 'കടയിലെ ഷോപ്പിങ്', fun: 'വിനോദം' };

export const foundTimes: (typeof Times)['en-IN'] = { morning: 'രാവിലെ', afternoon: 'ഉച്ചയ്ക്ക്', evening: 'വൈകിട്ട്', night: 'രാത്രി', weekends: 'ശനിയും ഞായറും', weekdays: 'തിങ്കൾ മുതൽ വെള്ളി വരെ' };

const hours = { morning: 'രാവിലെ 5 മുതൽ ഉച്ചയ്ക്ക് 12 വരെ', afternoon: 'ഉച്ചയ്ക്ക് 12 മുതൽ വൈകിട്ട് 5 വരെ', evening: 'വൈകിട്ട് 5 മുതൽ രാത്രി 9 വരെ', night: 'രാത്രി 9 മുതൽ രാവിലെ 5 വരെ', weekdays: 'തിങ്കൾ മുതൽ വെള്ളി വരെ', weekends: 'ശനിയും ഞായറും' };
const by = (f: { today: boolean; through: number }) => (f.today ? 'ഈ മാസം ഇതുവരെ' : `ഈ മാസം ${f.through}-ാം തീയതി വരെ`);

export const foundLines: (typeof Lines)['en-IN'] = {
  on: (x) => x,
  shift: (f) => (f.perPayment
    ? { title: `${f.a} കൂടുതൽ തവണ, ${f.b} ശരാശരി കുറഞ്ഞു`, note: `${by(f)} ${f.count} തവണ, കഴിഞ്ഞ മാസം ഇതേ ദിവസം വരെ ${f.lastCount} തവണ. ${f.than === 'grocery' ? 'കടയിലെ ബില്ലിന്റെ ശരാശരി' : `${f.b} ശരാശരി`} ${f.was}-ൽ നിന്ന് ${f.other} ആയി കുറഞ്ഞു.` }
    : { title: `${f.a} കൂടുതൽ, ${f.b} കുറവ്`, note: `${f.through}-ാം തീയതി വരെ: ${f.a} കഴിഞ്ഞ മാസം ${f.last}, ഈ മാസം ${f.total}. ${f.b} ${f.was}-ൽ നിന്ന് ${f.other} ആയി കുറഞ്ഞു.` }),
  creep: (f) => ({ title: `${f.a} · ഓരോ തവണയും ${f.more} കൂടുതൽ`, note: `${by(f)} ${f.count} പേയ്മെന്റിന്റെ ശരാശരി ${f.average}. കഴിഞ്ഞ മാസം ഇതേ തീയതി വരെ ${f.before}.` }),
  more_for_less: (f) => ({ title: `${f.a}: കൂടുതൽ തവണ, പക്ഷേ ചെലവ് കുറവ്`, note: `${by(f)} ${f.count} പേയ്മെന്റ്, ആകെ ${f.total}. കഴിഞ്ഞ മാസം ഇതേ തീയതി വരെ ${f.lastCount} പേയ്മെന്റ്, ${f.last}.` }),
  win: (f) => ({ title: `${f.a}: ചെലവ് കുറഞ്ഞു വരുന്നു`, note: `ഓരോ മാസവും ആദ്യത്തെ ${f.through} ദിവസം: ${f.old} ${f.earlier}, ${f.prev} ${f.last}, ${f.m} ${f.total}.` }),
  cluster: (f) => ({ title: `${f.a}: ചെലവ് കൂടുതൽ ${f.time}`, note: `${by(f)} ആയ ${f.all ? `${f.total} മുഴുവനും` : `${f.total}-ൽ ${f.part}`} പോയത് ${f.when === 'all' ? 'ഈ മാസം' : hours[f.when]}.` }),
};
