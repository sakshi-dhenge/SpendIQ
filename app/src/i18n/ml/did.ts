import type { didCopy as Copy } from '../did.ts';
import { rupees } from '../../core/format.ts';

export const didCopy: (typeof Copy)['en-IN'] = {
  undo: 'തിരിച്ചെടുക്കുക',
  done: 'കഴിഞ്ഞു',
  keeping: (name) => `${name} തുടരും`,
  cancelled: (name) => `${name}: ഇനി ഓർമ്മിപ്പിക്കില്ല`,
  later: 'പിന്നെ ചോദിക്കാം',
  budgets: 'ബജറ്റ് ഇപ്പോൾ നിങ്ങളുടെ ചെലവിനൊത്താണ്',
  bought: (n, budget) => `${budget} ബജറ്റിൽ ${rupees(n)} ചേർത്തു`,
  stays: (n, budget) => `${budget} ബജറ്റിൽ ${rupees(n)} അവിടെത്തന്നെ`,
  again: 'സാമ്പിൾ മാസം വീണ്ടും തുടങ്ങുന്നു',
  wipes: 'ഇതിൽ നിങ്ങൾ മാറ്റിയതെല്ലാം പോകും.',
  restart: 'വീണ്ടും തുടങ്ങുക',
};
