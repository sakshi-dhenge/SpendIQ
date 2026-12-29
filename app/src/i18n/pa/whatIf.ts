import { rupees } from '../../core/format.ts';
import type { whatIfCopy as Copy } from '../whatIf.ts';

const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} ਅਤੇ ${names.at(-1)}` : names[0] ?? '');

export const whatIfCopy: (typeof Copy)['en-IN'] = {
  title: 'ਮਹੀਨੇ ਵਿੱਚ ਰਹਿਣਗੇ',
  list,
  lead: (a, how) => {
    if (typeof how === 'object') {
      return a.is === 'orders'
        ? `${how.fewer} ਆਰਡਰ ਘੱਟ ਕਰਨ ਨਾਲ`
        : a.is === 'cabs'
          ? `${how.fewer} ਕੈਬ ਘੱਟ ਲੈਣ ਨਾਲ`
          : a.is === 'names'
            ? `${list(a.names)} ਤੇ ${how.fewer} ਪੇਮੈਂਟ ਘੱਟ ਕਰਨ ਨਾਲ`
            : `${a.on} ${how.fewer} ਪੇਮੈਂਟ ਘੱਟ ਕਰਨ ਨਾਲ`;
    }
    if (a.is === 'orders') return how === 'half' ? 'ਅੱਧੇ ਆਰਡਰ ਕਰਨ ਨਾਲ' : 'ਫ਼ੂਡ ਡਿਲੀਵਰੀ ਬੰਦ ਕਰਨ ਨਾਲ';
    if (a.is === 'cabs') return how === 'half' ? 'ਅੱਧੀ ਵਾਰ ਕੈਬ ਲੈਣ ਨਾਲ' : 'ਕੈਬ ਬੰਦ ਕਰਨ ਨਾਲ';
    if (a.is === 'names') return how === 'half' ? `${list(a.names)} ਤੇ ਅੱਧਾ ਖ਼ਰਚ ਕਰਨ ਨਾਲ` : `${list(a.names)} ਬੰਦ ਕਰਨ ਨਾਲ`;
    return how === 'half' ? `${a.on} ਅੱਧਾ ਖ਼ਰਚ ਕਰਨ ਨਾਲ` : `${a.on} ਕੁਝ ਖ਼ਰਚ ਨਾ ਕਰਨ ਨਾਲ`;
  },
  label: (a) => (a.is === 'orders' ? 'ਆਰਡਰ' : a.is === 'cabs' ? 'ਕੈਬ' : a.is === 'names' ? list(a.names) : a.name),
  keeps: (lead, n) => `${lead} ਹਰ ਮਹੀਨੇ ${n} ਰਹਿਣਗੇ`,
  none: (name, date) => `ਕੁਝ ਨਾ ਛੱਡਣ ਤੇ ਕੁਝ ਨਹੀਂ ਬਦਲੇਗਾ${name ? `: ${name} ${date} ਨੂੰ ਹੀ ਰਹੇਗਾ` : ''}।`,
  more: (n) => `ਹਰ ਮਹੀਨੇ ${n} ਹੋਰ`,
  goal: (name, sooner, date) => `, ਅਤੇ ${name} ${sooner} ਪਹਿਲਾਂ ਪੂਰਾ ਹੋਵੇਗਾ, ${date} ਨੂੰ।`,
  moreGoal: (name, sooner, date) => ` ਰੱਖਣ ਨਾਲ ${name} ${sooner} ਪਹਿਲਾਂ ਪੂਰਾ ਹੋਵੇਗਾ, ${date} ਨੂੰ।`,
  same: (name, date) => `। ${name} ${date} ਨੂੰ ਹੀ ਰਹੇਗਾ: ਇਸ ਨਾਲ ਇੱਕ ਦਿਨ ਤੋਂ ਘੱਟ ਫ਼ਰਕ ਪੈਂਦਾ ਹੈ।`,
  short: (n) => `। ਆਮ ਮਹੀਨੇ ਵਿੱਚ ਖ਼ਰਚ ਤੁਹਾਡੀ ਤਨਖ਼ਾਹ ਨਾਲੋਂ ${rupees(n)} ਵੱਧ ਹੈ, ਇਸ ਲਈ ਪਹਿਲਾਂ ਉਹ ਘਾਟ ਪੂਰੀ ਹੋਵੇਗੀ।`,
  year: (n) => `, ਸਾਲ ਵਿੱਚ ${rupees(n)}।`,
  moreYear: (n) => ` ਰੱਖਣ ਨਾਲ ਸਾਲ ਵਿੱਚ ${rupees(n)} ਹੋਣਗੇ।`,
  span: (days) => (days >= 14 ? `${Math.round(days / 7)} ਹਫ਼ਤੇ` : `${days} ਦਿਨ`),
  basis: (months, usual) => (!months
    ? 'ਇਸ ਮਹੀਨੇ ਦੇ ਹੁਣ ਤੱਕ ਦੇ ਹਿਸਾਬ ਮੁਤਾਬਕ।'
    : months === 1
      ? (usual ? `ਪਿਛਲੇ ਮਹੀਨੇ ${rupees(usual)} ਗਏ ਸਨ।` : 'ਪਿਛਲੇ ਮਹੀਨੇ ਜਿੰਨੇ ਗਏ ਸਨ, ਓਨੇ।')
      : `ਪਿਛਲੇ ${months} ਮਹੀਨਿਆਂ ਦੀ ਔਸਤ${usual ? ` ${rupees(usual)} ਹੈ` : ''}।`),
  card: {
    aMonth: 'ਮਹੀਨੇ ਵਿੱਚ ਰਹਿਣਗੇ',
    moreAMonth: 'ਹਰ ਮਹੀਨੇ ਹੋਰ',
    count: (month, out, all) => `${month}: ${all} ਵਿੱਚੋਂ ${out} ਛੱਡੇ।`,
    hint: 'ਬਦਲਣ ਲਈ ਕਿਸੇ ਤੇ ਵੀ ਟੈਪ ਕਰੋ।',
    kept: 'ਰਹਿਣਗੇ',
    today: 'ਅੱਜ',
    was: (date) => `ਪਹਿਲਾਂ ${date}`,
    sooner: (span) => `${span} ਪਹਿਲਾਂ`,
    sameDay: 'ਉਹੀ ਦਿਨ',
    short: 'ਆਮ ਮਹੀਨੇ ਵਿੱਚ ਘੱਟ ਪੈਂਦੇ ਹਨ',
    shortNote: 'ਜੋ ਰਹੇਗਾ ਉਹ ਪਹਿਲਾਂ ਇੱਥੇ ਜਾਵੇਗਾ।',
    year: 'ਸਾਲ ਵਿੱਚ',
    payment: (n, out) => `${rupees(n)}, ${out ? 'ਛੱਡਿਆ' : 'ਦਿੱਤਾ'}`,
    do: (month) => `${month} ਵਿੱਚ ਇਹੀ ਕਰੋ`,
    sets: (w, n, usual) => `${w.budget} ${rupees(n)} ਹੋਵੇਗਾ: ਆਮ ${rupees(usual)} ਵਿੱਚੋਂ ਜੋ ਰੱਖੇ ਉਹ ਘਟਾ ਕੇ`,
    set: (w, n, date) => `${date} ਤੋਂ ${w.budget} ${rupees(n)}`,
  },
};
