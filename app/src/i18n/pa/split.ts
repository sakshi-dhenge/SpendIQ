import { exactly, rupees } from '../../core/format.ts';
import type { splitCopy as Copy } from '../split.ts';

const ofText = (total: number, what?: string, on?: string) => (what ? `${[what, on].filter(Boolean).join(', ')}: ${exactly(total)}` : `ਕੁੱਲ ${exactly(total)}${on ? `, ${on}` : ''}`);

export const splitCopy: (typeof Copy)['en-IN'] = {
  each: 'ਹਰ ਇੱਕ ਦੇ',
  of: ofText,
  says: (n, total, people, what, on) => `ਹਰ ਇੱਕ ਦੇ ਹਿੱਸੇ **${exactly(n)}** ਆਉਂਦੇ ਹਨ: ${ofText(total, what, on)}, ${people} ਲੋਕਾਂ ਵਿੱਚ ਬਰਾਬਰ।`,
  yours: 'ਤੁਹਾਡਾ',
  others: (n, all) => `${n === 1 ? 'ਤੁਹਾਡੇ ਦੋਸਤ' : `ਬਾਕੀ ${n}`} ਤੋਂ ${exactly(all)}`,
  count: 'ਸਿਰਫ਼ ਮੇਰਾ ਹਿੱਸਾ ਗਿਣੋ',
  back: (n, w) => `${rupees(n)} ${w.budgetOf} ਵਿੱਚ ਵਾਪਸ ਆਉਣਗੇ`,
  counted: (n, w) => `${rupees(n)} ${w.budgetOf} ਵਿੱਚ ਵਾਪਸ ਆ ਗਏ`,
  send: 'ਉਹਨਾਂ ਤੋਂ ਮੰਗੋ',
  text: (n, what, on) => `ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ${on ? `${on} ਦੇ ` : ''}${what ? `${what} ਵਾਲੇ ` : ''}${on || what ? 'ਖ਼ਰਚ ਵਿੱਚ ' : ''}ਤੁਹਾਡਾ ਹਿੱਸਾ ${exactly(n)} ਹੈ।`,
};
