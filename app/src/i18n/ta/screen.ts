import type { aloudCopy as Aloud, lookCopy as Copy } from '../screen.ts';
import { rupees } from '../../core/format.ts';

export const aloudCopy: (typeof Aloud)['en-IN'] = { about: (n) => `சுமார் ${n}`, rupees: 'ரூபாய்', percent: 'சதவீதம்' };

const more = (x: boolean) => (x ? 'அதிகம்' : 'குறைவு');
const join = (...x: (string | false | undefined)[]) => x.filter(Boolean).join(' ');

type Look = (typeof Copy)['en-IN'];
const often: Look['often'] = (r, say = String) => {
  const t = (n: number) => (n === 1 ? 'ஒருமுறை' : n === 2 ? 'இரண்டு முறை' : `${say(n)} முறை`);
  if (!r.before) return `${t(r.count)}, முன்பு ஒருமுறையும் இல்லை`;
  if (!r.count) return `இந்த முறை இல்லை, முன்பு ${t(r.before)}`;
  return r.count === r.before ? `இரண்டு முறையும் ${t(r.count)}, ஆனால் ஒவ்வொன்றும் ${more(r.more)}` : `${t(r.count)}, முன்பு ${t(r.before)}`;
};

export const lookCopy: Look = {
  to: (name, on) => on ?? `${name}-ல்`,
  rest: 'மற்ற எல்லாம்',
  unsorted: ['அடையாளம் தெரியாத பேமெண்ட்', 'அடையாளம் தெரியாத பேமெண்ட்களில்'],
  kinds: {
    food_app: ['டெலிவரி ஆப்', 'டெலிவரி ஆப்களில்'], eating_out: ['வெளியே சாப்பிடுவது', 'வெளியே சாப்பிட'], quick: ['குயிக் டெலிவரி', 'குயிக் டெலிவரியில்'], grocery: ['மளிகைக் கடை', 'மளிகைக் கடைகளில்'], online: ['ஆன்லைன் ஷாப்பிங்', 'ஆன்லைன் ஷாப்பிங்கில்'], store: ['கடைகள்', 'கடைகளில்'],
    cab: ['கேப், ஆட்டோ', 'கேப், ஆட்டோவுக்கு'], travel: ['பயணம்', 'பயணத்துக்கு'], fuel: ['பெட்ரோல், டீசல்', 'பெட்ரோல், டீசலுக்கு'], health: ['ஹெல்த்', 'ஹெல்த் செலவுக்கு'], fun: ['சினிமா, பொழுதுபோக்கு', 'சினிமா, பொழுதுபோக்குக்கு'], subscription: ['சப்ஸ்கிரிப்ஷன்', 'சப்ஸ்கிரிப்ஷனுக்கு'], bills: ['பில்கள்', 'பில்களுக்கு'],
    invest: ['முதலீடு', 'முதலீட்டுக்கு'], loan: ['லோன் பேமெண்ட்', 'லோனுக்குக் கட்ட'], insurance: ['இன்சூரன்ஸ்', 'இன்சூரன்ஸுக்கு'], person: ['நபர்களுக்கு அனுப்பியது', 'நபர்களுக்கு'], cash: ['கேஷ்', 'கேஷாக'], local: ['மற்ற இடங்கள்', 'மற்ற இடங்களில்'],
  },
  hours: { morning: 'காலை', afternoon: 'மதியம்', evening: 'மாலை', night: 'இரவு', no_time: 'நேரம் தெரியாது' },
  atHours: { morning: 'காலையில்', afternoon: 'மதியத்தில்', evening: 'மாலையில்', night: 'இரவில்', no_time: 'நேரம் தெரியாத பேமெண்ட்களில்' },
  onDate: (date) => `${date} அன்று`,
  onWeekday: (day) => `${day} அன்று`,
  inMonth: (month) => `${month} மாதம்`,
  names: (all) => `${all.join(', ')}-ல்`,
  inDays: (n) => `${n} நாளில்`,
  onDays: { weekdays: 'வார நாட்களில்', weekends: 'வீக்கெண்டில்' },
  onlyAt: (when) => `${when} மட்டும்`,
  untimed: (n) => `${n === 1 ? 'ஒரு பேமெண்ட்டுக்கு' : `${n} பேமெண்ட்டுக்கு`} நேரம் தெரியவில்லை, அதனால் இதில் சேர்க்கவில்லை.`,
  without: (what) => `${what} இல்லாமல்`,
  above: (n) => `${rupees(n)}-க்கு மேல் உள்ள பேமெண்ட் மட்டும்`,
  spent: (on, when) => join(when, on, 'ஆன செலவு'),
  payments: (n, on, when, above) => join(when, on, above ? `${rupees(above)}-க்கு மேல்` : undefined, n === 1 ? 'ஒரு பேமெண்ட்டில்' : `${n} பேமெண்ட்டில்`),
  made: (on, when) => join(when, on, 'செய்தது'),
  cameTo: (n) => `மொத்தம் ${rupees(n)}.`,
  moreTimes: (n, x, than) => `${than} வரை இருந்ததை விட ${n} ${more(x)}.`,
  mostTimes: (on, count) => `அதிகம் ${on}: ${count}.`,
  end: '.',
  everything: 'எல்லாவற்றுக்கும்',
  apart: (a, b, x) => `${b} ஆனதை விட ${a} ${more(x)}`,
  alike: (a, b) => `${a} ஆனதும் ${b} ஆனதும் சமம்`,
  versus: (x, on, than, when) => join(than, when ? 'மாதத்தை விட' : 'வரை ஆனதை விட', when, on, more(x)),
  same: (than, over) => `${than} ${over ? 'மாதம்' : 'வரை'} ஆன அதே அளவு`,
  aboutSame: 'கிட்டத்தட்ட அதே அளவுதான்.',
  more: (n, x, than) => `${than} வரை ஆனதை விட ${rupees(n)} ${more(x)}.`,
  moved: (name, form, n, r) => `${form ?? `${name}-ல்`} ${rupees(n)} ${more(r.more)}: ${often(r)}.`,
  alsoMoved: (name, form, n, x) => `${form ?? `${name}-ல்`} ${rupees(n)} ${more(x)}.`,
  often,
  spread: 'இதற்கு ஒரே காரணம் இல்லை, நிறைய சின்ன மாற்றங்கள்.',
  notSeen: (month) => `${month} மாதம் எதுவும் எனக்குத் தெரியவில்லை, அதனால் இரண்டையும் ஒப்பிட முடியாது.`,
  partSeen: (month, from) => (from ? `${month} மாதம் ${from} முதல் மட்டுமே தெரியும், அதனால் இரண்டையும் ஒப்பிட முடியாது.` : `${month} மாதம் முழுவதும் தெரியவில்லை, அதனால் இரண்டையும் ஒப்பிட முடியாது.`),
  noTime: 'சில பேமெண்ட்டுக்கு நேரம் தெரியவில்லை, அதனால் இரண்டையும் சரியாக ஒப்பிட முடியாது.',
  abroad: 'சில கார்டு பேமெண்ட்கள் வேறு நாட்டுப் பணத்தில் உள்ளன, அதனால் இரண்டையும் சரியாக ஒப்பிட முடியாது.',
  most: (to, percent) => `அதிகம் செலவானது ${to}, மொத்தத்தில் ${percent}%.`,
  mostAt: (when, percent) => `பெரும்பகுதி ${when} போனது, மொத்தத்தில் ${percent}%.`,
  biggestAt: (when, percent) => `அதிகம் ${when} போனது, மொத்தத்தில் ${percent}%.`,
  overHalf: (to, n, count) => `பாதிக்கு மேல் ${to}: ${rupees(n)}, ${count}.`,
  allOf: (name, count) => `எல்லாமே ${name}, ${count}.`,
  knownFrom: (date) => `எனக்குத் தெரிந்த முதல் பேமெண்ட் ${date} அன்று.`,
  largest: (name, n, date) => `மிகப் பெரியது ${name}, ${rupees(n)}, ${date}.`,
  latest: (name, n, date) => `கடைசி பேமெண்ட் ${name}, ${rupees(n)}, ${date}.`,
  shares: ['கிட்டத்தட்ட முழுவதும்', 'பாதிக்கு மேல்', 'சுமார் பாதி', 'சுமார் மூன்றில் ஒரு பங்கு', 'சுமார் கால் பங்கு'],
  each: (on, when) => join(when, on, 'ஒரு பேமெண்ட்டின் சராசரி'),
  eachNote: (n, all) => `${n === 1 ? 'ஒரு பேமெண்ட்' : `${n} பேமெண்ட்`}, மொத்தம் ${rupees(all)}.`,
  topOf: (n, latest, on, when) => join(when, on, latest ? 'கடைசி' : 'பெரிய', n === 1 ? 'பேமெண்ட்டில்' : `${n} பேமெண்ட்டில்`),
  usualMonth: (on) => join('வழக்கமான மாதத்தில்', on, 'ஆகும் செலவு'),
  monthNote: (month, n, now, so) => `அதிகம் ${month}, ${rupees(n)}. ${now} இதுவரை ${rupees(so)}.`,
  heading: (on, till) => join(till, 'வரை', on, 'ஆகக்கூடிய செலவு'),
  range: (low, high, months) => (low === high ? `${months === 1 ? 'போன மாதம்' : `கடந்த ${months} மாதம்`} இதே நாட்களை வைத்து.` : `${rupees(low)} முதல் ${rupees(high)} வரை, கடந்த ${months} மாதம் இதே நாட்களை வைத்து.`),
  stillDue: (n) => `வழக்கமான பேமெண்ட் ${rupees(n)} இன்னும் போக வேண்டும், அது இதில் இல்லை.`,
  early: 'ஒரு முழு மாதம் பார்த்த பிறகுதான், இந்த மாதம் எப்படி முடியும் என்று சொல்ல முடியும்.',
  regular: 'வழக்கமான மாதத்தில் தானாகப் போகும் பேமெண்ட்', plans: 'வழக்கமான மாதத்தில் சப்ஸ்கிரிப்ஷனுக்கு', nonePlans: 'சப்ஸ்கிரிப்ஷன் எதுவும் தெரியவில்லை.',
  nextCharge: (n, name, amount, date) => `${n === 1 ? 'ஒரு பேமெண்ட்' : `${n} பேமெண்ட்`}. அடுத்தது ${name}, ${rupees(amount)}, ${date}.`,
  noneRegular: 'மாதா மாதம் வருவதாக எதுவும் தெரியவில்லை.',
  odd: (n) => (n ? 'கவனிக்க வேண்டிய பேமெண்ட்' : 'வித்தியாசமான பேமெண்ட்'),
  noOdd: 'இரண்டு முறை போனது, விலை கூடியது, கட்டணம், மிகப் பெரிய தொகை என்று எதுவும் தெரியவில்லை.',
  odds: {
    double: (name, n, date) => `${name}: ${date} அன்று ${rupees(n)} இரண்டு முறை போயிருக்கலாம்.`,
    price_up: (name, n, _, was) => `${name} ${rupees(was)}-லிருந்து ${rupees(n)} ஆனது.`,
    fees: (name, n, date) => `${name}: ${rupees(n)} கட்டணம், ${date}.`,
    unusual: (name, n, date, was) => `${name}: ${date} அன்று ${rupees(n)}. வழக்கமாகச் சுமார் ${rupees(was)}.`,
    first_large: (name, n, date) => `${name} புதியது, ${rupees(n)}, ${date}.`,
  },
  say: {
    total: (n, count) => `${n}, ${count} பேமெண்ட்டில்.`,
    than: (n, x) => `போன மாதம் இதே நாள் வரை ஆனதை விட ${n} ${more(x)}.`,
    aboutSame: 'போன மாதம் இதே நாள் வரையும் கிட்டத்தட்ட இதே அளவுதான்.',
    inAll: (n) => `மொத்தம் ${n}.`,
    because: (x, kind, how) => `${more(x)}. முக்கியக் காரணம் ${kind}: ${how}.`,
    spread: (x) => `${more(x)}, ஆனால் ஒரே காரணம் இல்லை, நிறைய சின்ன மாற்றங்கள்.`,
    difference: (n, x) => `மொத்தத்தில் ${n} ${more(x)}.`,
    first: (n, x) => `முதலாவது ${n} ${more(x)}.`,
    by: (n) => `வித்தியாசம் ${n}.`,
    alike: 'இரண்டும் கிட்டத்தட்ட சமம்.',
    count: (n) => `${n} பேமெண்ட்`,
    most: (to, share) => `அதிகம் செலவானது ${to}${share ? `, ${share}` : ''}.`,
    onePlace: (share) => (share ? `ஒரே இடத்தில் அதிகம் போனது, ${share}.` : 'நிறைய இடங்களில் கொஞ்சம் கொஞ்சமாகப் போனது.'),
    overHalf: (to) => `பாதிக்கு மேல் ${to}.`,
    at: (when, share) => `அதிகம் ${when} போனது${share ? `, ${share}` : ''}.`,
    largest: (n) => `அதில் பெரியது ${n}.`,
  },
};
