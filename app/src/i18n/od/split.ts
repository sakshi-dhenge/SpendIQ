import { exactly, rupees } from '../../core/format.ts';
import type { splitCopy as Copy } from '../split.ts';

const of = (total: number, what?: string, on?: string) => (what ? `${[what, on].filter(Boolean).join(', ')}: ${exactly(total)}` : `ମୋଟ ${exactly(total)}`);

export const splitCopy: (typeof Copy)['en-IN'] = {
  each: 'ପ୍ରତିଜଣ',
  of,
  says: (n, total, people, what, on) => `ପ୍ରତ୍ୟେକଙ୍କ ଭାଗରେ ପଡ଼େ **${exactly(n)}**: ${of(total, what, on)}, ${people} ଜଣରେ ସମାନ ଭାଗ।`,
  yours: 'ଆପଣଙ୍କ',
  others: (n, all) => `${n === 1 ? 'ସାଙ୍ଗ' : `ବାକି ${n} ଜଣ`}ଙ୍କଠାରୁ ${exactly(all)}`,
  count: 'କେବଳ ମୋ ଭାଗ ଗଣନ୍ତୁ',
  back: (n, w) => `${rupees(n)} ଫେରିଯିବ ${w.budgetOf}କୁ`,
  counted: (n, w) => `${rupees(n)} ପୁଣି ${w.budgetOf}କୁ ଫେରିଛି`,
  send: 'ସେମାନଙ୍କୁ ମାଗନ୍ତୁ',
  text: (n, what, on) => `ନମସ୍କାର, ${on ? `${on}-ର ` : ''}${what ? `${what}-ରେ ` : ''}ଆପଣଙ୍କ ଭାଗରେ ପଡ଼ିଛି ${exactly(n)}।`,
};
