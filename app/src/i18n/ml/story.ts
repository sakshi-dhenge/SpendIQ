import type { storyCopy as Copy } from '../story.ts';
import { rupees } from '../../core/format.ts';
import { at, into, than } from './forms.ts';

export const storyCopy: (typeof Copy)['en-IN'] = {
  row: (month) => `നിങ്ങളുടെ ${month}, 30 സെക്കൻഡിൽ`,
  rowNote: 'നിങ്ങളുടെ പേയ്മെന്റുകൾ വെച്ച് ചാണക്യ പറയും',
  nudge: (month) => ({ title: `നിങ്ങളുടെ ${month}, 30 സെക്കൻഡിൽ`, body: 'നിങ്ങളുടെ പേയ്മെന്റുകൾ വെച്ച് ചാണക്യ വായിച്ചുതരും.' }),
  all: (month, count, amount, soFar) => `${at(month)} ${soFar ? 'ഇതുവരെ ' : ''}${count} പേയ്മെന്റ്, ആകെ ${rupees(amount)}.`,
  where: (first, amount, then, most, monthly) => `${most ? `ഏറ്റവും കൂടുതൽ ചെലവായത് ${first}` : `പേരറിയാവുന്നതിൽ ഏറ്റവും കൂടുതൽ ചെലവായത് ${first}`}, ${rupees(amount)}.${then.length ? ` പിന്നെ ${then.join(', ')}.` : ''}${monthly ? ` എല്ലാ മാസവും പോകുന്ന ${rupees(monthly)} ഇതിൽ കൂട്ടിയിട്ടില്ല.` : ''}`,
  changed: (by, more, before, sameDay) => `ഇത് ${than(before)}${sameDay ? ', ഇതേ ദിവസം വരെ,' : ''} ${rupees(by)} ${more ? 'കൂടുതലാണ്' : 'കുറവാണ്'}.`,
  reason: (name, by, more) => `${name} മാത്രം ${rupees(by)} ${more ? 'കൂടുതൽ' : 'കുറവ്'}.`,
  reasonGone: (name, by, month) => `അതിൽ ${rupees(by)} ${name}, ${month ? at(month) : 'ഇത്തവണ'} അവിടെ ചെലവില്ല.`,
  reasonNew: (name, by, before) => `അതിൽ ${rupees(by)} ${name}, ${at(before)} അത് ഇല്ലായിരുന്നു.`,
  monthly: 'എല്ലാ മാസവും',
  short: { people: 'ആളുകൾ', bills: 'ബിൽ', health: 'ഹെൽത്ത്', fun: 'വിനോദം', cash: 'ക്യാഷ്', local: 'അടുത്ത കട' },
  wentBack: (name, count, amount) => `${name}: ${count} തവണ, ആകെ ${rupees(amount)}.`,
  next: (month, what, keeps) => `${into(month)} ഒരു കാര്യം: ${what}. മാസം ${rupees(keeps)} മിച്ചം വരും.`,
  nextGoal: (month, what, keeps, goal, days) => `${into(month)} ഒരു കാര്യം: ${what}. മാസം ${rupees(keeps)} മിച്ചം വരും, ${goal} ${days === 1 ? 'ഒരു ദിവസം' : `${days} ദിവസം`} നേരത്തെ എത്തും.`,
  stop: '.',
  kept: 'മിച്ചം',
  days: (till, month) => `${month} 1–${till}`,
  ask: 'ചാണക്യയോട് ചോദിക്കുക',
  plan: (month) => ({ label: `${month} പ്ലാൻ ചെയ്യുക`, ask: `എനിക്കുവേണ്ടി ${month} പ്ലാൻ ചെയ്യൂ` }),
  question: (what) => `അടുത്ത മാസം ഇത് എങ്ങനെ തുടങ്ങാം: ${what}?`,
  close: 'അടയ്ക്കുക',
  sound: (on) => (on ? 'ശബ്ദം ഓഫ് ചെയ്യുക' : 'ശബ്ദം ഓൺ ചെയ്യുക'),
  part: (n, of) => `ഭാഗം ${n} / ${of}`,
  hint: 'അടുത്ത ഭാഗത്തിന് വലതുവശത്തും മുമ്പത്തേതിന് ഇടതുവശത്തും ടാപ്പ് ചെയ്യൂ. നിർത്തിവെക്കാൻ അമർത്തിപ്പിടിക്കൂ.',
};
