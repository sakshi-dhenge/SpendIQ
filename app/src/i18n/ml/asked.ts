import type { askedCopy as Copy } from '../asked.ts';
import { rupees } from '../../core/format.ts';
import { from as out, isIn, on as onDay, to, turned, within } from './forms.ts';

export const askedCopy: (typeof Copy)['en-IN'] = {
  goal: {
    target: (name) => `${name} ലക്ഷ്യം`, saved: (name) => `${to(name)} ഇതുവരെ സേവ് ആയത്`, when: (name) => `അന്ന് ${to(name)} മുഴുവൻ തുകയും ആകും`, pace: (name, date) => `എല്ലാ മാസവും വെച്ചാൽ ${name} ${onDay(date)} എത്തും`,
    toGo: (n) => `ഇനി ${rupees(n)} കൂടി വേണം.`, has: (n) => `ഇതുവരെ ${rupees(n)} സേവ് ആയി.`, by: (n, date) => `മാസം ${rupees(n)} വെച്ചാൽ ${onDay(date)} എത്താം.`, days: (days, n) => `അതിന് ഇനി ${days} ദിവസം, മാസം ${rupees(n)} വെച്ചാൽ.`,
  },
  keep: {
    from: (n, w) => `${out(w.budget)} ${rupees(n)} എടുക്കാം.`, fromText: (left, till, stays, w) => (stays ? `അവിടെ ${till} ${rupees(left)} ബാക്കിയുണ്ട്, അതുകൊണ്ട് ${w.for} ${rupees(stays)} ഉണ്ടാകും.` : `അവിടെ ${till} ബാക്കിയുള്ളത് അത്രയാണ്.`),
    few: (n) => `ഒന്നിലധികം ബജറ്റുകളിൽ നിന്ന് ${rupees(n)} എടുക്കാം.`, line: (name, n, left) => `${name}: ബാക്കി ${rupees(left)}, അതിൽ ${rupees(n)}`,
    most: (n) => `ഈ മാസം ബജറ്റുകളിൽ നിന്ന് കൂടിയാൽ ${rupees(n)} എടുക്കാം.`, mostText: (short) => `ഇത് നിങ്ങൾ സേവ് ചെയ്യാൻ ഉദ്ദേശിച്ചതിനെക്കാൾ ${rupees(short)} കുറവാണ്.`,
    not: (w) => `${out(w.budget)} മാത്രം പറ്റില്ല.`, notText: (left, short, w) => `${w.for} ${rupees(left)} ബാക്കിയുണ്ട്, ഉദ്ദേശിച്ചതിനെക്കാൾ ${rupees(short)} കുറവ്.`, rest: (w, left) => `ബാക്കി ${out(w.budget)} എടുക്കാം, അവിടെ ${rupees(left)} ഉണ്ട്.`,
  },
  due: { after: (card) => `${card} ബിൽ അടയ്ക്കാനുള്ള അവസാന ദിവസം`, text: (n, least) => `${rupees(n)} അടയ്ക്കണം.${least ? ` മിനിമം ${rupees(least)}.` : ''}` },
  minimum: { after: (card) => `${card} ബില്ലിൽ ബാക്കി കിടക്കും`, text: (least, on) => `മിനിമം ${rupees(least)}, ${within(on)}. അത് മാത്രം അടച്ചാൽ ബാക്കിയുള്ളതിനെല്ലാം പലിശ വരും. എത്രയെന്ന് ബാങ്കിന്റെ മെസേജിൽ ഇല്ല.` },
  paidWith: { card: (card) => `${card} വഴിയാണ് കൊടുത്തത്.`, bank: (bank) => `${bank} അക്കൗണ്ടിൽ നിന്നാണ് പോയത്.`, unknown: 'ഏതിൽ നിന്നാണെന്ന് ബാങ്കിന്റെ മെസേജിൽ ഇല്ല.', row: (name, n, on) => `${name}, ${rupees(n)}, ${turned(on)}.`, line: (from, n) => `${from}: ${rupees(n)}` },
  topOne: (name, n, on) => `ഏറ്റവും വലുത് **${rupees(n)}**: ${name}, ${turned(on)}.`,
  thisOne: (name, n, on) => `**${rupees(n)}**, ${name}, ${turned(on)}.`,
  skipped: { line: (what, n) => `വേണ്ടെന്ന് വെച്ചത് ${what}, ${rupees(n)}`, note: (all, left) => `ഒന്നും ചെലവായി കൂട്ടിയിട്ടില്ല. ${left ? `${left} ` : ''}വേണ്ടെന്ന് വെച്ചതുകൊണ്ട് ഈ മാസം ${all} ചെലവായില്ല.` },
  back: 'മറ്റുള്ളവർ തരാനുള്ളത്',
  inYear: 'ഒരു വർഷത്തിൽ മിച്ചം',
  sum: 'ആകെ',
  under: (what, w) => `${what} ${isIn(w.budget)}. മാറ്റാൻ, “ഷോപ്പിങ്ങിലേക്ക് മാറ്റൂ” എന്ന് പറയൂ.`,
  noBudget: (what) => `${what} ഒരു ബജറ്റിലും ഇല്ല, അതുകൊണ്ട് ബജറ്റിൽ നിന്ന് ഒന്നും കുറയില്ല. മാസത്തെ ആകെ ചെലവിൽ മാത്രം വരും. മാറ്റാൻ, “ഷോപ്പിങ്ങിലേക്ക് മാറ്റൂ” എന്ന് പറയൂ.`,
};
