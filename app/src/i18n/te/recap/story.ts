import { rupees, weekdayName } from '../../../core/format.ts';
import type { recapStoryCopy as Copy } from '../../recap/story.ts';
import { biggest } from '../../recap/biggest.ts';
import { itemWords } from '../../items.ts';
import { skipAmount } from '../../skips.ts';
import { everyDay, many, pays, span, te } from '../ends.ts';

const T = 'te-IN';
/** A name longer than this goes into the line, because a headline has two lines at most. */
const isShort = (x: string) => x.length <= 16;
const lines = (...x: (string | false | undefined)[]) => x.filter(Boolean).join('\n');
const part = (n: number) => `${Math.round(Math.min(1, n) * 100)}%`;

type Story = (typeof Copy)['en-IN'];
type BadgeOf = Parameters<Story['badge']>;
const badge = ({ who, count: n, of }: BadgeOf[0], { month, soFar }: BadgeOf[1]) => {
  switch (who) {
    case 'slayer': return { title: 'సబ్‌స్క్రిప్షన్ ఫినిషర్', line: `${te(month, 'లో')} ${many(n, 'ప్లాన్', 'ప్లాన్లు')} క్యాన్సిల్ చేశారు.` };
    case 'midnight': return { title: 'మిడ్‌నైట్ ఫుడీ', line: `${of} ఫుడ్ ఆర్డర్లలో ${n}\nరాత్రి 11 తర్వాతే.` };
    case 'after8': return { title: '8 తర్వాత ఫుడీ', line: `${of} ఫుడ్ ఆర్డర్లలో ${n}\nరాత్రి 8 తర్వాతే.` };
    case 'minimalist': return { title: 'కొద్దితోనే తృప్తి', line: `${n === 1 ? 'మీ బడ్జెట్' : `${n} బడ్జెట్లూ`} లిమిట్‌లోనే, ${soFar ? 'గత నెల ఇదే రోజు కంటే' : 'అంతకుముందు నెల కంటే'} తక్కువ ఖర్చు.` };
    case 'sayer': return { title: 'వద్దనడంలో దిట్ట', line: `${te(month, 'లో')} ${many(n, 'సారి', 'సార్లు')} వద్దన్నారు.` };
    case 'tracker': return { title: 'పక్కా లెక్క', line: `${te(month, 'లో')} ${pays(n)}, అన్నీ ఒకేచోట.` };
  }
};

export const recapStoryCopy: Story = {
  headline(p, { month, before, soFar }) {
    const than = soFar ? `${p.till} ${before} నాటికి చేసిన ఖర్చు` : before;
    return { name: soFar ? `మీ ${month}, ఇప్పటిదాకా` : `మీ ${month}`, title: rupees(p.total), line: lines(`${pays(p.count)}.`, p.before && (p.before.way === 'same' ? `దాదాపు ${than} లాగే.` : `${than} కంటే ${p.before.percent}% ${p.before.way === 'less' ? 'తక్కువ' : 'ఎక్కువ'}.`)) };
  },
  danger: (p) => ({ name: 'ఎక్కువ ఖర్చు అయిన సమయం', title: `${everyDay(weekdayName(p.weekday, T), 'లు')}${!p.from && p.to === 24 ? '' : `, ${span(p.from, p.to)}`}.`, line: `అప్పుడు ${rupees(p.spent)} వెళ్లింది, ఫుడ్, షాపింగ్ డబ్బులో ${p.percent}%.` }),
  loyal(p) {
    const times = p.food ? many(p.visits, 'ఆర్డర్', 'ఆర్డర్లు') : many(p.visits, 'సారి', 'సార్లు');
    const line = `మొత్తం ${rupees(p.spent)},\nప్రతిసారీ సుమారు ${rupees(p.each)}.`;
    return { name: 'మళ్లీ మళ్లీ వెళ్లిన చోటు', ...(isShort(p.shop) ? { title: `${p.shop}, ${times}.`, line } : { title: `ఒకే షాపు, ${times}.`, line: `${p.shop}: ${line}` }) };
  },
  leak: (p) => ({ name: 'చిన్న పేమెంట్లు, అన్నీ కలిపి', title: `చిన్న పేమెంట్లలో ${rupees(p.spent)}.`, line: `${rupees(p.under)} లోపు ${pays(p.count)}.\nట్రావెల్ ఇందులో లేదు.` }),
  veto(p) {
    const most = biggest(p);
    const item = most && itemWords(T, most.item);
    const plans = p.cancelled.length;
    return { name: 'మీరు స్కిప్ చేసినవి', title: `${skipAmount(T, p)} ఖర్చు కాలేదు.`, line: lines(`${many(p.count, 'సారి', 'సార్లు')} వద్దన్నారు.`, plans ? `${many(plans, 'ప్లాన్', 'ప్లాన్లు')} క్యాన్సిల్.` : most && item!.length <= 18 && `పెద్దది: ${item}, ${skipAmount(T, most)}.`) };
  },
  goal(p) {
    const [was, now] = [part(p.was), part(p.now)];
    const moved = was === now ? now : `${was} నుంచి ${te(now, 'కి')}`;
    const from = lines(p.added > 0 && `మీరు వేసింది ${rupees(p.added)}${p.fromSkips > 0 ? ',' : '.'}`, p.fromSkips > 0 && `వద్దన్నందుకు ${rupees(p.fromSkips)}.`);
    return { name: 'మీ గోల్', counted: `${rupees(p.target)}లో ${rupees(p.saved)}`, ...(isShort(p.goal) ? { title: `${p.goal}: ${moved}.`, line: from } : { title: `${moved}.`, line: `${p.goal}.\n${from}` }) };
  },
  badge: (p, m) => ({ name: `మీ ${m.month} బ్యాడ్జ్`, ...badge(p, m) }),
};
