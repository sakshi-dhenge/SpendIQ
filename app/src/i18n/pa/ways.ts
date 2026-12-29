import { rupees } from '../../core/format.ts';
import type { waysCopy as Copy } from '../ways.ts';

export const waysCopy: (typeof Copy)['en-IN'] = {
  title: 'ਬਚਤ ਦੇ ਤਰੀਕੇ',
  keep: 'ਹਰ ਮਹੀਨੇ ਬਚਾਏ ਜਾ ਸਕਦੇ ਹਨ',
  sooner: (goal, days) => `ਅਜਿਹਾ ਹਰ ਮਹੀਨਾ ${goal} ਨੂੰ ${days} ਦਿਨ ਹੋਰ ਨੇੜੇ ਲਿਆਵੇਗਾ।`,
  then: 'ਇਸ ਤੋਂ ਬਾਅਦ',
  also: 'ਇਹ ਵੀ ਵੇਖਣ ਵਾਲਾ ਹੈ',
  less: (of, n, week) => {
    const [when, many] = [week ? 'ਹਫ਼ਤੇ ਵਿੱਚ' : 'ਮਹੀਨੇ ਵਿੱਚ', n === 1 ? 'ਇੱਕ' : 'ਦੋ'];
    return of === 'eating_out'
      ? `${when} ${many} ਵਾਰ ਘੱਟ ਬਾਹਰ ਖਾਣਾ`
      : of === 'store'
        ? `${when} ${many} ਵਾਰ ਘੱਟ ਸ਼ਾਪਿੰਗ`
        : of === 'food_app'
          ? `${when} ${many} ਫ਼ੂਡ ਆਰਡਰ ਘੱਟ`
          : `${when} ${many} ${of === 'cab' ? 'ਰਾਈਡ' : of === 'online' ? 'ਆਨਲਾਈਨ ਆਰਡਰ' : 'ਆਊਟਿੰਗ'} ਘੱਟ`;
  },
  seen: (month, count, each) => `${month} ਵਿੱਚ ${count}, ਹਰ ਵਾਰ ਲਗਭਗ ${rupees(each)}`,
  seenFees: (month, count, all, fees) => `${month} ਵਿੱਚ ${count}, ਕੁੱਲ ${rupees(all)}। ਲਗਭਗ ${rupees(fees)} ਪਲੇਟਫ਼ਾਰਮ ਫ਼ੀਸ ਸੀ।`,
  card: (name, places, month, missed) => ({
    title: `${places.length ? `${places.join(' ਅਤੇ ')} ਤੇ` : 'ਆਨਲਾਈਨ'} ${name} ਵਰਤੋ`,
    why: `${month} ਵਿੱਚ ${rupees(missed)} ਕਿਸੇ ਹੋਰ ਤਰੀਕੇ ਨਾਲ ਗਏ।`,
  }),
  cabs: (month, count, each, fare) => ({
    title: 'ਦੋ ਕੈਬ ਰਾਈਡਾਂ ਦੀ ਥਾਂ ਮੈਟਰੋ',
    why: `${month} ਵਿੱਚ ${count}, ਹਰ ਇੱਕ ਲਗਭਗ ${rupees(each)}। ਮੈਟਰੋ ਲਗਭਗ ${rupees(fare)}।`,
  }),
  twice: (job, names, all, least) => ({
    title: `ਇੱਕੋ ${{ music: 'ਮਿਊਜ਼ਿਕ', video: 'ਸਟ੍ਰੀਮਿੰਗ', storage: 'ਸਟੋਰੇਜ', ai: 'AI' }[job]} ਪਲਾਨ ਰੱਖੋ`,
    why: `${names}, ਮਿਲ ਕੇ ਮਹੀਨੇ ਦੇ ${rupees(all)}। ${least} ਛੱਡਣ ਨਾਲ ਇੰਨੇ ਰਹਿਣਗੇ।`,
  }),
  plan: (name, when) => ({
    title: `${name} ਬੰਦ ਕਰੋ`,
    why: `${when} ਰੀਨਿਊ ਹੋਵੇਗਾ। ਸਿਰਫ਼ ਉਦੋਂ, ਜੇ ਹੁਣ ਵਰਤੋਂ ਵਿੱਚ ਨਾ ਹੋਵੇ।`,
  }),
  lower: (w, n) => `${w.budget} ${rupees(n)} ਘਟਾਓ`,
  lowered: (w, limit) => `${w.budget} ਹੁਣ ਹਰ ਮਹੀਨੇ ${rupees(limit)} ਹੈ`,
  see: 'ਵੇਖੋ',
  plans: 'ਦੋਵੇਂ ਪਲਾਨ ਵੇਖੋ',
  theCard: 'ਕਾਰਡ ਵੇਖੋ',
  later: 'ਹੁਣ ਨਹੀਂ',
  laterSaid: 'ਠੀਕ ਹੈ, ਇਸ ਮਹੀਨੇ ਨਹੀਂ',
  none: { title: 'ਹਾਲੇ ਕੁਝ ਖ਼ਾਸ ਨਹੀਂ ਦਿਖਿਆ', note: 'ਮਹੀਨਾ ਅੱਗੇ ਵਧਣ ਤੇ ਮੈਂ ਤੁਹਾਡੇ ਆਰਡਰ, ਰਾਈਡ ਅਤੇ ਪਲਾਨ ਵੇਖਦੀ ਰਹਾਂਗੀ।' },
  now: (n) => `ਇਸ ਤੋਂ ਇਲਾਵਾ ਤੁਹਾਡੇ ਬੈਂਕ ਵਿੱਚ ${rupees(n)} ਵਾਧੂ ਹਨ, ਜੋ ਅੱਜ ਹੀ ਬਚਤ ਵਿੱਚ ਜਾ ਸਕਦੇ ਹਨ।`,
  home: (n) => `ਹਰ ਮਹੀਨੇ ${rupees(n)} ਬਚਾਏ ਜਾ ਸਕਦੇ ਹਨ`,
  homeNote: (first, more) => (more ? `${first}, ਅਤੇ ${more} ਹੋਰ` : first),
  go: 'ਤਰੀਕੇ ਵੇਖੋ',
  choose: 'ਸ਼ੁਰੂ ਕਰਨ ਲਈ ਇੱਕ ਚੁਣੋ',
  start: { title: 'ਬਚਤ ਕਿਵੇਂ ਸ਼ੁਰੂ ਕਰਾਂ?', note: 'ਚਾਣਕਿਆ ਨਾਲ ਗੱਲ ਕਰੋ' },
};
