import type { About, whatIfCopy as Copy } from '../whatIf.ts';
import { rupees } from '../../core/format.ts';

const list = (names: string[]) => names.join(', ');
const label = (a: About): string => (a.is === 'orders' ? 'ஆர்டர்' : a.is === 'cabs' ? 'கேப்' : a.is === 'names' ? list(a.names) : a.name);

export const whatIfCopy: (typeof Copy)['en-IN'] = {
  title: 'மாதம் மிச்சம்',
  list,
  lead: (a, how) => {
    if (typeof how === 'object') return a.is === 'orders' ? `${how.fewer} ஆர்டர் குறைத்தால்` : a.is === 'cabs' ? `${how.fewer} கேப் குறைத்தால்` : a.is === 'names' ? `${list(a.names)}: ${how.fewer} பேமெண்ட் குறைத்தால்` : `${a.on} ${how.fewer} பேமெண்ட் குறைத்தால்`;
    if (a.is === 'orders') return how === 'half' ? 'ஆர்டரைப் பாதியாகக் குறைத்தால்' : 'ஃபுட் டெலிவரி இல்லாமல் இருந்தால்';
    if (a.is === 'cabs') return how === 'half' ? 'கேப் பயணங்களைப் பாதியாகக் குறைத்தால்' : 'கேப் இல்லாமல் இருந்தால்';
    if (a.is === 'names') return how === 'half' ? `${list(a.names)} செலவைப் பாதியாகக் குறைத்தால்` : `${list(a.names)} நிறுத்தினால்`;
    return how === 'half' ? `${a.on} ஆகும் செலவைப் பாதியாகக் குறைத்தால்` : `${a.on} செலவே செய்யாவிட்டால்`;
  },
  label,
  keeps: (lead, n) => `${lead} மாதம் ${n} மிச்சமாகும்`,
  none: (name, date) => `எதையும் தவிர்க்காவிட்டால் எதுவும் மாறாது${name ? `: ${name} தேதி அதேதான், ${date}` : ''}.`,
  more: (n) => `மாதம் ${n} கூடுதல்`,
  goal: (name, sooner, date) => `. அதனால் ${name} ${sooner} முன்னதாக, ${date} அன்று முடியும்.`,
  moreGoal: (name, sooner, date) => ` என்றால் ${name} ${sooner} முன்னதாக, ${date} அன்று முடியும்.`,
  same: (name, date) => `. ${name} தேதி அதேதான், ${date}: மாற்றம் ஒரு நாளுக்கும் குறைவு.`,
  short: (n) => `. வழக்கமான மாதத்தில் சம்பளத்தை விட ${rupees(n)} அதிகம் செலவாகிறது, அதனால் இது முதலில் அங்கே போகும்.`,
  year: (n) => `, வருடத்துக்கு ${rupees(n)}.`,
  moreYear: (n) => ` என்றால் வருடத்துக்கு ${rupees(n)}.`,
  span: (days) => (days >= 14 ? `${Math.round(days / 7)} வாரம்` : days === 1 ? 'ஒரு நாள்' : `${days} நாள்`),
  basis: (months, usual) => (!months ? 'இந்த மாதம் இதுவரை ஆனதை வைத்து.' : months === 1 ? (usual ? `போன மாதம் ${rupees(usual)} செலவு.` : 'போன மாதம் ஆன அளவு.') : `கடந்த ${months} மாதச் சராசரி${usual ? ` ${rupees(usual)}` : ''}.`),
  card: {
    aMonth: 'மாதம் மிச்சம்', moreAMonth: 'மாதம் கூடுதல்', count: (month, out, all) => `${month}: ${all}-ல் ${out} தவிர்த்தது.`, hint: 'மாற்ற, ஒன்றைத் தட்டுங்கள்.',
    kept: 'மிச்சம்', today: 'இன்று', was: (date) => `முன்பு ${date}`, sooner: (span) => `${span} முன்னதாக`, sameDay: 'அதே நாள்',
    short: 'வழக்கமான மாதப் பற்றாக்குறை', shortNote: 'மிச்சமாவது முதலில் இங்கே போகும்.', year: 'ஒரு வருடத்தில்',
    payment: (n, out) => `${rupees(n)}, ${out ? 'தவிர்த்தது' : 'கட்டியது'}`,
    do: (month) => `${month} மாதம் இதைச் செய்ய`, sets: (w, n, usual) => `${w.budget} ${rupees(n)}: வழக்கமான ${rupees(usual)}-ல் மிச்சமாவதைக் கழித்து`,
    set: (w, n, date) => `${date} முதல் ${w.budget} ${rupees(n)}`,
  },
};
