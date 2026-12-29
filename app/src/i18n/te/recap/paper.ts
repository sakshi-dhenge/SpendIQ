import { dayName, longDate, rupees, weekdayName } from '../../../core/format.ts';
import type { paperCopy as Copy } from '../../recap/paper.ts';
import { everyDay, pays, span, te } from '../ends.ts';

const T = 'te-IN';
const COUNTS = ['సున్నా', 'ఒక', 'రెండు', 'మూడు', 'నాలుగు', 'ఐదు', 'ఆరు', 'ఏడు', 'ఎనిమిది', 'తొమ్మిది', 'పది', 'పదకొండు', 'పన్నెండు'];
const word = (n: number) => COUNTS[n] ?? String(n);
const times = (n: number) => (n === 1 ? 'ఒకసారి' : `${word(n)} సార్లు`);
/** Short words that stay on one line. */
const whole = (words: string) => (words.length < 24 ? words.replaceAll(' ', '\u00a0') : words);

export const paperCopy: (typeof Copy)['en-IN'] = {
  paper: (month) => month,
  sections: { danger: 'ఎక్కువ ఖర్చు అయిన సమయం', loyal: 'మళ్లీ మళ్లీ వెళ్లిన చోటు', leak: 'చిన్న పేమెంట్లు, అన్నీ కలిపి', veto: 'మీరు స్కిప్ చేసినవి', goal: 'మీ గోల్', badge: 'నెల బ్యాడ్జ్' },
  edition: (soFar) => (soFar ? 'ఇప్పటిదాకా' : 'నెల మొత్తం'),
  from: (d) => `1 నుంచి ${longDate(d, T)} ${d.getFullYear()}`,
  on: (d) => `${dayName(d, T)}, ${longDate(d, T)} ${d.getFullYear()}`,

  less: (percent, x) => `${te(x.month, 'లో')} ${percent}% తక్కువ ఖర్చు`,
  more: (percent, x) => `${te(x.month, 'లో')} ${percent}% ఎక్కువ ఖర్చు`,
  same: (x) => `${x.month}, ${x.before} దాదాపు సమానం`,
  alone: (x) => `${x.month} మొత్తం ఖర్చు`,
  payments: (p, x) => `${x.soFar ? 'ఇప్పటిదాకా ఖర్చు' : 'నెల ఖర్చు'}, ${p.count === 1 ? 'ఒక పేమెంట్‌లో' : `${p.count} పేమెంట్లలో`}.`,
  then: (n, x) => `${te(x.before, 'లో')} ${x.soFar ? 'ఇదే రోజుకి ' : ''}${rupees(n)}.`,
  regular: 'రెగ్యులర్ పేమెంట్లు ఇందులో లేవు.',

  warning: 'వాతావరణ హెచ్చరిక',
  hours: (p) => `${everyDay(weekdayName(p.weekday, T), 'లు')}, ${span(p.from, p.to)}`,
  share: (p) => `ఫుడ్, షాపింగ్ డబ్బులో: ${rupees(p.of)}లో ${rupees(p.spent)}.`,

  regularAt: (shop) => `${shop} రెగ్యులర్ కస్టమర్`,
  visits: (p) => (p.food ? `${word(p.visits)} ${p.visits === 1 ? 'ఆర్డర్' : 'ఆర్డర్లు'}` : times(p.visits)),
  each: (n) => `ప్రతిసారీ సుమారు ${rupees(n)}`,

  drops: (n) => `చుక్క చుక్కగా ${rupees(n)}`,
  small: (p) => `${word(p.count)} ${p.count === 1 ? 'పేమెంట్' : 'పేమెంట్లు'}, ఒక్కోటి ${rupees(p.under)} లోపు. ట్రావెల్ ఇందులో లేదు.`,
  often: (names) => `ఎక్కువసార్లు: ${names.map(whole).join(', ')}.`,

  noes: (n) => `${times(n)} వద్దన్నందుకు ఖర్చు కాలేదు`,
  largest: (item, n) => `పెద్ద “వద్దు”: ${item}, ${n}.`,
  stopped: (name, n) => `${name} ఆపేశారని చెప్పారు, ${rupees(n)}.`,

  packed: (goal, percent, isTrip) => `${goal}, ${percent}% ${isTrip ? 'రెడీ' : 'పూర్తి'}`,
  of: (p) => `${rupees(p.target)}లో ${rupees(p.saved)}`,
  sources: (p) => (p.added && p.fromSkips ? `మీరు వేసింది ${rupees(p.added)}, ${whole(`వద్దన్నందుకు ${rupees(p.fromSkips)}.`)}` : p.fromSkips ? 'మొత్తం వద్దన్నందుకే.' : 'మొత్తం మీరు వేసిందే.'),
  began: (percent, x) => `${x.month} మొదట్లో ${percent}%`,

  winner: (x) => `${x.month} బహుమతి`,
  who: { slayer: 'సబ్‌స్క్రిప్షన్ ఫినిషర్', midnight: 'మిడ్‌నైట్ ఫుడీ', after8: '8 తర్వాత ఫుడీ', minimalist: 'కొద్దితోనే తృప్తి', sayer: 'వద్దనడంలో దిట్ట', tracker: 'పక్కా లెక్క' },
  why: {
    slayer: ({ count }) => `${word(count)} ${count === 1 ? 'ప్లాన్' : 'ప్లాన్లు'} ఆపేశారని చెప్పారు.`,
    midnight: ({ count, of }) => `${word(of!)} ఫుడ్ ఆర్డర్లలో ${count === 1 ? 'ఒకటి' : word(count)} ${whole('రాత్రి 11 తర్వాతే.')}`,
    after8: ({ count, of }) => `${word(of!)} ఫుడ్ ఆర్డర్లలో ${count === 1 ? 'ఒకటి' : word(count)} ${whole('రాత్రి 8 తర్వాతే.')}`,
    minimalist: ({ count }, x) => `${count === 1 ? 'బడ్జెట్ లిమిట్‌లోనే' : `${word(count)} బడ్జెట్లూ లిమిట్‌లోనే`}, ${x.before} కంటే తక్కువ ఖర్చు.`,
    sayer: ({ count }) => `${times(count)} వద్దన్నారు.`,
    tracker: ({ count }) => `${pays(count)}, అన్నీ ఒకేచోట.`,
  },
  outOf: (n) => `${n}లో`,
  end: '.',
};
