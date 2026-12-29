import { rupees } from '../../core/format.ts';
import type { didCopy as Copy } from '../did.ts';
import { te } from './ends.ts';

export const didCopy: (typeof Copy)['en-IN'] = {
  undo: 'అన్‌డూ',
  done: 'అయింది',
  keeping: (name) => `${name} కొనసాగుతుంది`,
  cancelled: (name) => `${name} గురించి ఇక గుర్తు చేయను`,
  later: 'మళ్లీ తర్వాత అడుగుతాను',
  budgets: 'ఇప్పుడు బడ్జెట్లు మీ ఖర్చుకి తగ్గట్టు ఉన్నాయి',
  bought: (n, budget) => `${te(budget, 'లో')} ${rupees(n)} చేరింది`,
  stays: (n, budget) => `${rupees(n)} ${te(budget, 'లోనే')} ఉంది`,
  again: 'శాంపిల్ నెల మళ్లీ మొదలవుతుంది',
  wipes: 'మీరు చేసిన మార్పులు పోతాయి.',
  restart: 'మళ్లీ మొదలు',
};
