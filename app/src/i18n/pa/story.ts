import { rupees } from '../../core/format.ts';
import type { storyCopy as Copy } from '../story.ts';

export const storyCopy: (typeof Copy)['en-IN'] = {
  row: (month) => `ਤੁਹਾਡਾ ${month}, 30 ਸਕਿੰਟਾਂ ਵਿੱਚ`,
  rowNote: 'ਚਾਣਕਿਆ ਸੁਣਾਵੇਗਾ, ਤੁਹਾਡੇ ਆਪਣੇ ਪੇਮੈਂਟਾਂ ਨਾਲ',
  nudge: (month) => ({ title: `ਤੁਹਾਡਾ ${month}, 30 ਸਕਿੰਟਾਂ ਵਿੱਚ`, body: 'ਆਪਣੇ ਪੇਮੈਂਟਾਂ ਦੀ ਕਹਾਣੀ ਚਾਣਕਿਆ ਦੀ ਆਵਾਜ਼ ਵਿੱਚ ਸੁਣੋ।' }),
  all: (month, count, amount, soFar) => (soFar ? `${month} ਵਿੱਚ ਹੁਣ ਤੱਕ ${count} ਪੇਮੈਂਟ ਹੋਏ, ਕੁੱਲ ${rupees(amount)}।` : `${month} ਵਿੱਚ ${count} ਪੇਮੈਂਟ ਹੋਏ, ਕੁੱਲ ${rupees(amount)}।`),
  where: (first, amount, then, most, monthly) => `${most ? '' : 'ਜੋ ਪਛਾਣ ਵਿੱਚ ਆਇਆ, ਉਸ ਵਿੱਚੋਂ '}ਸਭ ਤੋਂ ਵੱਧ ${first}: ${rupees(amount)}।${then.length ? ` ਉਸ ਤੋਂ ਬਾਅਦ ${then.join(' ਅਤੇ ')}।` : ''}${monthly ? ` ਹਰ ਮਹੀਨੇ ਜਾਣ ਵਾਲੇ ${rupees(monthly)} ਇਸ ਤੋਂ ਵੱਖਰੇ ਹਨ।` : ''}`,
  changed: (by, more, before, sameDay) => (sameDay ? `ਇਹ ${before} ਦੀ ਇਸੇ ਤਰੀਕ ਤੱਕ ਦੇ ਖ਼ਰਚ ਨਾਲੋਂ ${rupees(by)} ${more ? 'ਵੱਧ' : 'ਘੱਟ'} ਹੈ।` : `ਇਹ ${before} ਨਾਲੋਂ ${rupees(by)} ${more ? 'ਵੱਧ' : 'ਘੱਟ'} ਹੈ।`),
  reason: (name, by, more, _sameDay) => `ਇਕੱਲੇ ${name} ਤੇ ${rupees(by)} ${more ? 'ਵੱਧ' : 'ਘੱਟ'} ਗਏ।`,
  reasonGone: (name, by, month) => `ਇਸ ਵਿੱਚੋਂ ${rupees(by)} ${name} ਦੇ ਹਨ, ਜਿੱਥੇ ${month ? `${month} ਵਿੱਚ` : 'ਇਸ ਵਾਰ'} ਜਾਣਾ ਨਹੀਂ ਹੋਇਆ।`,
  reasonNew: (name, by, before) => `ਇਸ ਵਿੱਚੋਂ ${rupees(by)} ${name} ਦੇ ਹਨ, ਜੋ ${before} ਵਿੱਚ ਨਹੀਂ ਸੀ।`,
  monthly: 'ਹਰ ਮਹੀਨੇ',
  short: { people: 'ਲੋਕ', bills: 'ਬਿੱਲ', health: 'ਸਿਹਤ', fun: 'ਮਨੋਰੰਜਨ', cash: 'ਨਕਦ', local: 'ਨੇੜਲੀਆਂ ਦੁਕਾਨਾਂ' },
  wentBack: (name, count, amount) => `${name} ਤੇ ${count} ਵਾਰ ਪੇਮੈਂਟ ਹੋਇਆ, ਕੁੱਲ ${rupees(amount)}।`,
  next: (month, what, keeps) => `${month} ਲਈ ਇੱਕ ਗੱਲ: ${what}। ਇਸ ਨਾਲ ਹਰ ਮਹੀਨੇ ${rupees(keeps)} ਰਹਿਣਗੇ।`,
  nextGoal: (month, what, keeps, goal, days) => `${month} ਲਈ ਇੱਕ ਗੱਲ: ${what}। ਇਸ ਨਾਲ ਹਰ ਮਹੀਨੇ ${rupees(keeps)} ਰਹਿਣਗੇ, ਅਤੇ ${goal} ${days} ਦਿਨ ਹੋਰ ਨੇੜੇ ਆਵੇਗਾ।`,
  stop: '।',
  kept: 'ਰਹਿਣਗੇ',
  days: (till, month) => `1–${till} ${month}`,
  ask: 'ਚਾਣਕਿਆ ਨੂੰ ਪੁੱਛੋ',
  plan: (month) => ({ label: `${month} ਦਾ ਪਲਾਨ ਬਣਾਓ`, ask: `ਮੇਰੇ ਲਈ ${month} ਦਾ ਪਲਾਨ ਬਣਾਓ` }),
  question: (what) => `ਅਗਲੇ ਮਹੀਨੇ ਇਹ ਕਿਵੇਂ ਸ਼ੁਰੂ ਕਰਾਂ: ${what}?`,
  close: 'ਬੰਦ ਕਰੋ',
  sound: (on) => (on ? 'ਆਵਾਜ਼ ਬੰਦ ਕਰੋ' : 'ਆਵਾਜ਼ ਚਾਲੂ ਕਰੋ'),
  part: (n, of) => `${of} ਵਿੱਚੋਂ ਹਿੱਸਾ ${n}`,
  hint: 'ਅਗਲੇ ਹਿੱਸੇ ਲਈ ਸੱਜੇ ਪਾਸੇ ਟੈਪ ਕਰੋ, ਪਿਛਲੇ ਲਈ ਖੱਬੇ ਪਾਸੇ। ਰੋਕਣ ਲਈ ਦਬਾ ਕੇ ਰੱਖੋ।',
};
