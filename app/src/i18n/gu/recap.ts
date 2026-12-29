import type { recapCopy as Copy } from '../recap.ts';

export const recapCopy: (typeof Copy)['en-IN'] = {
  of: (n, all) => `${all} માંથી ${n}`,
  paused: 'રોકાયેલું છે',
  pause: 'રોકો',
  play: 'ચલાવો',
  listen: 'સાંભળો',
  stop: 'બંધ કરો',
  next: 'આગળ',
  back: 'પાછલું પેજ',
  close: 'બંધ કરો',
  ways: 'બચતના રસ્તા જુઓ',
  row: (month, soFar) => (soFar ? `તમારો ${month}, અત્યાર સુધી` : `તમારો ${month}`),
  rowNote: 'જે ખાસ રહ્યું, એક-એક પેજ પર',
  nudge: (month) => ({ title: `તમારો ${month}`, body: 'તમારા પોતાના પેમેન્ટમાં જે ખાસ રહ્યું, એક-એક પેજ પર.' }),
};
