import type { recapCopy as Copy } from '../recap.ts';

export const recapCopy: (typeof Copy)['en-IN'] = {
  of: (n, all) => `${all}-ରୁ ${n}`,
  paused: 'ଅଟକିଛି',
  pause: 'ଅଟକାନ୍ତୁ',
  play: 'ଚଲାନ୍ତୁ',
  listen: 'ଶୁଣନ୍ତୁ',
  stop: 'ରୋକନ୍ତୁ',
  next: 'ଆଗକୁ',
  back: 'ପୂର୍ବ ପୃଷ୍ଠା',
  close: 'ବନ୍ଦ କରନ୍ତୁ',
  ways: 'ଜମାଇବା ଉପାୟ ଦେଖନ୍ତୁ',
  row: (month, soFar) => (soFar ? `ଆପଣଙ୍କ ${month}, ଏଯାଏଁ` : `ଆପଣଙ୍କ ${month}`),
  rowNote: 'ଯାହା ଖାସ୍ ଥିଲା, ଗୋଟିଏ ପୃଷ୍ଠା ପରେ ଗୋଟିଏ',
  nudge: (month) => ({ title: `ଆପଣଙ୍କ ${month}`, body: 'ଆପଣଙ୍କ ନିଜ ପେମେଣ୍ଟରେ ଯାହା ଖାସ୍ ଥିଲା, ଗୋଟିଏ ପୃଷ୍ଠା ପରେ ଗୋଟିଏ।' }),
};
