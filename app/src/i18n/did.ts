import { rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr as end } from './words.ts';

/** Said at the foot of the page after something was done, beside the way back. */
const en = {
  undo: 'Undo',
  done: 'Done',
  keeping: (name: string) => `Keeping ${name}`,
  cancelled: (name: string) => `I won’t remind you about ${name}`,
  later: 'I’ll ask again later',
  budgets: 'Your budgets now match what you spend',
  bought: (n: number, budget: string) => `${rupees(n)} added to ${budget}`,
  stays: (n: number, budget: string) => `${rupees(n)} stays in ${budget}`,
  again: 'The sample month starts again',
  /** Asked before it does. */
  wipes: 'What you changed in it goes away.',
  restart: 'Start again',
};
type DidCopy = typeof en;

const hi: DidCopy = {
  undo: 'वापस लें',
  done: 'हो गया',
  keeping: (name) => `${name} चालू रहेगा`,
  cancelled: (name) => `${name} की याद अब नहीं दिलाऊँगी`,
  later: 'बाद में फिर पूछूँगी',
  budgets: 'बजट अब आपके असली खर्च के हिसाब से हैं',
  bought: (n, budget) => `${budget} में ${rupees(n)} जुड़ गए`,
  stays: (n, budget) => `${rupees(n)} ${budget} में ही रहे`,
  again: 'सैंपल महीना फिर से शुरू हो गया',
  wipes: 'इसमें आपने जो बदला है, वह हट जाएगा।',
  restart: 'फिर से शुरू करें',
};

const mr: DidCopy = {
  undo: 'मागे घ्या',
  done: 'झालं',
  keeping: (name) => `${name} चालू राहील`,
  cancelled: (name) => `${end(name, 'ची')} आठवण आता करणार नाही`,
  later: 'नंतर पुन्हा विचारेन',
  budgets: 'बजेट्स आता तुमच्या खऱ्या खर्चाप्रमाणे आहेत',
  bought: (n, budget) => `${end(budget, 'मध्ये')} ${rupees(n)} जोडले`,
  stays: (n, budget) => `${rupees(n)} ${end(budget, 'मध्येच')} राहिले`,
  again: 'सॅम्पल महिना पुन्हा सुरू झाला',
  wipes: 'यात तुम्ही जे बदललं ते निघून जाईल.',
  restart: 'पुन्हा सुरू करा',
};

export const didCopy: Record<Lang, DidCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
