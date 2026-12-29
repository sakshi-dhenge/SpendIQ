import { rupees, weekdayName } from '../../../core/format.ts';
import type { recapStoryCopy as Copy } from '../../recap/story.ts';
import { biggest } from '../../recap/biggest.ts';
import { itemWords } from '../../items.ts';
import { skipAmount } from '../../skips.ts';
import { alli, ge, ginta, inda, na, pays, span } from '../ends.ts';

const T = 'kn-IN';
/** A name longer than this goes into the line, because a headline has two lines at most. */
const isShort = (x: string) => x.length <= 16;
const lines = (...x: (string | false | undefined)[]) => x.filter(Boolean).join('\n');
const part = (n: number) => `${Math.round(Math.min(1, n) * 100)}%`;

type Story = (typeof Copy)['en-IN'];
type BadgeOf = Parameters<Story['badge']>;
const badge = ({ who, count: n, of }: BadgeOf[0], { month, soFar }: BadgeOf[1]) => {
  switch (who) {
    case 'slayer': return { title: 'ಸಬ್‌ಸ್ಕ್ರಿಪ್ಶನ್ ಫಿನಿಶರ್', line: `${alli(month)} ${n} ಪ್ಲಾನ್ ಕ್ಯಾನ್ಸಲ್ ಮಾಡಿದ್ರಿ.` };
    case 'midnight': return { title: 'ಮಿಡ್‌ನೈಟ್ ಫುಡೀ', line: `${of} ಫುಡ್ ಆರ್ಡರ್‌ಗಳಲ್ಲಿ ${n}\nರಾತ್ರಿ 11ರ ನಂತರವೇ.` };
    case 'after8': return { title: '8ರ ನಂತರದ ಫುಡೀ', line: `${of} ಫುಡ್ ಆರ್ಡರ್‌ಗಳಲ್ಲಿ ${n}\nರಾತ್ರಿ 8ರ ನಂತರವೇ.` };
    case 'minimalist': return { title: 'ಕಡಿಮೆಯಲ್ಲೇ ತೃಪ್ತಿ', line: `${n === 1 ? 'ನಿಮ್ಮ ಬಜೆಟ್' : `${n} ಬಜೆಟ್‌ಗಳೂ`} ಲಿಮಿಟ್ ಒಳಗೇ, ${soFar ? 'ಕಳೆದ ತಿಂಗಳ ಇದೇ ದಿನಕ್ಕಿಂತ' : 'ಅದರ ಹಿಂದಿನ ತಿಂಗಳಿಗಿಂತ'} ಕಡಿಮೆ ಖರ್ಚು.` };
    case 'sayer': return { title: 'ಬೇಡ ಅನ್ನೋ ಕಲೆ', line: `${alli(month)} ${n} ಸಲ ಬೇಡ ಅಂದ್ರಿ.` };
    case 'tracker': return { title: 'ಪಕ್ಕಾ ಲೆಕ್ಕ', line: `${alli(month)} ${pays(n)}, ಎಲ್ಲ ಒಂದೇ ಕಡೆ.` };
  }
};

export const recapStoryCopy: Story = {
  headline(p, { month, before, soFar }) {
    const by = `${before} ${p.till}ರವರೆಗಿನ ಖರ್ಚಿ`;
    return { name: soFar ? `ನಿಮ್ಮ ${month}, ಇಲ್ಲಿಯವರೆಗೆ` : `ನಿಮ್ಮ ${month}`, title: rupees(p.total), line: lines(`${pays(p.count)}.`, p.before && (p.before.way === 'same' ? `ಹೆಚ್ಚುಕಡಿಮೆ ${soFar ? `${by}ನ` : na(before)}ಷ್ಟೇ.` : `${soFar ? `${by}ಗಿಂತ` : ginta(before)} ${p.before.percent}% ${p.before.way === 'less' ? 'ಕಡಿಮೆ' : 'ಜಾಸ್ತಿ'}.`)) };
  },
  danger: (p) => ({ name: 'ಹೆಚ್ಚು ಖರ್ಚಾದ ಸಮಯ', title: `${weekdayName(p.weekday, T)}ಗಳು${!p.from && p.to === 24 ? '' : `, ${span(p.from, p.to)}`}.`, line: `ಆಗ ${rupees(p.spent)} ಹೋಗಿದೆ, ಫುಡ್, ಶಾಪಿಂಗ್ ದುಡ್ಡಿನ ${p.percent}%.` }),
  loyal(p) {
    const times = p.food ? `${p.visits} ಆರ್ಡರ್` : `${p.visits} ಸಲ`;
    const line = `ಒಟ್ಟು ${rupees(p.spent)},\nಪ್ರತಿ ಸಲ ಸುಮಾರು ${rupees(p.each)}.`;
    return { name: 'ಮತ್ತೆ ಮತ್ತೆ ಹೋದ ಜಾಗ', ...(isShort(p.shop) ? { title: `${p.shop}, ${times}.`, line } : { title: `ಒಂದೇ ಅಂಗಡಿ, ${times}.`, line: `${p.shop}: ${line}` }) };
  },
  leak: (p) => ({ name: 'ಸಣ್ಣ ಪೇಮೆಂಟ್‌ಗಳು, ಒಟ್ಟಾಗಿ', title: `ಸಣ್ಣ ಪೇಮೆಂಟ್‌ಗಳಲ್ಲಿ ${rupees(p.spent)}.`, line: `${rupees(p.under)} ಒಳಗಿನ ${pays(p.count)}.\nಟ್ರಾವೆಲ್ ಇದರಲ್ಲಿ ಇಲ್ಲ.` }),
  veto(p) {
    const most = biggest(p);
    const item = most && itemWords(T, most.item);
    const plans = p.cancelled.length;
    return { name: 'ನೀವು ಸ್ಕಿಪ್ ಮಾಡಿದ್ದು', title: `${skipAmount(T, p)} ಖರ್ಚಾಗಲಿಲ್ಲ.`, line: lines(`${p.count} ಸಲ ಬೇಡ ಅಂದ್ರಿ.`, plans ? `${plans} ಪ್ಲಾನ್ ಕ್ಯಾನ್ಸಲ್.` : most && item!.length <= 18 && `ದೊಡ್ಡದು: ${item}, ${skipAmount(T, most)}.`) };
  },
  goal(p) {
    const [was, now] = [part(p.was), part(p.now)];
    const moved = was === now ? now : `${inda(was)} ${ge(now)}`;
    const from = lines(p.added > 0 && `ನೀವು ಹಾಕಿದ್ದು ${rupees(p.added)}${p.fromSkips > 0 ? ',' : '.'}`, p.fromSkips > 0 && `ಬೇಡ ಅಂದಿದ್ದರಿಂದ ${rupees(p.fromSkips)}.`);
    return { name: 'ನಿಮ್ಮ ಗೋಲ್', counted: `${alli(rupees(p.target))} ${rupees(p.saved)}`, ...(isShort(p.goal) ? { title: `${p.goal}: ${moved}.`, line: from } : { title: `${moved}.`, line: `${p.goal}.\n${from}` }) };
  },
  badge: (p, m) => ({ name: `ನಿಮ್ಮ ${m.month} ಬ್ಯಾಡ್ಜ್`, ...badge(p, m) }),
};
