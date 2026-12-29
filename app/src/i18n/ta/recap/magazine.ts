import type { magazineCopy as Copy } from '../../recap/magazine.ts';
import { rupees } from '../../../core/format.ts';

const list = (of: string[]) => of.join(', ');
const hour = (h: number) => `${h < 4 ? 'இரவு' : h < 12 ? 'காலை' : h < 16 ? 'மதியம்' : h < 19 ? 'மாலை' : 'இரவு'} ${h % 12 || 12}`;

export const magazineCopy: (typeof Copy)['en-IN'] = {
  credit: 'மாதிரிப் படம்',
  payments: (n) => `${n} பேமெண்ட்`,
  versus: (b, m) => {
    const before = `${m.before} மாதம்${m.till ? ` ${m.till} வரை` : ''}`;
    const said = !b ? undefined : b.way === 'same' ? `கிட்டத்தட்ட ${before} ஆன அளவு` : `${before} ஆனதை விட ${b.percent}% ${b.way === 'less' ? 'குறைவு' : 'அதிகம்'}`;
    if (m.till) return said ? `இதுவரை, ${said}.` : `${m.now} மாதம் ${m.till} வரை.`;
    return said ? `${said}.` : 'இது முழு மாதம்.';
  },
  danger: 'அதிகம் செலவான நேரம்',
  weekday: (day) => day,
  hours: (from, to) => (to === 24 ? (from ? `${hour(from)}-க்குப் பிறகு` : 'நாள் முழுக்க') : from ? `${hour(from)} முதல் ${hour(to)} வரை` : `${hour(to)} வரை`),
  part: (percent) => `சாப்பாடு, ஷாப்பிங் செலவில் ${percent}%.`,
  partOf: (spent, of) => `${rupees(of)}-ல் ${rupees(spent)}.`,
  loyal: 'அடிக்கடி சென்ற இடம்',
  visits: (n, food) => `${n} ${food ? 'ஆர்டர்' : 'முறை'}`,
  each: (spent, each) => `மொத்தம் ${rupees(spent)}, ஒரு முறைக்குச் சுமார் ${rupees(each)}.`,
  leak: 'சின்ன பேமெண்ட்கள், மொத்தமாக',
  drip: 'கொஞ்சம் கொஞ்சமாக',
  small: (n, under) => `${rupees(under)}-க்குக் குறைவான ${n} பேமெண்ட்.`,
  places: (names) => `அதிக முறை ${list(names)}. பயணச் செலவு இதில் இல்லை.`,
  noTravel: 'பயணச் செலவு இதில் இல்லை.',
  veto: 'நீங்கள் தவிர்த்தவை',
  unspent: 'செலவாகவில்லை',
  saidNo: (n) => (n === 1 ? 'ஒருமுறை வேண்டாம் என்றீர்கள்.' : `${n} முறை வேண்டாம் என்றீர்கள்.`),
  largest: (item, amount) => `பெரியது ${item}, ${amount}.`,
  cancelled: (names) => `ரத்து செய்தது ${list(names)}.`,
  goal: 'உங்கள் இலக்கு', goa: 'கோவா',
  there: (percent) => `${percent}% சேர்ந்தது`,
  saved: (saved, target) => `${rupees(target)}-ல் ${rupees(saved)}.`,
  from: (added, skips) => `${[added ? `நீங்கள் சேர்த்தது ${rupees(added)}` : '', skips ? `வேண்டாம் என்றதால் ${rupees(skips)}` : ''].filter(Boolean).join(', ')}.`,
  badge: (month) => `உங்கள் ${month} பேட்ஜ்`,
  who: (who, n, of) => ({
    slayer: { name: ['சப்ஸ்கிரிப்ஷனுக்கு', 'விடை'], mark: 'ரத்து', why: `${n} பிளான் ரத்து செய்தீர்கள்.` },
    midnight: { name: ['நள்ளிரவு', 'ஃபுடி'], mark: `/ ${of}`, why: `${of} ஃபுட் ஆர்டரில் ${n} இரவு 11 மணிக்குப் பிறகு.` },
    after8: { name: ['இரவு 8-க்குப் பின்', 'ஃபுடி'], mark: `/ ${of}`, why: `${of} ஃபுட் ஆர்டரில் ${n} இரவு 8 மணிக்குப் பிறகு.` },
    minimalist: { name: ['அளவோடு', 'செலவு'], mark: 'பட்ஜெட்', why: 'எல்லா பட்ஜெட்டும் லிமிட்டுக்குள், போன மாதத்தை விட செலவும் குறைவு.' },
    sayer: { name: ['“வேண்டாம்”', 'நிபுணர்'], mark: 'முறை', why: `${n} முறை வேண்டாம் என்றீர்கள்.` },
    tracker: { name: ['கணக்கில்', 'பக்கா'], mark: 'பேமெண்ட்', why: `${n} பேமெண்ட், எல்லாம் ஒரே இடத்தில்.` },
  })[who],
};
