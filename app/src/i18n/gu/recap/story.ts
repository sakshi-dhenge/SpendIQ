import type { BadgePage, DangerPage } from '../../../brain/recap/index.ts';
import { rupees, weekdayName } from '../../../core/format.ts';
import { itemWords } from '../../items.ts';
import type { recapStoryCopy as Copy } from '../../recap/story.ts';
import { biggest } from '../../recap/story.ts';
import { skipAmount } from '../../skips.ts';

const GU = 'gu-IN';
const SHORT = 16;
const FITS = 18;
const isShort = (x: string) => x.length <= SHORT;
const lines = (...x: (string | false | undefined)[]) => x.filter(Boolean).join('\n');
const part = (n: number) => `${Math.round(Math.min(1, n) * 100)}%`;
const HOURS_GU: Record<number, string> = { 12: 'બપોરે 12', 17: 'સાંજે 5', 20: 'રાત્રે 8' };
const hoursGu = ({ from, to }: DangerPage) => (!from && to === 24 ? '' : !from ? `, ${HOURS_GU[to]} પહેલાં` : to === 24 ? `, ${HOURS_GU[from]} પછી` : `, ${HOURS_GU[from]} થી ${HOURS_GU[to]}`);

const badgeGu = ({ who, count: n, of }: BadgePage, { month, soFar }: { month: string; before: string; soFar: boolean }) => {
  switch (who) {
    case 'slayer': return { title: 'સબસ્ક્રિપ્શનને અલવિદા', line: `${month} માં ${n} પ્લાન બંધ ${n === 1 ? 'કર્યો' : 'કર્યા'}.` };
    case 'midnight': return { title: 'મિડનાઇટ ફૂડી', line: `ખાવાના ${of} માંથી ${n} ઓર્ડર\nરાત્રે 11 વાગ્યા પછી આવ્યા.` };
    case 'after8': return { title: 'આફ્ટર-8 ફૂડી', line: `ખાવાના ${of} માંથી ${n} ઓર્ડર\nરાત્રે 8 વાગ્યા પછી આવ્યા.` };
    case 'minimalist': return { title: 'ઓછામાં ખુશ', line: `${n === 1 ? 'બજેટ' : `બધા ${n} બજેટ`} લિમિટમાં, અને ${soFar ? 'ગયા મહિને આ તારીખ સુધીના ખર્ચ કરતાં' : 'ગયા મહિના કરતાં'} ઓછો ખર્ચ.` };
    case 'sayer': return { title: 'ના કહેવામાં માહેર', line: `${month} માં ${n} વાર ના પાડી.` };
    case 'tracker': return { title: 'પાક્કો હિસાબ', line: `${month} ના ${n} પેમેન્ટ, બધા એક જ જગ્યાએ.` };
  }
};

export const recapStoryCopy: (typeof Copy)['en-IN'] = {
  headline(p, { month, before, soFar }) {
    const than = soFar ? `${p.till} ${before} સુધી` : before;
    return {
      name: soFar ? `${month}, અત્યાર સુધી` : `તમારો ${month}`,
      title: rupees(p.total),
      line: lines(
        `${p.count} પેમેન્ટ.`,
        p.before && (p.before.way === 'same' ? `લગભગ ${than} જેટલું જ.` : `${than} કરતાં ${p.before.percent}% ${p.before.way === 'less' ? 'ઓછું' : 'વધુ'}.`),
      ),
    };
  },
  danger: (p) => ({
    name: 'સૌથી વધુ ખર્ચ ક્યારે થયો',
    title: `${weekdayName(p.weekday, GU)}${hoursGu(p)}`,
    line: `આ સમયે ${rupees(p.spent)} ગયા, ખાવા અને શોપિંગના ખર્ચના ${p.percent}%.`,
  }),
  loyal(p) {
    const times = p.food ? `${p.visits} ઓર્ડર` : `${p.visits} વાર`;
    const line = `કુલ ${rupees(p.spent)},\nદર વખતે આશરે ${rupees(p.each)}.`;
    return {
      name: 'જ્યાં તમે વારંવાર ગયા',
      ...(isShort(p.shop) ? { title: `${p.shop}, ${times}`, line } : { title: `એક જ દુકાન, ${times}`, line: `${p.shop}: ${line}` }),
    };
  },
  leak: (p) => ({
    name: 'નાના પેમેન્ટ, બધા મળીને',
    title: `નાના પેમેન્ટમાં ${rupees(p.spent)}`,
    line: `${rupees(p.under)} થી ઓછા ${p.count} પેમેન્ટ.\nમુસાફરીનો ખર્ચ આમાં નથી.`,
  }),
  veto(p) {
    const most = biggest(p);
    const show = most && most.item.length <= FITS ? most : undefined;
    const plans = p.cancelled.length;
    return {
      name: 'તમે જે છોડ્યું',
      title: `ના કહીને ${skipAmount(GU, p)} ખર્ચ ન કર્યા`,
      line: lines(
        `${p.count} વાર ના પાડી.`,
        plans ? `${plans} પ્લાન બંધ ${plans === 1 ? 'કર્યો' : 'કર્યા'}.` : show && `સૌથી મોંઘી ખરીદી: ${itemWords(GU, show.item)}, ${skipAmount(GU, show)}.`,
      ),
    };
  },
  goal(p) {
    const [was, now] = [part(p.was), part(p.now)];
    const moved = was === now ? now : `${was} થી ${now}`;
    const from = lines(
      p.fromPlan > 0 && `${rupees(p.fromPlan)} તમારા પ્લાનમાંથી${p.fromSkips > 0 ? ',' : '.'}`,
      p.fromSkips > 0 && `${rupees(p.fromSkips)} ના કહેવાથી.`,
    );
    return {
      name: 'તમારો ગોલ',
      counted: `${rupees(p.target)} માંથી ${rupees(p.saved)}`,
      ...(isShort(p.goal) ? { title: `${p.goal}: ${moved}`, line: from } : { title: `${moved} સુધી`, line: `${p.goal}.\n${from}` }),
    };
  },
  badge: (p, m) => ({ name: `${m.month} નો બેજ`, ...badgeGu(p, m) }),
};
