import { rupees } from '../../core/format.ts';
import type { aloudCopy as Aloud, lookCopy as Copy } from '../screen.ts';
import { everyDay, listed, pays, te } from './ends.ts';

type Look = (typeof Copy)['en-IN'];

export const aloudCopy: (typeof Aloud)['en-IN'] = { about: (n) => `సుమారు ${n}`, rupees: 'రూపాయలు', percent: 'శాతం' };

const before = (than: string) => `${than} దాకా అయినదాని కంటే`;
const often: Look['often'] = ({ more, count, before: was }, say = String) => {
  const t = (n: number) => (n === 1 ? 'ఒకసారి' : `${say(n)} సార్లు`);
  if (!was) return `${t(count)}, ముందు ఒక్కసారి కూడా లేదు`;
  if (!count) return `ఈసారి ఒక్కసారి కూడా లేదు, ముందు ${t(was)}`;
  return count === was ? `రెండు నెలల్లోనూ ${t(count)}, కానీ ప్రతిసారీ ${more ? 'ఎక్కువ' : 'తక్కువ'}` : `${t(count)}, ముందు ${t(was)}`;
};

export const lookCopy: Look = {
  to: (name, on) => on ?? `${name} మీద`,
  rest: 'మిగతావన్నీ',
  unsorted: ['దేనివో తెలియని పేమెంట్లు', 'దేనివో తెలియని పేమెంట్లకి'],
  kinds: {
    food_app: ['డెలివరీ యాప్‌లు', 'డెలివరీ యాప్‌ల మీద'], eating_out: ['బయట తినడం', 'బయట తినడం మీద'], quick: ['క్విక్ డెలివరీ', 'క్విక్ డెలివరీ మీద'], grocery: ['కిరాణా షాపులు', 'కిరాణా షాపుల్లో'], online: ['ఆన్‌లైన్ షాపింగ్', 'ఆన్‌లైన్ షాపింగ్ మీద'], store: ['షాపులు', 'షాపుల్లో'],
    cab: ['క్యాబ్‌లు, ఆటోలు', 'క్యాబ్‌లు, ఆటోల మీద'], travel: ['ట్రావెల్', 'ట్రావెల్ మీద'], fuel: ['పెట్రోల్', 'పెట్రోల్ మీద'], health: ['హెల్త్', 'హెల్త్ మీద'], fun: ['సినిమాలు, సరదాలు', 'సినిమాలు, సరదాల మీద'], subscription: ['సబ్‌స్క్రిప్షన్లు', 'సబ్‌స్క్రిప్షన్ల మీద'], bills: ['బిల్లులు', 'బిల్లుల మీద'],
    invest: ['ఇన్వెస్ట్‌మెంట్లు', 'ఇన్వెస్ట్‌మెంట్లకి'], loan: ['లోన్ వాయిదాలు', 'లోన్ వాయిదాలకి'], insurance: ['ఇన్సూరెన్స్', 'ఇన్సూరెన్స్‌కి'], person: ['మనుషులకి పంపింది', 'మనుషులకి'], cash: ['క్యాష్', 'క్యాష్‌గా'], local: ['మిగతా చోట్లు', 'మిగతా చోట్ల'],
  },
  hours: { morning: 'ఉదయం', afternoon: 'మధ్యాహ్నం', evening: 'సాయంత్రం', night: 'రాత్రి', no_time: 'టైమ్ తెలియదు' },
  atHours: { morning: 'ఉదయం', afternoon: 'మధ్యాహ్నం', evening: 'సాయంత్రం', night: 'రాత్రి', no_time: 'తెలియని టైమ్‌లో' },
  onDate: (date) => te(date, 'న'),
  onWeekday: (day) => everyDay(day, 'ల్లో'),
  inMonth: (month) => te(month, 'లో'),
  names: (all) => `${listed(all)} మీద`,
  inDays: (n) => (n === 1 ? '1 రోజులో' : `${n} రోజుల్లో`),
  onDays: { weekdays: 'సోమ-శుక్రవారాల్లో', weekends: 'వీకెండ్స్‌లో' },
  onlyAt: (when) => `${when} మాత్రమే`,
  untimed: (n) => (n === 1 ? 'ఒక పేమెంట్‌కి టైమ్ తెలియదు, కాబట్టి అది ఇందులో లేదు.' : `${n} పేమెంట్లకి టైమ్ తెలియదు, కాబట్టి అవి ఇందులో లేవు.`),
  without: (what) => `${what} కాకుండా`,
  above: (n) => `${rupees(n)} కంటే ఎక్కువ పేమెంట్లు మాత్రమే`,
  spent: (on, when) => `${when} ${on ? `${on} ` : ''}ఖర్చు`,
  payments: (n, on, when, above) => `${when} ${on ? `${on} ` : ''}${above ? `${rupees(above)} పైన ` : ''}${n === 1 ? 'ఒక పేమెంట్‌లో' : `${n} పేమెంట్లలో`}`,
  made: (on, when) => `${when} ${on ?? 'చేసినవి'}`,
  cameTo: (n) => `మొత్తం ${rupees(n)}.`,
  moreTimes: (n, more, than) => `${before(than)} ${n} ${more ? 'ఎక్కువ' : 'తక్కువ'}.`,
  mostTimes: (on, count) => `ఎక్కువగా ${on}: ${count}.`,
  end: '.',
  everything: 'అన్నిటి మీద',
  apart: (a, b, more) => `${b} కంటే ${a} ${more ? 'ఎక్కువ' : 'తక్కువ'}`,
  alike: (a, b) => `${a}, ${b} సమానం`,
  versus: (more, on, than, when) => [when ? `${than} కంటే` : before(than), when, on, more ? 'ఎక్కువ' : 'తక్కువ'].filter(Boolean).join(' '),
  same: (than, over) => (over ? `${te(than, 'లో')} లాగే` : `${than} దాకా అయినంతే`),
  aboutSame: 'దాదాపు అంతే ఉంది.',
  more: (n, more, than) => `${before(than)} ${rupees(n)} ${more ? 'ఎక్కువ' : 'తక్కువ'}.`,
  moved: (name, form, n, r) => `${form ?? `${name} మీద`} ${rupees(n)} ${r.more ? 'ఎక్కువ' : 'తక్కువ'}: ${often(r)}.`,
  alsoMoved: (name, form, n, more) => `${form ?? `${name} మీద`} ${rupees(n)} ${more ? 'ఎక్కువ' : 'తక్కువ'}.`,
  often,
  spread: 'దీనికి ఒకే కారణం లేదు, చాలా చిన్న చిన్న మార్పులు ఉన్నాయి.',
  notSeen: (month) => `${te(month, 'లో')} ఏమీ చూడలేదు, కాబట్టి రెండిటినీ పోల్చలేను.`,
  partSeen: (month, from) => (from ? `${te(month, 'లో')} ${from} నుంచే చూశాను, కాబట్టి రెండిటినీ పోల్చలేను.` : `${month} మొత్తం చూడలేదు, కాబట్టి రెండిటినీ పోల్చలేను.`),
  noTime: 'కొన్ని పేమెంట్లకి టైమ్ తెలియదు, కాబట్టి రెండిటినీ సరిగ్గా పోల్చలేను.',
  abroad: 'కొన్ని కార్డ్ పేమెంట్లు వేరే కరెన్సీలో ఉన్నాయి, కాబట్టి రెండిటినీ సరిగ్గా పోల్చలేను.',
  most: (to, percent) => `ఎక్కువ ఖర్చు ${to}, మొత్తంలో ${percent}%.`,
  mostAt: (when, percent) => `చాలావరకు ${when} ఖర్చయింది, మొత్తంలో ${percent}%.`,
  biggestAt: (when, percent) => `ఎక్కువగా ${when} ఖర్చయింది, మొత్తంలో ${percent}%.`,
  overHalf: (to, n, count) => `సగానికి పైగా ${to}: ${count}, ${rupees(n)}.`,
  allOf: (name, count) => `మొత్తం ${name} మీదే, ${count}.`,
  knownFrom: (date) => `నాకు తెలిసిన మొదటి పేమెంట్ ${date} నాటిది.`,
  largest: (name, n, date) => `పెద్దది ${name}, ${rupees(n)}, ${date}.`,
  latest: (name, n, date) => `చివరిది ${name}, ${rupees(n)}, ${date}.`,
  shares: ['దాదాపు మొత్తం', 'సగానికి పైగా', 'దాదాపు సగం', 'దాదాపు మూడో వంతు', 'దాదాపు పావు వంతు'],
  each: (on, when) => `${when} ${on ? `${on} ` : ''}ఒక్కో పేమెంట్ సగటు`,
  eachNote: (n, all) => `${pays(n)}, మొత్తం ${rupees(all)}.`,
  topOf: (n, latest, on, when) => `${when} ${on ? `${on} ` : ''}${n === 1 ? '' : `${n} `}${latest ? 'చివరి' : 'పెద్ద'} ${n === 1 ? 'పేమెంట్‌లో' : 'పేమెంట్లలో'}`,
  usualMonth: (on) => `మామూలు నెలలో ${on ? `${on} ` : ''}ఖర్చు`,
  monthNote: (month, n, now, so) => `ఎక్కువ ${te(month, 'లో')}, ${rupees(n)}. ${te(now, 'లో')} ఇప్పటిదాకా ${rupees(so)}.`,
  heading: (on, till) => `${till} నాటికి ${on ? `${on} ` : ''}అయ్యే ఖర్చు అంచనా`,
  range: (low, high, months) => (low === high ? `${months === 1 ? 'గత నెల' : `గత ${months} నెలల్లో`} ఇవే రోజుల్ని బట్టి.` : `${rupees(low)} నుంచి ${rupees(high)} మధ్య, గత ${months} నెలల్లో ఇవే రోజుల్ని బట్టి.`),
  stillDue: (n) => `రెగ్యులర్ పేమెంట్లకి ఇంకా ${rupees(n)} కట్ అవుతుంది. అది ఇందులో లేదు.`,
  early: 'ఒక పూర్తి నెల గడిస్తే, ఈ నెల ఎంతకి ముగుస్తుందో చెప్పగలను.',
  regular: 'మామూలు నెలలో రెగ్యులర్ పేమెంట్లు', plans: 'మామూలు నెలలో సబ్‌స్క్రిప్షన్లు', nonePlans: 'సబ్‌స్క్రిప్షన్లు ఏవీ కనిపించలేదు.',
  nextCharge: (n, name, amount, date) => `${pays(n)}. తర్వాతిది ${name}, ${rupees(amount)}, ${date}.`,
  noneRegular: 'ప్రతి నెల వచ్చేది ఏదీ కనిపించలేదు.',
  odd: (n) => (n ? `${n === 1 ? 'పేమెంట్' : 'పేమెంట్లు'}, ఒకసారి చూడండి` : 'తేడాగా ఉన్న పేమెంట్లు'),
  noOdd: 'రెండుసార్లు పోయినవి, ధర పెరిగినవి, ఛార్జీలు, మామూలు కంటే పెద్ద మొత్తాలు ఏవీ కనిపించలేదు.',
  odds: {
    double: (name, n, date) => `${te(name, 'కి')} ${rupees(n)} రెండుసార్లు వెళ్లి ఉండొచ్చు, ${date}.`,
    price_up: (name, n, _, was) => `${name} ${rupees(was)} నుంచి ${te(rupees(n), 'కి')} పెరిగింది.`,
    fees: (name, n, date) => `${name}: ${rupees(n)} ఛార్జీ, ${date}.`,
    unusual: (name, n, date, was) => `${name}: ${te(date, 'న')} ${rupees(n)}, మామూలుగా సుమారు ${rupees(was)}.`,
    first_large: (name, n, date) => `${name} కొత్తది, ${rupees(n)}, ${date}.`,
  },
  say: {
    total: (n, count, one) => `${n}, ${count} ${one ? 'పేమెంట్‌లో' : 'పేమెంట్లలో'}.`,
    than: (n, more) => `గత నెల ఇదే రోజుకి అయినదాని కంటే ${n} ${more ? 'ఎక్కువ' : 'తక్కువ'}.`,
    aboutSame: 'గత నెల ఇదే రోజుకి కూడా దాదాపు ఇంతే.',
    inAll: (n) => `మొత్తం ${n}.`,
    because: (more, kind, how) => `${more ? 'పెరిగింది' : 'తగ్గింది'}. ముఖ్య కారణం ${kind}: ${how}.`,
    spread: (more) => `${more ? 'పెరిగింది' : 'తగ్గింది'}, కానీ ఒకే కారణం లేదు, చాలా చిన్న మార్పులు.`,
    difference: (n, more) => `మొత్తం మీద ${n} ${more ? 'ఎక్కువ' : 'తక్కువ'}.`,
    first: (n, more) => `మొదటిది ${n} ${more ? 'ఎక్కువ' : 'తక్కువ'}.`,
    by: (n) => `తేడా ${n}.`,
    alike: 'రెండూ దాదాపు సమానం.',
    count: (n, one) => `${n} ${one ? 'పేమెంట్' : 'పేమెంట్లు'}`,
    most: (to, share) => `ఎక్కువ ఖర్చు ${to}${share ? `, ${share}` : ''}.`,
    onePlace: (share) => (share ? `ఎక్కువగా ఒకే చోటికి వెళ్లింది, ${share}.` : 'చాలా చోట్లకి కొంచెం కొంచెంగా వెళ్లింది.'),
    overHalf: (to) => `సగానికి పైగా ${to}.`,
    at: (when, share) => `ఎక్కువగా ${when} ఖర్చయింది${share ? `, ${share}` : ''}.`,
    largest: (n) => `పెద్దది ${n}.`,
  },
};
