import type { paperCopy as Copy } from '../../recap/paper.ts';
import { dayName, longDate, rupees, weekdayName } from '../../../core/format.ts';

const TA = 'ta-IN';
const whole = (words: string) => (words.length < 24 ? words.replaceAll(' ', '\u00a0') : words);
/** Before a noun: "ஒரு", "இரண்டு". */
const COUNTS = ['பூஜ்ஜியம்', 'ஒரு', 'இரண்டு', 'மூன்று', 'நான்கு', 'ஐந்து', 'ஆறு', 'ஏழு', 'எட்டு', 'ஒன்பது', 'பத்து', 'பதினொரு', 'பன்னிரண்டு'];
const n12 = (n: number) => COUNTS[n] ?? String(n);
/** Alone: "ஒன்று". */
const alone = (n: number) => (n === 1 ? 'ஒன்று' : n === 11 ? 'பதினொன்று' : n12(n));
const hour = (h: number) => `${h < 4 ? 'இரவு' : h < 12 ? 'காலை' : h < 16 ? 'மதியம்' : h < 19 ? 'மாலை' : 'இரவு'} ${h % 12 || 12}`;
const span = (from: number, to: number) => (from <= 0 ? (to >= 24 ? 'நாள் முழுக்க' : `${hour(to)} வரை`) : to >= 24 ? `${hour(from)}-க்குப் பிறகு` : `${hour(from)} முதல் ${hour(to)} வரை`);

export const paperCopy: (typeof Copy)['en-IN'] = {
  paper: (month) => `${month} செய்திகள்`,
  sections: { danger: 'அதிகம் செலவான நேரம்', loyal: 'அடிக்கடி சென்ற இடம்', leak: 'சின்ன பேமெண்ட்கள், மொத்தமாக', veto: 'நீங்கள் தவிர்த்தவை', goal: 'உங்கள் இலக்கு', badge: 'மாத பேட்ஜ்' },
  edition: (soFar) => (soFar ? 'இதுவரை' : 'முழு மாதம்'),
  from: (d) => `1 முதல் ${longDate(d, TA)} ${d.getFullYear()} வரை`,
  on: (d) => `${dayName(d, TA)}, ${longDate(d, TA)} ${d.getFullYear()}`,
  less: (percent, x) => `${x.month} செலவு ${percent}% குறைவு`,
  more: (percent, x) => `${x.month} செலவு ${percent}% அதிகம்`,
  same: (x) => `${x.month}, ${x.before} இரண்டும் சமம்`,
  alone: (x) => `${x.month} மாத மொத்தம்`,
  payments: (p, x) => `${x.soFar ? 'இதுவரை செலவு' : 'மொத்தச் செலவு'}, ${p.count} பேமெண்ட்டில்.`,
  then: (n, x) => `${x.before} மாதம்${x.soFar ? ' இதே நாள் வரை' : ''}: ${rupees(n)}.`,
  regular: 'வழக்கமான பேமெண்ட்கள் இதில் இல்லை.',
  warning: 'வானிலை எச்சரிக்கை',
  hours: (p) => `${weekdayName(p.weekday, TA)}, ${span(p.from, p.to)}`,
  share: (p) => `சாப்பாடு, ஷாப்பிங் செலவு: ${rupees(p.of)}-ல் ${rupees(p.spent)}.`,
  regularAt: (shop) => `${shop}: வழக்கமான இடம்`,
  visits: (p) => `${n12(p.visits)} ${p.food ? 'ஆர்டர்' : 'முறை'}`,
  each: (n) => `ஒரு முறைக்குச் சுமார் ${rupees(n)}`,
  drops: (n) => `கொஞ்சம் கொஞ்சமாக ${rupees(n)}`,
  small: (p) => `${n12(p.count)} பேமெண்ட், ஒவ்வொன்றும் ${rupees(p.under)}-க்குக் குறைவு. பயணச் செலவு இதில் இல்லை.`,
  often: (names) => `அதிக முறை: ${names.map(whole).join(', ')}.`,
  noes: (n) => `செலவாகவில்லை, ${n12(n)} முறை வேண்டாம் என்றதால்`,
  largest: (item, n) => `தவிர்த்ததில் மிகப் பெரியது: ${item}, ${n}.`,
  stopped: (name, n) => `${name} நிறுத்தியதாகச் சொன்னீர்கள், ${rupees(n)}.`,
  packed: (goal, percent, isTrip) => `${goal}, ${percent}% ${isTrip ? 'தயார்' : 'சேர்ந்தது'}`,
  of: (p) => `${rupees(p.target)}-ல் ${rupees(p.saved)}`,
  sources: (p) => (p.added && p.fromSkips ? `நீங்கள் சேர்த்தது ${rupees(p.added)}, ${whole(`வேண்டாம் என்றதால் ${rupees(p.fromSkips)}.`)}` : p.fromSkips ? 'எல்லாம் வேண்டாம் என்றதால் சேர்ந்தது.' : 'எல்லாம் நீங்கள் சேர்த்தது.'),
  began: (percent, x) => `${x.month} தொடக்கத்தில் ${percent}%`,
  winner: (x) => `${x.month} மாத விருது`,
  who: { slayer: 'சப்ஸ்கிரிப்ஷனுக்கு விடை', midnight: 'நள்ளிரவு ஃபுடி', after8: 'இரவு 8-க்குப் பின் ஃபுடி', minimalist: 'அளவோடு செலவு', sayer: '“வேண்டாம்” நிபுணர்', tracker: 'கணக்கில் பக்கா' },
  why: {
    slayer: ({ count }) => `${n12(count)} பிளான் நிறுத்தியதாகச் சொன்னீர்கள்.`,
    midnight: ({ count, of }) => `${n12(of!)} ஃபுட் ஆர்டரில் ${alone(count)} ${whole('இரவு 11-க்குப் பிறகு.')}`,
    after8: ({ count, of }) => `${n12(of!)} ஃபுட் ஆர்டரில் ${alone(count)} ${whole('இரவு 8-க்குப் பிறகு.')}`,
    minimalist: ({ count }, x) => `${count === 1 ? 'பட்ஜெட்டுக்குள்' : `${n12(count)} பட்ஜெட்டும் லிமிட்டுக்குள்`}, ${x.before} மாதத்தை விட செலவும் குறைவு.`,
    sayer: ({ count }) => `${n12(count)} முறை வேண்டாம் என்றீர்கள்.`,
    tracker: ({ count }) => `${count} பேமெண்ட், எல்லாம் ஒரே இடத்தில்.`,
  },
  outOf: (n) => `/ ${n}`,
  end: '.',
};
