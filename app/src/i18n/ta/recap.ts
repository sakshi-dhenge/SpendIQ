import type { recapCopy as Copy } from '../recap.ts';

export const recapCopy: (typeof Copy)['en-IN'] = {
  of: (n, all) => `${n} / ${all}`,
  paused: 'நிறுத்தியுள்ளது',
  pause: 'நிறுத்த',
  play: 'தொடர',
  listen: 'கேட்க',
  stop: 'நிறுத்த',
  next: 'அடுத்து',
  back: 'முந்தைய பக்கம்',
  close: 'மூட',
  ways: 'சேமிக்க வழிகள் பார்க்க',
  row: (month, soFar) => (soFar ? `உங்கள் ${month}, இதுவரை` : `உங்கள் ${month}`),
  rowNote: 'தனித்துத் தெரிந்தவை, ஒவ்வொரு பக்கமாக',
  nudge: (month) => ({ title: `உங்கள் ${month}`, body: 'உங்கள் பேமெண்ட்களில் தனித்துத் தெரிந்தவை, ஒவ்வொரு பக்கமாக.' }),
};
