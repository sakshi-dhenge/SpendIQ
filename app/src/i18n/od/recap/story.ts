import type { BadgePage, DangerPage } from '../../../brain/recap/index.ts';
import { rupees, weekdayName } from '../../../core/format.ts';
import { itemWords } from '../../items.ts';
import type { recapStoryCopy as Copy } from '../../recap/story.ts';
import { biggest } from '../../recap/biggest.ts';
import { skipAmount } from '../../skips.ts';

const OD = 'od-IN';
const SHORT = 16;
const FITS = 18;
const isShort = (x: string) => x.length <= SHORT;
const lines = (...x: (string | false | undefined)[]) => x.filter(Boolean).join('\n');
const part = (n: number) => `${Math.round(Math.min(1, n) * 100)}%`;
const HOURS_OD: Record<number, string> = { 12: 'ଦ୍ୱିପହର 12', 17: 'ସନ୍ଧ୍ୟା 5', 20: 'ରାତି 8' };
const hoursOd = ({ from, to }: DangerPage) => (!from && to === 24 ? '' : !from ? `, ${HOURS_OD[to]} ଆଗରୁ` : to === 24 ? `, ${HOURS_OD[from]} ପରେ` : `, ${HOURS_OD[from]}-ରୁ ${HOURS_OD[to]}`);

const badgeOd = ({ who, count: n, of }: BadgePage, { month, soFar }: { month: string; before: string; soFar: boolean }) => {
  switch (who) {
    case 'slayer': return { title: 'ସବସ୍କ୍ରିପସନ୍ ବିଜୟୀ', line: `${month} ମାସରେ ${n}ଟି ପ୍ଲାନ୍ ବନ୍ଦ କଲେ।` };
    case 'midnight': return { title: 'ମିଡନାଇଟ୍ ଫୁଡି', line: `ଖାଇବାର ${of}ଟିରୁ ${n}ଟି ଅର୍ଡର୍\nରାତି 11 ଟା ପରେ ଆସିଲା।` };
    case 'after8': return { title: 'ଆଫ୍ଟର୍-8 ଫୁଡି', line: `ଖାଇବାର ${of}ଟିରୁ ${n}ଟି ଅର୍ଡର୍\nରାତି 8 ଟା ପରେ ଆସିଲା।` };
    case 'minimalist': return { title: 'ହିସାବୀ ମନ', line: `${n === 1 ? 'ଆପଣଙ୍କ ବଜେଟ୍' : `ସବୁ ${n}ଟି ବଜେଟ୍`} ଲିମିଟରେ ଥିଲା, ଆଉ ଖର୍ଚ୍ଚ ${soFar ? 'ଗତ ମାସରେ ଏହି ଦିନ ଯାଏଁ ଯେତିକି ଥିଲା ତା’ଠାରୁ' : 'ପୂର୍ବ ମାସଠାରୁ'} କମ୍।` };
    case 'sayer': return { title: 'ନା କହିବାରେ ପକ୍କା', line: `${month} ମାସରେ ${n} ଥର ନା କହିଲେ।` };
    case 'tracker': return { title: 'ସଠିକ୍ ହିସାବ', line: `${month} ମାସରେ ${n}ଟି ପେମେଣ୍ଟ୍, ସବୁ ଗୋଟିଏ ଜାଗାରେ।` };
  }
};

export const recapStoryCopy: (typeof Copy)['en-IN'] = {
  headline(p, { month, before, soFar }) {
    const than = soFar ? `${p.till} ${before} ଯାଏଁ ଖର୍ଚ୍ଚ` : `${before} ମାସର ଖର୍ଚ୍ଚ`;
    return { name: soFar ? `${month}, ଏଯାଏଁ` : `ଆପଣଙ୍କ ${month}`, title: rupees(p.total), line: lines(`${p.count}ଟି ପେମେଣ୍ଟ୍।`, p.before && (p.before.way === 'same' ? `ପ୍ରାୟ ${than} ସହ ସମାନ।` : `${than} ତୁଳନାରେ ${p.before.percent}% ${p.before.way === 'less' ? 'କମ୍' : 'ଅଧିକ'}।`)) };
  },
  danger: (p) => ({ name: 'ସବୁଠୁ ଅଧିକ ଖର୍ଚ୍ଚ କେବେ ହେଲା', title: `${weekdayName(p.weekday, OD)}${hoursOd(p)}`, line: `ଏହି ସମୟରେ ${rupees(p.spent)} ଗଲା, ଖାଇବା ଓ ସପିଂର ${p.percent}%।` }),
  loyal(p) {
    const times = p.food ? `${p.visits}ଟି ଅର୍ଡର୍` : `${p.visits} ଥର`;
    const line = `ମୋଟ ${rupees(p.spent)},\nପ୍ରତିଥର ପ୍ରାୟ ${rupees(p.each)}।`;
    return { name: 'ବାରମ୍ବାର ଯେଉଁଠି', ...(isShort(p.shop) ? { title: `${p.shop}, ${times}`, line } : { title: `ଗୋଟିଏ ଦୋକାନ, ${times}`, line: `${p.shop}: ${line}` }) };
  },
  leak: (p) => ({ name: 'ଛୋଟ ପେମେଣ୍ଟ୍, ସବୁ ମିଶାଇ', title: `ଛୋଟ ପେମେଣ୍ଟରେ ${rupees(p.spent)}`, line: `${rupees(p.under)}-ରୁ କମ୍ ${p.count}ଟି ପେମେଣ୍ଟ୍।\nଯାତାୟାତ ଏଥିରେ ଗଣାଯାଇନାହିଁ।` }),
  veto(p) {
    const most = biggest(p);
    const fit = most && most.item.length <= FITS ? most : undefined;
    const plans = p.cancelled.length;
    return { name: 'ଯାହା ବାଦ୍ ଦେଲେ', title: `${skipAmount(OD, p)} ଖର୍ଚ୍ଚ ହେଲା ନାହିଁ`, line: lines(`${p.count} ଥର ନା କହିଲେ।`, plans ? `${plans}ଟି ପ୍ଲାନ୍ ବନ୍ଦ କଲେ।` : fit && `ସବୁଠୁ ବଡ଼: ${itemWords(OD, fit.item)}, ${skipAmount(OD, fit)}।`) };
  },
  goal(p) {
    const [was, now] = [part(p.was), part(p.now)];
    const moved = was === now ? now : `${was}-ରୁ ${now}`;
    const from = lines(p.added > 0 && `${rupees(p.added)} ଆପଣ ଯୋଡ଼ିଛନ୍ତି${p.fromSkips > 0 ? ',' : '।'}`, p.fromSkips > 0 && `${rupees(p.fromSkips)} ନା କହିବାରୁ।`);
    return { name: 'ଆପଣଙ୍କ ଲକ୍ଷ୍ୟ', counted: `${rupees(p.target)}-ରୁ ${rupees(p.saved)}`, ...(isShort(p.goal) ? { title: `${p.goal}: ${moved}`, line: from } : { title: `${moved} ପର୍ଯ୍ୟନ୍ତ`, line: `${p.goal}।\n${from}` }) };
  },
  badge: (p, m) => ({ name: `${m.month} ମାସର ବ୍ୟାଜ୍`, ...badgeOd(p, m) }),
};
