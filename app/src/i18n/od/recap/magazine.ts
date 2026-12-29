import { rupees } from '../../../core/format.ts';
import type { magazineCopy as Copy } from '../../recap/magazine.ts';

const list = (of: string[], and: string) => (of.length > 1 ? `${of.slice(0, -1).join(', ')} ${and} ${of.at(-1)}` : of.join(''));
const hourOd = (h: number) => `${h < 12 ? 'ସକାଳ' : h < 16 ? 'ଦ୍ୱିପହର' : h < 20 ? 'ସନ୍ଧ୍ୟା' : 'ରାତି'} ${h % 12 || 12}`;

export const magazineCopy: (typeof Copy)['en-IN'] = {
  credit: 'ନମୁନା ଚିତ୍ର',
  payments: (n) => `${n}ଟି ପେମେଣ୍ଟ୍`,
  versus: (b, m) => {
    const than = m.till ? `${m.till} ${m.before} ଯାଏଁ ଖର୍ଚ୍ଚ` : m.before;
    const said = !b ? undefined : b.way === 'same' ? `ପ୍ରାୟ ${than} ସହ ସମାନ` : `${than} ତୁଳନାରେ ${b.percent}% ${b.way === 'less' ? 'କମ୍' : 'ଅଧିକ'}`;
    if (m.till) return said ? `ଏଯାଏଁ, ${said}।` : `${m.till} ${m.now} ପର୍ଯ୍ୟନ୍ତ।`;
    return said ? `${said}।` : 'ଏହା ପୂରା ମାସର ହିସାବ।';
  },
  danger: 'ସବୁଠୁ ଅଧିକ ଖର୍ଚ୍ଚ କେବେ ହେଲା',
  weekday: (day) => day,
  hours: (from, to) => (to === 24 ? (from ? `${hourOd(from)} ପରେ` : 'ସାରା ଦିନ') : from ? `${hourOd(from)}-ରୁ ${hourOd(to)}` : `${hourOd(to)} ଆଗରୁ`),
  part: (percent) => `ଆପଣଙ୍କ ଖାଇବା ଓ ସପିଂ ଟଙ୍କାର ${percent}% ଏହି ସମୟରେ ଯାଇଛି।`,
  partOf: (spent, of) => `${rupees(of)}-ରୁ ${rupees(spent)}।`,
  loyal: 'ବାରମ୍ବାର ଯେଉଁଠି',
  visits: (n, food) => (food ? `${n}ଟି ଅର୍ଡର୍` : `${n} ଥର`),
  each: (spent, each) => `ମୋଟ ${rupees(spent)}, ପ୍ରତିଥର ପ୍ରାୟ ${rupees(each)}।`,
  leak: 'ଛୋଟ ପେମେଣ୍ଟ୍, ସବୁ ମିଶାଇ',
  drip: 'ଟପ୍, ଟପ୍',
  small: (n, under) => `${n}ଟି ପେମେଣ୍ଟ୍, ପ୍ରତିଟି ${rupees(under)}-ରୁ କମ୍।`,
  places: (names) => `ସବୁଠୁ ଅଧିକ ଥର ${list(names, 'ଓ')}। ଯାତାୟାତ ଏଥିରେ ନାହିଁ।`,
  noTravel: 'ଯାତାୟାତ ଏଥିରେ ନାହିଁ।',
  veto: 'ଯାହା ବାଦ୍ ଦେଲେ',
  unspent: 'ଖର୍ଚ୍ଚ ହେଲା ନାହିଁ',
  saidNo: (n) => `ଆପଣ ${n} ଥର ନା କହିଲେ।`,
  largest: (item, amount) => `ସବୁଠୁ ବଡ଼ ଥିଲା ${item}, ${amount}।`,
  cancelled: (names) => `ଆପଣ ${list(names, 'ଓ')} ବନ୍ଦ କଲେ।`,
  goal: 'ଆପଣଙ୍କ ଲକ୍ଷ୍ୟ',
  goa: 'ଗୋଆ',
  there: (percent) => `${percent}% ପୂରଣ`,
  saved: (saved, target) => `${rupees(target)}-ରୁ ${rupees(saved)}।`,
  from: (added, skips) => `${[added ? `${rupees(added)} ଆପଣ ଯୋଡ଼ିଛନ୍ତି` : '', skips ? `${rupees(skips)} ନା କହିବାରୁ` : ''].filter(Boolean).join(', ')}।`,
  badge: (month) => `${month} ମାସର ଆପଣଙ୍କ ବ୍ୟାଜ୍`,
  who: (who, n, of) => ({
    slayer: { name: ['ସବସ୍କ୍ରିପସନ୍', 'ବିଜୟୀ'], mark: 'ବନ୍ଦ', why: `ଆପଣ ${n}ଟି ପ୍ଲାନ୍ ବନ୍ଦ କଲେ।` },
    midnight: { name: ['ମିଡନାଇଟ୍', 'ଫୁଡି'], mark: `/ ${of}`, why: `${of}ଟି ଖାଇବା ଅର୍ଡରରୁ ${n}ଟି ରାତି 11 ଟା ପରେ ଆସିଲା।` },
    after8: { name: ['ଆଫ୍ଟର୍-8', 'ଫୁଡି'], mark: `/ ${of}`, why: `${of}ଟି ଖାଇବା ଅର୍ଡରରୁ ${n}ଟି ରାତି 8 ଟା ପରେ ଆସିଲା।` },
    minimalist: { name: ['ହିସାବୀ', 'ମନ'], mark: 'ବଜେଟ୍', why: 'ପ୍ରତି ବଜେଟ୍ ଲିମିଟ୍ ଭିତରେ, ଆଉ ଗତ ମାସଠାରୁ କମ୍ ଖର୍ଚ୍ଚ।' },
    sayer: { name: ['ନା କହିବାରେ', 'ପକ୍କା'], mark: 'ଥର ନା', why: `ଆପଣ ${n} ଥର ନା କହିଲେ।` },
    tracker: { name: ['ସଠିକ୍', 'ହିସାବ'], mark: 'ପେମେଣ୍ଟ୍', why: `${n}ଟି ପେମେଣ୍ଟ୍, ସବୁ ଗୋଟିଏ ଜାଗାରେ।` },
  })[who],
};
