import type { splitCopy as Copy } from '../split.ts';
import { exactly, rupees } from '../../core/format.ts';
import { at, into, turned } from './forms.ts';

const of = (total: number, what?: string, on?: string) => `${what ? `${what}, ` : 'ആകെ '}${exactly(total)}${on ? `, ${turned(on)}` : ''}`;

export const splitCopy: (typeof Copy)['en-IN'] = {
  each: 'ഓരോരുത്തർക്കും', of,
  says: (n, total, people, what, on) => `ഓരോരുത്തരും **${exactly(n)}** കൊടുക്കണം: ${of(total, what, on)}, ${people} പേർക്ക് പങ്കിട്ടത്.`,
  yours: 'നിങ്ങളുടേത്', others: (n, all) => (n === 1 ? `സുഹൃത്തിൽ നിന്ന് ${exactly(all)}` : `മറ്റ് ${n} പേരിൽ നിന്ന് ${exactly(all)}`),
  count: 'എന്റെ പങ്ക് മാത്രം കൂട്ടുക', back: (n, w) => `${rupees(n)} ${into(w.budget)} തിരിച്ചു പോകും`, counted: (n, w) => `${rupees(n)} വീണ്ടും ${at(w.budget)} ഉണ്ട്`,
  send: 'അവരോട് ചോദിക്കുക', text: (n, what, on) => `ഹായ്, ${what ? `${what}${on ? `, ${turned(on)}` : ''}: ` : on ? `${turned(on)}: ` : ''}നിങ്ങളുടെ പങ്ക് ${exactly(n)}.`,
};
