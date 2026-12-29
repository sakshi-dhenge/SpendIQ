import { dayName, longDate, rupees, weekdayName } from '../../../core/format.ts';
import type { paperCopy as Copy } from '../../recap/paper.ts';

const OD = 'od-IN';
const NOON = 12;
const whole = (words: string) => (words.length < 24 ? words.replaceAll(' ', '\u00a0') : words);
const OD_COUNTS = ['ଶୂନ', 'ଏକ', 'ଦୁଇ', 'ତିନି', 'ଚାରି', 'ପାଞ୍ଚ', 'ଛଅ', 'ସାତ', 'ଆଠ', 'ନଅ', 'ଦଶ', 'ଏଗାର', 'ବାର'];
const odN = (n: number) => OD_COUNTS[n] ?? String(n);
const odHour = (h: number) => (h < NOON ? `ସକାଳ ${h}` : h < 16 ? `ଦ୍ୱିପହର ${h === NOON ? h : h - NOON}` : h < 20 ? `ସନ୍ଧ୍ୟା ${h - NOON}` : `ରାତି ${h - NOON}`);
const odSpan = (from: number, to: number) => (from <= 0 ? (to >= 24 ? 'ସାରା ଦିନ' : `${odHour(to)} ଆଗରୁ`) : to >= 24 ? `${odHour(from)} ପରେ` : `${odHour(from)}-ରୁ ${odHour(to)}`);

export const paperCopy: (typeof Copy)['en-IN'] = {
  paper: (m) => m,
  sections: { danger: 'ସବୁଠୁ ଅଧିକ ଖର୍ଚ୍ଚ କେବେ ହେଲା', loyal: 'ବାରମ୍ବାର ଯେଉଁଠି', leak: 'ଛୋଟ ପେମେଣ୍ଟ୍, ସବୁ ମିଶାଇ', veto: 'ଯାହା ବାଦ୍ ଦେଲେ', goal: 'ଆପଣଙ୍କ ଲକ୍ଷ୍ୟ', badge: 'ମାସର ବ୍ୟାଜ୍' },
  edition: (soFar) => (soFar ? 'ଏଯାଏଁ' : 'ପୂରା ମାସ'),
  from: (d) => `1-ରୁ ${longDate(d, OD)} ${d.getFullYear()}`,
  on: (d) => `${dayName(d, OD)}, ${longDate(d, OD)} ${d.getFullYear()}`,

  less: (n, x) => `${x.month} ମାସରେ ${n}% କମ୍ ଖର୍ଚ୍ଚ`,
  more: (n, x) => `${x.month} ମାସରେ ${n}% ଅଧିକ ଖର୍ଚ୍ଚ`,
  same: (x) => `${x.month} ଓ ${x.before} ପ୍ରାୟ ସମାନ`,
  alone: (x) => `${x.month} ମାସର ମୋଟ ଖର୍ଚ୍ଚ`,
  payments: (p, x) => `${x.soFar ? 'ଏଯାଏଁ ଖର୍ଚ୍ଚ' : 'ପୂରା ମାସର ଖର୍ଚ୍ଚ'}, ${p.count}ଟି ପେମେଣ୍ଟରେ।`,
  then: (n, x) => `${x.before} ମାସରେ ${x.soFar ? 'ଏହି ଦିନ ଯାଏଁ ' : ''}${rupees(n)} ଥିଲା।`,
  regular: 'ନିୟମିତ ପେମେଣ୍ଟ୍ ଏଥିରେ ନାହିଁ।',

  warning: 'ପାଣିପାଗ ସତର୍କତା',
  hours: (p) => `${weekdayName(p.weekday, OD)}, ${odSpan(p.from, p.to)}`,
  share: (p) => `ଖାଇବା ଓ ସପିଂ ଅଂଶ: ${rupees(p.of)}-ରୁ ${rupees(p.spent)}।`,

  regularAt: (shop) => `${shop}-ର ନିୟମିତ ଗ୍ରାହକ`,
  visits: (p) => `${odN(p.visits)} ${p.food ? 'ଅର୍ଡର୍' : 'ଥର'}`,
  each: (n) => `ପ୍ରତିଥର ପ୍ରାୟ ${rupees(n)}`,

  drops: (n) => `ଟୋପା ଟୋପା ହୋଇ ${rupees(n)}`,
  small: (p) => `${odN(p.count)}ଟି ପେମେଣ୍ଟ୍, ପ୍ରତିଟି ${rupees(p.under)}-ରୁ କମ୍। ଯାତାୟାତ ଏଥିରେ ନାହିଁ।`,
  often: (names) => `ସବୁଠୁ ଅଧିକ ଥର: ${names.map(whole).join(', ')}।`,

  noes: (n) => `${odN(n)} ଥର ନା କହି ଖର୍ଚ୍ଚ କଲେ ନାହିଁ`,
  largest: (item, n) => `ସବୁଠୁ ବଡ଼ଟି: ${item}, ${n}।`,
  stopped: (name, n) => `ଆପଣ ଜଣାଇଲେ ${name} ବନ୍ଦ କଲେ, ${rupees(n)}।`,

  packed: (goal, n, _isTrip) => `${goal}, ${n}% ପୂରଣ`,
  of: (p) => `${rupees(p.target)}-ରୁ ${rupees(p.saved)}`,
  sources: (p) => (p.added && p.fromSkips ? `${rupees(p.added)} ଆପଣ ଯୋଡ଼ିଛନ୍ତି, ${whole(`${rupees(p.fromSkips)} ନା କହିବାରୁ।`)}` : p.fromSkips ? 'ସବୁ ଟଙ୍କା ନା କହିବାରୁ।' : 'ସବୁ ଟଙ୍କା ଆପଣ ଯୋଡ଼ିଛନ୍ତି।'),
  began: (n, x) => `${x.month} ଆରମ୍ଭରେ ${n}%`,

  winner: (x) => `${x.month} ମାସର ପୁରସ୍କାର`,
  who: { slayer: 'ସବସ୍କ୍ରିପସନ୍ ବିଜୟୀ', midnight: 'ମିଡନାଇଟ୍ ଫୁଡି', after8: 'ଆଫ୍ଟର୍-8 ଫୁଡି', minimalist: 'ହିସାବୀ ମନ', sayer: 'ନା କହିବାରେ ପକ୍କା', tracker: 'ସଠିକ୍ ହିସାବ' },
  why: {
    slayer: ({ count }) => `ଆପଣ ଜଣାଇଲେ ${odN(count)}ଟି ପ୍ଲାନ୍ ବନ୍ଦ କଲେ।`,
    midnight: ({ count, of }) => `${odN(of!)}ଟି ଖାଇବା ଅର୍ଡରରୁ ${odN(count)}ଟି ରାତି 11 ଟା ପରେ ଆସିଲା।`,
    after8: ({ count, of }) => `${odN(of!)}ଟି ଖାଇବା ଅର୍ଡରରୁ ${odN(count)}ଟି ରାତି 8 ଟା ପରେ ଆସିଲା।`,
    minimalist: ({ count }, x) => `${count === 1 ? 'ବଜେଟ୍ ଭିତରେ' : `ସବୁ ${odN(count)}ଟି ବଜେଟ୍ ଲିମିଟ୍ ଭିତରେ`}, ଆଉ ${x.before}-ଠାରୁ କମ୍ ଖର୍ଚ୍ଚ।`,
    sayer: ({ count }) => `ଆପଣ ${odN(count)} ଥର ନା କହିଲେ।`,
    tracker: ({ count }) => `${count}ଟି ପେମେଣ୍ଟ୍, ସବୁ ଗୋଟିଏ ଜାଗାରେ।`,
  },
  outOf: (n) => `${n}-ରୁ`,
  end: '।',
};
