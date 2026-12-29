import type { recapStoryCopy as Copy } from '../../recap/story.ts';
import { biggest } from '../../recap/biggest.ts';
import { rupees, weekdayName } from '../../../core/format.ts';
import { itemWords } from '../../items.ts';
import { skipAmount } from '../../skips.ts';

const TA = 'ta-IN';
const isShort = (x: string) => x.length <= 16;
const lines = (...x: (string | false | undefined)[]) => x.filter(Boolean).join('\n');
const part = (n: number) => `${Math.round(Math.min(1, n) * 100)}%`;
const hour = (h: number) => `${h < 4 ? 'இரவு' : h < 12 ? 'காலை' : h < 16 ? 'மதியம்' : h < 19 ? 'மாலை' : 'இரவு'} ${h % 12 || 12}`;
const hours = (from: number, to: number) => (!from && to === 24 ? '' : !from ? `, ${hour(to)} வரை` : to === 24 ? `, ${hour(from)}-க்குப் பிறகு` : `, ${hour(from)} முதல் ${hour(to)} வரை`);

export const recapStoryCopy: (typeof Copy)['en-IN'] = {
  headline(p, { month, before, soFar }) {
    return {
      name: `உங்கள் ${month}${soFar ? ', இதுவரை' : ''}`, title: rupees(p.total),
      line: lines(`${p.count} பேமெண்ட்.`, p.before && (p.before.way === 'same' ? `கிட்டத்தட்ட ${before} மாதம்${soFar ? ` ${p.till} வரை` : ''} ஆன அளவு.` : `${before} மாதம்${soFar ? ` ${p.till} வரை` : ''} ஆனதை விட ${p.before.percent}% ${p.before.way === 'less' ? 'குறைவு' : 'அதிகம்'}.`)),
    };
  },
  danger: (p) => ({ name: 'அதிகம் செலவான நேரம்', title: `${weekdayName(p.weekday, TA)}${hours(p.from, p.to)}`, line: `அப்போது ${rupees(p.spent)} போனது, சாப்பாடு, ஷாப்பிங் செலவில் ${p.percent}%.` }),
  loyal(p) {
    const times = `${p.visits} ${p.food ? 'ஆர்டர்' : 'முறை'}`;
    const line = `மொத்தம் ${rupees(p.spent)},\nஒரு முறைக்குச் சுமார் ${rupees(p.each)}.`;
    return { name: 'அடிக்கடி சென்ற இடம்', ...(isShort(p.shop) ? { title: `${p.shop}, ${times}`, line } : { title: `ஒரே கடை, ${times}`, line: `${p.shop}: ${line}` }) };
  },
  leak: (p) => ({ name: 'சின்ன பேமெண்ட்கள், மொத்தமாக', title: `சின்ன பேமெண்ட்களில் ${rupees(p.spent)}`, line: `${rupees(p.under)}-க்குக் குறைவான ${p.count} பேமெண்ட்.\nபயணச் செலவு இதில் இல்லை.` }),
  veto(p) {
    const most = biggest(p);
    return { name: 'நீங்கள் தவிர்த்தவை', title: `${skipAmount(TA, p)} செலவாகவில்லை`, line: lines(`${p.count} முறை வேண்டாம் என்றீர்கள்.`, p.cancelled.length ? `${p.cancelled.length} பிளான் ரத்து.` : most && most.item.length <= 18 && `பெரியது ${itemWords(TA, most.item)}, ${skipAmount(TA, most)}.`) };
  },
  goal(p) {
    const [was, now] = [part(p.was), part(p.now)];
    const from = lines(p.added > 0 && `நீங்கள் சேர்த்தது ${rupees(p.added)}${p.fromSkips > 0 ? ',' : '.'}`, p.fromSkips > 0 && `தவிர்த்த செலவிலிருந்து ${rupees(p.fromSkips)}.`);
    const moved = was === now ? now : `${was} → ${now}`;
    return { name: 'உங்கள் இலக்கு', counted: `${rupees(p.target)}-ல் ${rupees(p.saved)}`, ...(isShort(p.goal) ? { title: `${p.goal}: ${moved}`, line: from } : { title: moved, line: `${p.goal}.\n${from}` }) };
  },
  badge(p, { month, soFar }) {
    const { count: n, of } = p;
    const said = {
      slayer: { title: 'சப்ஸ்கிரிப்ஷனுக்கு விடை', line: `${month} மாதம் ${n} பிளான் ரத்து.` },
      midnight: { title: 'நள்ளிரவு ஃபுடி', line: `${of} ஃபுட் ஆர்டரில் ${n}\nஇரவு 11 மணிக்குப் பிறகு.` },
      after8: { title: 'இரவு 8-க்குப் பின் ஃபுடி', line: `${of} ஃபுட் ஆர்டரில் ${n}\nஇரவு 8 மணிக்குப் பிறகு.` },
      minimalist: { title: 'அளவோடு செலவு', line: `${n === 1 ? 'பட்ஜெட் லிமிட்டுக்குள்' : `${n} பட்ஜெட்டும் லிமிட்டுக்குள்`}, ${soFar ? 'போன மாதம் இதே நாள் வரை ஆனதை விட' : 'முந்தைய மாதத்தை விட'} செலவும் குறைவு.` },
      sayer: { title: '“வேண்டாம்” நிபுணர்', line: `${month} மாதம் ${n} முறை வேண்டாம் என்றீர்கள்.` },
      tracker: { title: 'கணக்கில் பக்கா', line: `${month} மாதம் ${n} பேமெண்ட், எல்லாம் ஒரே இடத்தில்.` },
    }[p.who];
    return { name: `உங்கள் ${month} பேட்ஜ்`, ...said };
  },
};
