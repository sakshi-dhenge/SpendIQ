import { exactly, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr, type CategoryWords as W } from './words.ts';

/** One bill between friends: what each pays, and the message that asks them for it. */
const en = {
  each: 'each', of: (total: number, what?: string, on?: string) => `${exactly(total)}${what ? ` for ${what}` : ' in all'}${on ? `, ${on}` : ''}`,
  yours: 'Yours', others: (n: number, all: number) => `${exactly(all)} from ${n === 1 ? 'your friend' : `the other ${n}`}`,
  count: 'Count only my share', back: (n: number, w: W) => `${rupees(n)} goes back to ${w.inline}`, counted: (n: number, w: W) => `${rupees(n)} is back in ${w.inline}`,
  send: 'Ask them for it', text: (n: number, what?: string, on?: string) => `Hi! Your share${what ? ` for ${what}` : ''}${on ? ` on ${on}` : ''} is ${exactly(n)}.`,
};
type Copy = typeof en;
const hi: Copy = {
  each: 'हर एक के', of: (total, what, on) => (what ? `${[what, on].filter(Boolean).join(', ')}: ${exactly(total)}` : `कुल ${exactly(total)}`),
  yours: 'आपका', others: (n, all) => `${n === 1 ? 'दोस्त' : `बाकी ${n}`} से ${exactly(all)}`,
  count: 'सिर्फ़ मेरा हिस्सा गिनें', back: (n, w) => `${w.budgetOf} में ${rupees(n)} वापस आएँगे`, counted: (n, w) => `${w.budgetOf} में ${rupees(n)} वापस आ गए`,
  send: 'उनसे पैसे माँगें', text: (n, what, on) => `${on ? `${on} के ` : ''}${what ? `${what} ` : ''}${on || what ? 'में ' : ''}आपका हिस्सा ${exactly(n)} है।`,
};
const mrCopy: Copy = {
  each: 'प्रत्येकी', of: (total, what, on) => (what ? hi.of(total, what, on) : `एकूण ${exactly(total)}`),
  yours: 'तुमचा', others: (n, all) => `${n === 1 ? 'मित्राकडून' : `बाकी ${n} जणांकडून`} ${exactly(all)}`,
  count: 'फक्त माझा वाटा मोजा', back: (n, w) => `${mr(w.budgetOf, 'मध्ये')} ${rupees(n)} परत येतील`, counted: (n, w) => `${mr(w.budgetOf, 'मध्ये')} ${rupees(n)} परत आले`,
  send: 'त्यांच्याकडे पैसे मागा', text: (n, what, on) => `${on ? `${mr(on, 'च्या')} ` : ''}${what ? `${what} मधला ` : ''}तुमचा वाटा ${exactly(n)} आहे.`,
};
export const splitCopy: Record<Lang, Copy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };
