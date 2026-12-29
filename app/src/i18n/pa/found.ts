import type { askCopy as Asks, foundCopy as Copy, foundKinds as Kinds, foundLines as Lines, foundTimes as Times } from '../found.ts';

export const foundCopy: (typeof Copy)['en-IN'] = {
  noticed: 'ਚਾਣਕਿਆ ਨੇ ਵੇਖਿਆ',
  options: 'ਵਿਕਲਪ',
  dismiss: 'ਕੰਮ ਦਾ ਨਹੀਂ',
  quiet: 'ਹੁਣ ਇਸ ਵਿਸ਼ੇ ਤੇ ਨਹੀਂ ਦੱਸਾਂਗੀ',
  payments: 'ਇਹ ਪੇਮੈਂਟ',
};

export const askCopy: (typeof Asks)['en-IN'] = {
  where: (c) => `ਇਸ ਮਹੀਨੇ ${c.on} ਪੈਸੇ ਕਿੱਥੇ ਗਏ?`, less: (c) => `${c.on} ਖ਼ਰਚ ਕਿਵੇਂ ਘਟਾਵਾਂ?`, versus: (c) => `ਪਿਛਲੇ ਮਹੀਨੇ ਦੇ ਮੁਕਾਬਲੇ ${c.on} ਕਿੰਨਾ ਖ਼ਰਚ ਹੋਇਆ?`,
  shop: (name) => `ਇਸ ਮਹੀਨੇ ${name} ਤੇ ਕਿੰਨਾ ਖ਼ਰਚ ਹੋਇਆ?`, bill: 'ਮੇਰਾ ਕਾਰਡ ਬਿੱਲ ਕਦੋਂ ਭਰਨਾ ਹੈ?', plans: 'ਮੇਰੀਆਂ ਕਿਹੜੀਆਂ ਸਬਸਕ੍ਰਿਪਸ਼ਨਾਂ ਚੱਲ ਰਹੀਆਂ ਹਨ?',
};

export const foundKinds: (typeof Kinds)['en-IN'] = {
  food_app: 'ਫ਼ੂਡ ਡਿਲੀਵਰੀ',
  eating_out: 'ਬਾਹਰ ਖਾਣਾ',
  quick: 'ਘਰ ਮੰਗਵਾਇਆ ਰਾਸ਼ਨ',
  grocery: 'ਕਰਿਆਨੇ ਦੀਆਂ ਦੁਕਾਨਾਂ',
  cab: 'ਕੈਬ',
  travel: 'ਸਫ਼ਰ',
  fuel: 'ਪੈਟਰੋਲ ਅਤੇ ਡੀਜ਼ਲ',
  online: 'ਆਨਲਾਈਨ ਸ਼ਾਪਿੰਗ',
  store: 'ਦੁਕਾਨਾਂ ਵਿੱਚ ਸ਼ਾਪਿੰਗ',
  fun: 'ਮਨੋਰੰਜਨ',
};

export const foundTimes: (typeof Times)['en-IN'] = {
  morning: 'ਸਵੇਰੇ',
  afternoon: 'ਦੁਪਹਿਰ ਨੂੰ',
  evening: 'ਸ਼ਾਮ ਨੂੰ',
  night: 'ਰਾਤ ਨੂੰ',
  weekends: 'ਸ਼ਨੀਵਾਰ ਅਤੇ ਐਤਵਾਰ ਨੂੰ',
  weekdays: 'ਸੋਮਵਾਰ ਤੋਂ ਸ਼ੁੱਕਰਵਾਰ ਦੇ ਵਿਚਕਾਰ',
};

const by = (f: { today: boolean; through: number }) => (f.today ? 'ਇਸ ਮਹੀਨੇ ਹੁਣ ਤੱਕ' : `${f.through} ਤਰੀਕ ਤੱਕ`);

export const foundLines: (typeof Lines)['en-IN'] = {
  on: (x) => x,
  shift: (f) => (f.toDoor && f.perPayment
    ? {
      title: 'ਰਾਸ਼ਨ ਹੁਣ ਵੱਧ ਵਾਰ ਘਰ ਮੰਗਵਾਇਆ ਜਾ ਰਿਹਾ ਹੈ',
      note: `${by(f)} ${f.count} ਵਾਰ, ਪਿਛਲੇ ਮਹੀਨੇ ਉਦੋਂ ਤੱਕ ${f.lastCount} ਵਾਰ। ਦੁਕਾਨ ਦਾ ਔਸਤ ਬਿੱਲ ${f.was} ਤੋਂ ਘਟ ਕੇ ${f.other} ਹੋਇਆ।`,
    }
    : f.perPayment
      ? {
        title: `${f.a} ਤੇ ਵੱਧ ਵਾਰ, ${f.b} ਤੇ ਛੋਟੀ ਰਕਮ`,
        note: `${by(f)} ${f.count} ਪੇਮੈਂਟ ਹੋਏ, ਪਿਛਲੇ ਮਹੀਨੇ ਇਸ ਤਰੀਕ ਤੱਕ ${f.lastCount} ਸਨ। ${f.b} ਤੇ ਔਸਤ ਪੇਮੈਂਟ ${f.was} ਤੋਂ ਘਟ ਕੇ ${f.other} ਹੋਇਆ।`,
      }
      : {
        title: `${f.a} ਤੇ ਵੱਧ, ${f.b} ਤੇ ਘੱਟ`,
        note: `${f.through} ਤਰੀਕ ਤੱਕ ਦਾ ਖ਼ਰਚ ਪਿਛਲੇ ਮਹੀਨੇ ਦੇ ਮੁਕਾਬਲੇ ${f.a} ਤੇ ${f.last} ਤੋਂ ਵਧ ਕੇ ${f.total} ਹੋਇਆ, ਅਤੇ ${f.b} ਤੇ ${f.was} ਤੋਂ ਘਟ ਕੇ ${f.other} ਹੋਇਆ।`,
      }),
  creep: (f) => ({
    title: `${f.a} ਤੇ ਹਰ ਵਾਰ ਔਸਤਨ ${f.more} ਵੱਧ ਖ਼ਰਚ`,
    note: `${by(f)} ${f.count} ਪੇਮੈਂਟਾਂ ਦੀ ਔਸਤ ${f.average} ਰਹੀ, ਜੋ ਪਿਛਲੇ ਮਹੀਨੇ ਇਸ ਤਰੀਕ ਤੱਕ ${f.before} ਸੀ।`,
  }),
  more_for_less: (f) => ({
    title: `${f.a} ਤੇ ਵੱਧ ਪੇਮੈਂਟ, ਫਿਰ ਵੀ ਘੱਟ ਖ਼ਰਚ`,
    note: `${by(f)} ${f.count} ਪੇਮੈਂਟਾਂ ਵਿੱਚ ${f.total} ਗਏ। ਪਿਛਲੇ ਮਹੀਨੇ ਇਸ ਤਰੀਕ ਤੱਕ ${f.lastCount} ਪੇਮੈਂਟਾਂ ਵਿੱਚ ${f.last} ਗਏ ਸਨ।`,
  }),
  win: (f) => ({
    title: `ਤੁਸੀਂ ${f.a} ’ਤੇ ਖ਼ਰਚ ਘੱਟ ਰੱਖਿਆ ਹੈ`,
    note: `ਹਰ ਮਹੀਨੇ ਦੇ ਪਹਿਲੇ ${f.through} ਦਿਨਾਂ ਵਿੱਚ ${f.old} ਵਿੱਚ ${f.earlier}, ${f.prev} ਵਿੱਚ ${f.last} ਅਤੇ ${f.m} ਵਿੱਚ ${f.total} ਖ਼ਰਚ ਹੋਏ।`,
  }),
  cluster: (f) => ({
    title: `${f.a} ਤੇ ਸਭ ਤੋਂ ਵੱਧ ਖ਼ਰਚ ${f.time}`,
    note: `${by(f)} ${f.all ? `ਪੂਰੇ ${f.total}` : `${f.total} ਵਿੱਚੋਂ ${f.part}`} ${f.time} ਖ਼ਰਚ ਹੋਏ।`,
  }),
};
