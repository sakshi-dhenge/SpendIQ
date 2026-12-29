import { rupees } from '../../core/format.ts';
import { date, feeFor, words, type feeWords as Fees, type insightCopy as Copy } from '../insights.ts';

export const feeWords: (typeof Fees)['en-IN'] = {
  bounced: 'ਬਾਊਂਸ ਹੋਏ ਪੇਮੈਂਟ ਦਾ',
  late: 'ਦੇਰ ਨਾਲ ਭਰਨ ਦਾ',
  balance: 'ਘੱਟ ਬੈਲੰਸ ਦਾ',
  sms: 'SMS ਅਲਰਟ ਦਾ',
  limit: 'ਲਿਮਿਟ ਪਾਰ ਕਰਨ ਦਾ',
  foreign: 'ਵਿਦੇਸ਼ੀ ਕਰੰਸੀ ਵਿੱਚ ਪੇਮੈਂਟ ਦਾ',
  interest: 'ਵਿਆਜ ਦਾ',
  cash: 'ਨਕਦ ਕਢਵਾਉਣ ਦਾ',
  card: 'ਕਾਰਡ ਰੱਖਣ ਦਾ',
};

export const insightCopy: (typeof Copy)['en-IN'] = {
  double: (f) => ({
    title: `${f.place} ਤੇ ਦੋ ਵਾਰ ਪੇਮੈਂਟ?`,
    note: `${date(f.on, 'pa-IN')} ਨੂੰ ${f.minutes} ਮਿੰਟ ਦੇ ਫ਼ਰਕ ਨਾਲ ਦੋ ਵਾਰ ${rupees(f.amount)}। ਜੇ ਇੱਕ ਗ਼ਲਤੀ ਨਾਲ ਹੋਇਆ ਤਾਂ ਵਾਪਸ ਮੰਗਿਆ ਜਾ ਸਕਦਾ ਹੈ।`,
    action: 'ਪੇਮੈਂਟ ਵੇਖੋ',
  }),
  short: (f) => ({
    title: `${date(f.by, 'pa-IN')} ਤੱਕ ${rupees(f.need)} ਹੋਰ ਚਾਹੀਦੇ ਹਨ`,
    note: `ਉਦੋਂ ਤੱਕ ${f.bank || 'ਤੁਹਾਡੇ ਬੈਂਕ'} ਵਿੱਚੋਂ ${rupees(f.leaves)} ਕੱਟਣਗੇ, ਅਤੇ ਹੁਣ ਉੱਥੇ ${rupees(f.has)} ਹਨ।`,
    action: 'ਕੀ ਕੱਟੇਗਾ, ਵੇਖੋ',
  }),
  part_paid: (f) => ({
    title: `ਕਾਰਡ ਬਿੱਲ ਦੇ ${rupees(f.left)} ਬਾਕੀ ਹਨ`,
    note: `${f.card}, ਆਖ਼ਰੀ ਤਰੀਕ ${date(f.due, 'pa-IN')}${f.late ? ' ਸੀ' : ''}। ਅਗਲੇ ਬਿੱਲ ਤੱਕ ਛੱਡਣ ਤੇ ਲਗਭਗ ${rupees(f.interest)} ਵਿਆਜ ਲੱਗੇਗਾ।`,
    action: 'ਕਾਰਡ ਵੇਖੋ',
  }),
  fees: (f) => ({
    title: `ਬੈਂਕ ਚਾਰਜ ਵਿੱਚ ${rupees(f.all)} ਗਏ`,
    note: `${f.count === 1 ? `${feeFor(f.name, 'pa-IN')}, ${date(f.on, 'pa-IN')}।` : `ਹਾਲ ਹੀ ਵਿੱਚ ${f.count} ਚਾਰਜ। ਸਭ ਤੋਂ ਵੱਡਾ ${rupees(f.most)}, ${feeFor(f.name, 'pa-IN')}।`} ਬੈਂਕ ਨੂੰ ਇਹ ਵਾਪਸ ਕਰਨ ਲਈ ਕਿਹਾ ਜਾ ਸਕਦਾ ਹੈ।`,
    action: 'ਪੇਮੈਂਟ ਵੇਖੋ',
  }),
  twice: (f) => ({
    title: `ਇੱਕੋ ਵੇਲੇ ${f.count} ${{ music: 'ਮਿਊਜ਼ਿਕ', video: 'ਸਟ੍ਰੀਮਿੰਗ', storage: 'ਸਟੋਰੇਜ', ai: 'AI' }[f.job]} ਪਲਾਨ`,
    note: `${f.names}: ਮਹੀਨੇ ਦੇ ${rupees(f.all)}। ${f.least} ਤੋਂ ਬਿਨਾਂ ਇਸ ਵਿੱਚੋਂ ${rupees(f.saves)} ਤੁਹਾਡੇ ਕੋਲ ਰਹਿਣਗੇ।`,
    action: 'ਨਿਯਮਿਤ ਚਾਰਜ ਵੇਖੋ',
  }),
  price_up: (f) => ({
    title: `${f.name} ${rupees(f.more)} ਮਹਿੰਗਾ ਹੋਇਆ`,
    note: `ਪਹਿਲਾਂ ${rupees(f.was)} ਸੀ, ਹੁਣ ${rupees(f.now)} ਹੈ। ਸਾਲ ਭਰ ਵਿੱਚ ${rupees(f.year)} ਵੱਧ।`,
    action: 'ਨਿਯਮਿਤ ਚਾਰਜ ਵੇਖੋ',
  }),
  orders: (f) => ({
    title: `ਇਸ ਮਹੀਨੇ ${f.count} ਫ਼ੂਡ ਆਰਡਰ`,
    note: `ਕੁੱਲ ${rupees(f.all)}, ਹਰ ਵਾਰ ਲਗਭਗ ${rupees(f.each)}। ਅਗਲੇ ਮਹੀਨੇ ਦੋ ਘੱਟ ਹੋਣ ਤਾਂ ਲਗਭਗ ${rupees(f.saves)} ਰਹਿਣਗੇ।`,
    action: 'ਖਾਣਾ ਵੇਖੋ',
  }),
  visits: (f) => ({
    title: `${f.app} ${f.opened} ਵਾਰ ਖੋਲ੍ਹਿਆ, ${f.paid ? `${f.paid} ਵਾਰ ਪੇਮੈਂਟ` : 'ਇੱਕ ਵੀ ਪੇਮੈਂਟ ਨਹੀਂ'}`,
    note: 'ਪਿਛਲੇ 7 ਦਿਨਾਂ ਵਿੱਚ, ਜਿੰਨੇ ਪੇਮੈਂਟ ਮੈਨੂੰ ਦਿਖੇ।',
    action: 'ਪੇਮੈਂਟ ਵੇਖੋ',
  }),
  baskets: (f) => ({
    title: `ਰਾਸ਼ਨ ਦੀਆਂ ${f.count} ਛੋਟੀਆਂ ਡਿਲੀਵਰੀਆਂ`,
    note: `ਇਸ ਮਹੀਨੇ ਹਰ ਵਾਰ ਲਗਭਗ ${rupees(f.each)}। ਹਰ ਆਰਡਰ ਤੇ ਵੱਖਰਾ ਚਾਰਜ ਲੱਗ ਸਕਦਾ ਹੈ, ਇੱਕ ਵੱਡੇ ਆਰਡਰ ਤੇ ਇੱਕੋ ਵਾਰ।`,
    action: 'ਰਾਸ਼ਨ ਵੇਖੋ',
  }),
  cabs: (f) => ({
    title: `${f.count} ਕੈਬ ਰਾਈਡ, ${rupees(f.all)}`,
    note: `ਇੱਕ ਰਾਈਡ ਲਗਭਗ ${rupees(f.each)}, ਅਤੇ ਤੁਹਾਡੀ ਮੈਟਰੋ ਲਗਭਗ ${rupees(f.fare)}। ਦੋ ਵਾਰ ਮੈਟਰੋ ਲੈਣ ਨਾਲ ${rupees(f.keeps)} ਰਹਿਣਗੇ।`,
    action: 'ਸਫ਼ਰ ਵੇਖੋ',
  }),
  big_one: (f) => ({
    title: `ਇੱਕ ਪੇਮੈਂਟ ਨਾਲ ${words('pa-IN', f).budget} ਪਾਰ`,
    note: `${f.place}, ${rupees(f.amount)}। ${f.without ? `ਇਸ ਤੋਂ ਬਿਨਾਂ ${rupees(f.without)} ਬਾਕੀ ਰਹਿੰਦੇ।` : 'ਇਸ ਤੋਂ ਬਿਨਾਂ ਬਜਟ ਬਿਲਕੁਲ ਠੀਕ ਰਹਿੰਦਾ।'}`,
    action: 'ਬਜਟ ਵੇਖੋ',
  }),
  month: (f) => ({
    title: `${words('pa-IN', f).on} ਆਮ ਨਾਲੋਂ ${rupees(f.by)} ${f.way === 'less' ? 'ਘੱਟ' : 'ਵੱਧ'} ਖ਼ਰਚ`,
    note: `${f.spent ? `ਹੁਣ ਤੱਕ ${rupees(f.spent)}` : 'ਹੁਣ ਤੱਕ ਕੁਝ ਨਹੀਂ'}। ਪਿਛਲੇ ਦੋ ਮਹੀਨਿਆਂ ਵਿੱਚ ਇਸ ਦਿਨ ਤੱਕ ਲਗਭਗ ${rupees(f.usual)} ਹੋਏ ਸਨ।`,
    action: 'ਬਜਟ ਵੇਖੋ',
  }),
  free: (f) => ({
    title: `ਹੁਣ ${f.goal} ਲਈ ${rupees(f.amount)} ਪਾਏ ਜਾ ਸਕਦੇ ਹਨ`,
    note: `${f.all ? 'ਹੁਣ ਸਿਰਫ਼ ਇੰਨੇ ਹੀ ਬਾਕੀ ਹਨ।' : `ਇਹ ${f.days} ਦਿਨ ਪਹਿਲਾਂ ਪੂਰਾ ਹੋਵੇਗਾ।`}${f.of > f.amount ? ` ਕੁੱਲ ${rupees(f.of)} ਬਚਾਏ ਜਾ ਸਕਦੇ ਹਨ, ਇਹ ਉਸ ਵਿੱਚੋਂ ਹਨ।` : ''} ਕਾਰਡ, ਨਿਯਮਿਤ ਪੇਮੈਂਟ ਤੇ ਬਜਟ ਲਈ ਪੈਸੇ ਪਹਿਲਾਂ ਹੀ ਵੱਖਰੇ ਰੱਖੇ ਹਨ।`,
    action: 'ਕਿਵੇਂ, ਵੇਖੋ',
  }),
  ahead: (f) => ({
    title: `${f.goal} ${f.days} ਦਿਨ ਅੱਗੇ ਹੈ`,
    note: `ਖ਼ਰੀਦ ਛੱਡ ਕੇ ਜਾਂ ਹੋਰ ਪੈਸੇ ਜੋੜ ਕੇ ਤੁਸੀਂ ਪਲਾਨ ਨਾਲੋਂ ${rupees(f.extra)} ਵੱਧ ਜਮ੍ਹਾਂ ਕੀਤੇ। ਹੁਣ ਇਹ ${date(f.by, 'pa-IN')} ਤੱਕ ਪੂਰਾ ਹੋ ਸਕਦਾ ਹੈ।`,
    action: 'ਟੀਚਾ ਵੇਖੋ',
  }),
  refund: (f) => ({
    title: `${f.place} ਤੋਂ ${rupees(f.amount)} ਵਾਪਸ ਆਏ`,
    note: f.budget ? `ਇਹ ਤੁਹਾਡੇ ${words('pa-IN', f).budgetOf} ਵਿੱਚ ਵਾਪਸ ਜੁੜ ਗਏ ਹਨ।` : 'ਇਹ ਹੁਣ ਖ਼ਰਚ ਵਿੱਚ ਨਹੀਂ ਗਿਣੇ ਜਾਂਦੇ।',
    action: 'ਪੇਮੈਂਟ ਵੇਖੋ',
  }),
};
