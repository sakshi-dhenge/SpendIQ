import type { splitCopy as Copy } from '../split.ts';
import { exactly, rupees } from '../../core/format.ts';

const of = (total: number, what?: string, on?: string) => `${what ? `${what}, ` : 'மொத்தம் '}${exactly(total)}${on ? `, ${on}` : ''}`;

export const splitCopy: (typeof Copy)['en-IN'] = {
  each: 'ஒவ்வொருவருக்கும்', of,
  says: (n, total, people, what, on) => `ஒவ்வொருவரும் **${exactly(n)}** தர வேண்டும்: ${of(total, what, on)}, ${people} பேருக்குப் பிரித்தது.`,
  yours: 'உங்களுடையது', others: (n, all) => (n === 1 ? `உங்கள் நண்பரிடமிருந்து ${exactly(all)}` : `மற்ற ${n} பேரிடமிருந்து ${exactly(all)}`),
  count: 'என் பங்கை மட்டும் கணக்கிட', back: (n, w) => `${rupees(n)} மீண்டும் ${w.budgetOf}டில் சேரும்`, counted: (n, w) => `${rupees(n)} மீண்டும் ${w.budgetOf}டில் சேர்ந்தது`,
  send: 'அவர்களிடம் கேட்க', text: (n, what, on) => `வணக்கம், ${what ? `${what}${on ? `, ${on}` : ''}: ` : on ? `${on}: ` : ''}உங்கள் பங்கு ${exactly(n)}.`,
};
