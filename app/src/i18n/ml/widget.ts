import type { widgetCopy as Copy } from '../widget.ts';
import { into } from './forms.ts';

export const widgetCopy: (typeof Copy)['en-IN'] = {
  start: 'തുടങ്ങാൻ ടാപ്പ് ചെയ്യൂ', ask: 'SpendIQ-നോട് ചോദിക്കൂ',
  pin: { title: 'ഹോം സ്ക്രീനിൽ ചേർക്കുക', note: 'SpendIQ തുറക്കാതെ തന്നെ എത്ര ബാക്കിയുണ്ടെന്ന് കാണാം.' },
  over: 'ഈ മാസം കൂടുതൽ',
  plan: (item) => `ഇന്ന് ${item}`, counted: 'നേരത്തെ ബജറ്റിലുണ്ട്',
  kept: (n) => `${n} ചെലവായില്ല`, saved: 'ചെലവായില്ല', stays: 'ഇപ്പോഴും ബജറ്റിലുണ്ട്',
  sooner: (goal, days) => (days ? `${goal} ${days} ദിവസം നേരത്തെ എത്തും` : `${into(goal)} കൂടുതൽ അടുത്തു`),
};
