import type { skipsCopy as Copy } from '../skips.ts';
import { rupees } from '../../core/format.ts';

export const skipsCopy: (typeof Copy)['en-IN'] = {
  on: (shop) => (shop ? `${shop}-ல் தவிர்த்தது` : 'தவிர்த்தது'),
  ask: 'சுமாராக எவ்வளவு இருக்கும்?', leaveOut: 'தொகை வேண்டாம்', typeIt: 'டைப் செய்ய', back: 'பின்செல்ல', save: 'முடிந்தது',
  range: ({ from, to }) => (to === undefined ? `${rupees(from)}-க்கு மேல்` : `${rupees(from)} முதல் ${rupees(to)}`),
  about: (n) => `சுமார் ${n}`, least: (n) => `${n} அல்லது அதற்கு மேல்`,
  tail: { exact: '', about: 'சுமாராக', least: 'அல்லது அதற்கு மேல்' },
  beside: { exact: 'செலவாகவில்லை', about: 'சுமாராக, செலவாகவில்லை', least: 'அல்லது மேல், செலவாகவில்லை' },
  inMonth: (n, month) => `${month} மாதம் ${n} முறை தவிர்த்தது`,
  first: (month) => `${month} மாதம் முதல் முறை தவிர்த்தது`,
  together: (n) => `மொத்தம் ${n}`,
  leave: (shop) => `${shop} ஆப்பிலிருந்து வெளியேற`,
  title: 'தவிர்த்தவை',
  notSpent: (month) => `${month} மாதம் செலவாகாதது`,
  none: (month) => `${month} மாதம் எதையும் தவிர்க்கவில்லை`,
  noneNote: 'ஒரு ஷாப்பிங் ஆப்பில் “வேண்டாம்” என்று தட்டி வெளியேறினால், அது இங்கே தெரியும்.',
  nudges: (n, of) => `${of} அலர்ட்டில் ${n} முறை தவிர்த்தது`,
  skipped: (n) => `${n} தவிர்த்தது`, ordered: (n) => `${n} ஆர்டர்`, neither: (n) => `${n} பேமெண்ட் இல்லை`,
  noAmount: 'தொகை இல்லை', remove: 'இதை நீக்க',
  removed: 'நீக்கப்பட்டது', changed: (name, n) => `${name}, ${n}`,
};
