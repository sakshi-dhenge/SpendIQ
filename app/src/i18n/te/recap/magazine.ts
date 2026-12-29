import { rupees } from '../../../core/format.ts';
import type { magazineCopy as Copy } from '../../recap/magazine.ts';
import { everyDay, many, pays, listed, span } from '../ends.ts';

const of = (n: number, all: number) => `${all} ఫుడ్ ఆర్డర్లలో ${n}`;

export const magazineCopy: (typeof Copy)['en-IN'] = {
  credit: 'ప్రతీకాత్మక చిత్రం',
  payments: (n) => pays(n),
  versus: (b, m) => {
    const than = m.till ? `${m.till} ${m.before} నాటికి చేసిన ఖర్చు` : m.before;
    const said = !b ? undefined : b.way === 'same' ? `దాదాపు ${than} లాగే` : `${than} కంటే ${b.percent}% ${b.way === 'less' ? 'తక్కువ' : 'ఎక్కువ'}`;
    if (m.till) return said ? `ఇప్పటిదాకా, ${said}.` : `ఇప్పటిదాకా, ${m.till} ${m.now} వరకు.`;
    return said ? `${said}.` : 'ఇది నెల మొత్తం ఖర్చు.';
  },
  danger: 'ఎక్కువ ఖర్చు అయిన సమయం',
  weekday: (day) => everyDay(day, 'లు'),
  hours: (from, to) => span(from, to),
  part: (percent) => `ఫుడ్, షాపింగ్ డబ్బులో ${percent}% ఇక్కడే.`,
  partOf: (spent, all) => `${rupees(all)}లో ${rupees(spent)}.`,
  loyal: 'మళ్లీ మళ్లీ వెళ్లిన చోటు',
  visits: (n, food) => (food ? many(n, 'ఆర్డర్', 'ఆర్డర్లు') : many(n, 'సారి', 'సార్లు')),
  each: (spent, each) => `మొత్తం ${rupees(spent)}, ప్రతిసారీ సుమారు ${rupees(each)}.`,
  leak: 'చిన్న పేమెంట్లు, అన్నీ కలిపి',
  drip: 'చుక్క చుక్కగా',
  small: (n, under) => `${pays(n)}, ఒక్కోటి ${rupees(under)} లోపు.`,
  places: (names) => `ఎక్కువసార్లు ${listed(names)}. ట్రావెల్ ఇందులో లేదు.`,
  noTravel: 'ట్రావెల్ ఇందులో లేదు.',
  veto: 'మీరు స్కిప్ చేసినవి',
  unspent: 'ఖర్చు కాలేదు',
  saidNo: (n) => (n === 1 ? 'ఒకసారి వద్దన్నారు.' : `${n} సార్లు వద్దన్నారు.`),
  largest: (item, amount) => `పెద్దది ${item}, ${amount}.`,
  cancelled: (names) => `${listed(names)} క్యాన్సిల్ చేశారు.`,
  goal: 'మీ గోల్', goa: 'గోవా',
  there: (percent) => `${percent}% పూర్తి`,
  saved: (saved, target) => `${rupees(target)}లో ${rupees(saved)}.`,
  from: (added, skips) => `${[added ? `మీరు వేసింది ${rupees(added)}` : '', skips ? `వద్దన్నందుకు ${rupees(skips)}` : ''].filter(Boolean).join(', ')}.`,
  badge: (month) => `మీ ${month} బ్యాడ్జ్`,
  who: (who, n, all) => ({
    slayer: { name: ['సబ్‌స్క్రిప్షన్', 'ఫినిషర్'], mark: 'క్యాన్సిల్', why: `${many(n, 'ప్లాన్', 'ప్లాన్లు')} క్యాన్సిల్ చేశారు.` },
    midnight: { name: ['మిడ్‌నైట్', 'ఫుడీ'], mark: `/ ${all}`, why: `${of(n, all)} రాత్రి 11 తర్వాతే.` },
    after8: { name: ['8 తర్వాత', 'ఫుడీ'], mark: `/ ${all}`, why: `${of(n, all)} రాత్రి 8 తర్వాతే.` },
    minimalist: { name: ['కొద్దితోనే', 'తృప్తి'], mark: n === 1 ? 'బడ్జెట్' : 'బడ్జెట్లు', why: 'ప్రతి బడ్జెట్ లిమిట్‌లోనే, గత నెల కంటే తక్కువ ఖర్చు.' },
    sayer: { name: ['వద్దనడంలో', 'దిట్ట'], mark: n === 1 ? 'వద్దు' : 'సార్లు వద్దు', why: `${many(n, 'సారి', 'సార్లు')} వద్దన్నారు.` },
    tracker: { name: ['పక్కా', 'లెక్క'], mark: n === 1 ? 'పేమెంట్' : 'పేమెంట్లు', why: `${pays(n)}, అన్నీ ఒకేచోట.` },
  })[who],
};
