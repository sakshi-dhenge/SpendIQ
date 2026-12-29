import type { widgetCopy as Copy } from '../widget.ts';

export const widgetCopy: (typeof Copy)['en-IN'] = {
  start: 'ਸ਼ੁਰੂ ਕਰਨ ਲਈ ਟੈਪ ਕਰੋ',
  ask: 'SpendIQ ਨੂੰ ਪੁੱਛੋ',
  pin: { title: 'ਹੋਮ ਸਕ੍ਰੀਨ ਤੇ ਜੋੜੋ', note: 'SpendIQ ਖੋਲ੍ਹੇ ਬਿਨਾਂ ਵੇਖੋ ਕਿੰਨਾ ਬਾਕੀ ਹੈ।' },
  over: 'ਇਸ ਮਹੀਨੇ ਵੱਧ',
  plan: (item) => `ਅੱਜ ${item} ਲਈ`,
  counted: 'ਬਜਟ ਵਿੱਚ ਪਹਿਲਾਂ ਹੀ ਗਿਣਿਆ ਹੋਇਆ ਹੈ',
  kept: (n) => `${n} ਖ਼ਰਚ ਨਹੀਂ ਹੋਏ`,
  saved: 'ਖ਼ਰਚ ਨਹੀਂ ਹੋਏ',
  stays: 'ਹਾਲੇ ਵੀ ਤੁਹਾਡੇ ਬਜਟ ਵਿੱਚ ਹਨ',
  sooner: (goal, days) => (days ? `ਜੁੜ ਗਏ, ${goal} ਹੁਣ ${days} ਦਿਨ ਪਹਿਲਾਂ` : `${goal} ਲਈ ਵਾਲਿਟ ਵਿੱਚ ਹਨ`),
};
