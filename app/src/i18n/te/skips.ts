import { rupees } from '../../core/format.ts';
import type { skipsCopy as Copy } from '../skips.ts';
import { te } from './ends.ts';

export const skipsCopy: (typeof Copy)['en-IN'] = {
  on: (shop) => (shop ? `${te(shop, 'లో')} స్కిప్ చేశారు` : 'స్కిప్ చేశారు'),
  ask: 'అది సుమారు ఎంత?', leaveOut: 'మొత్తం వద్దు', typeIt: 'టైప్ చేస్తాను', back: 'వెనక్కి', save: 'అయింది',
  range: ({ from, to }) => (to === undefined ? `${rupees(from)} కంటే ఎక్కువ` : `${rupees(from)} నుంచి ${rupees(to)}`),
  about: (n) => `సుమారు ${n}`, least: (n) => `కనీసం ${n}`,
  tail: { exact: '', about: 'అటూఇటుగా', least: 'లేదా ఎక్కువ' },
  beside: { exact: 'ఖర్చు కాలేదు', about: 'అటూఇటుగా ఖర్చు కాలేదు', least: 'లేదా ఎక్కువ, ఖర్చు కాలేదు' },
  inMonth: (n, month) => `${te(month, 'లో')} ${n} ${n === 1 ? 'స్కిప్' : 'స్కిప్‌లు'}`,
  first: (month) => `${te(month, 'లో')} మీ మొదటి స్కిప్`,
  together: (n) => `మొత్తం ${n}`,
  leave: (shop) => `${shop} నుంచి బయటికి`,
  title: 'స్కిప్‌లు',
  notSpent: (month) => `${te(month, 'లో')} ఖర్చు కాలేదు`,
  none: (month) => `${te(month, 'లో')} స్కిప్‌లు లేవు`,
  noneNote: 'షాపింగ్ యాప్‌లో “స్కిప్” ఎంచుకుంటే అది ఇక్కడ కనిపిస్తుంది.',
  nudges: (n, of) => `${of} అలర్ట్‌లలో ${n} స్కిప్‌తో ముగిశాయి`,
  skipped: (n) => `${n} స్కిప్`, ordered: (n) => `${n} ఆర్డర్`, neither: (n) => `${n} పేమెంట్ లేదు`,
  noAmount: 'ఎంతో చెప్పలేదు', remove: 'ఈ స్కిప్ తీసేయండి',
  removed: 'స్కిప్ తీసేశాను', changed: (name, n) => `${name}, ${n}`,
};
