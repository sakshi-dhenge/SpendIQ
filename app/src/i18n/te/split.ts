import { exactly, rupees } from '../../core/format.ts';
import type { splitCopy as Copy } from '../split.ts';
import { te } from './ends.ts';

const of = (total: number, what?: string, on?: string) => `${what ? `${te(what, 'కి')} ` : 'మొత్తం '}${exactly(total)}${on ? `, ${on}` : ''}`;

export const splitCopy: (typeof Copy)['en-IN'] = {
  each: 'ఒక్కొక్కరికి', of,
  says: (n, total, people, what, on) => `ఒక్కొక్కరు **${exactly(n)}** ఇవ్వాలి: ${of(total, what, on)}, ${people} మందికి పంచితే.`,
  yours: 'మీది', others: (n, all) => `${n === 1 ? 'మీ ఫ్రెండ్ నుంచి' : `మిగతా ${n} మంది నుంచి`} ${exactly(all)}`,
  count: 'నా వంతే లెక్కించండి', back: (n, w) => `${rupees(n)} తిరిగి ${te(w.budgetOf, 'లోకి')} వస్తుంది`, counted: (n, w) => `${rupees(n)} తిరిగి ${te(w.budgetOf, 'లో')} చేరింది`,
  send: 'వాళ్లని అడగండి', text: (n, what, on) => `హాయ్, ${what ? `${what} ఖర్చులో ` : ''}${on ? `(${on}) ` : ''}మీ వంతు ${exactly(n)}.`,
};
