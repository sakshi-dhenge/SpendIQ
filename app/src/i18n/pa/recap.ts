import type { recapCopy as Copy } from '../recap.ts';

export const recapCopy: (typeof Copy)['en-IN'] = {
  of: (n, all) => `${all} ਵਿੱਚੋਂ ${n}`,
  paused: 'ਰੁਕਿਆ ਹੋਇਆ ਹੈ',
  pause: 'ਰੋਕੋ',
  play: 'ਚਲਾਓ',
  listen: 'ਸੁਣੋ',
  stop: 'ਬੰਦ ਕਰੋ',
  next: 'ਅੱਗੇ',
  back: 'ਪਿਛਲਾ ਪੇਜ',
  close: 'ਬੰਦ ਕਰੋ',
  ways: 'ਬਚਤ ਦੇ ਤਰੀਕੇ ਵੇਖੋ',
  row: (month, soFar) => (soFar ? `ਤੁਹਾਡਾ ${month}, ਹੁਣ ਤੱਕ` : `ਤੁਹਾਡਾ ${month}`),
  rowNote: 'ਜੋ ਖ਼ਾਸ ਰਿਹਾ, ਇੱਕ-ਇੱਕ ਪੇਜ ਤੇ',
  nudge: (month) => ({ title: `ਤੁਹਾਡਾ ${month}`, body: 'ਤੁਹਾਡੇ ਆਪਣੇ ਪੇਮੈਂਟਾਂ ਵਿੱਚ ਜੋ ਖ਼ਾਸ ਰਿਹਾ, ਇੱਕ-ਇੱਕ ਪੇਜ ਤੇ।' }),
};
