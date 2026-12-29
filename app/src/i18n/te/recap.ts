import type { recapCopy as Copy } from '../recap.ts';

export const recapCopy: (typeof Copy)['en-IN'] = {
  of: (n, all) => `${all}లో ${n}`,
  paused: 'ఆగింది',
  pause: 'కాసేపు ఆపండి',
  play: 'ప్లే',
  listen: 'వినండి',
  stop: 'ఆపండి',
  next: 'తర్వాత',
  back: 'ముందు పేజీ',
  close: 'మూసేయండి',
  ways: 'ఆదా చేసే మార్గాలు చూడండి',
  row: (month, soFar) => (soFar ? `మీ ${month}, ఇప్పటిదాకా` : `మీ ${month}`),
  rowNote: 'ముఖ్యమైనవి, ఒక్కో పేజీలో ఒకటి',
  nudge: (month) => ({ title: `మీ ${month}`, body: 'మీ పేమెంట్లలో ముఖ్యమైనవి, ఒక్కో పేజీలో ఒకటి.' }),
};
