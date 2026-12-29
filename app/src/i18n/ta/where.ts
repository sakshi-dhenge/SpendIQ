import type { whereCopy as Copy } from '../where.ts';
import { rupees } from '../../core/format.ts';

const ORDERS = ['food_app', 'quick', 'online'];

export const whereCopy: (typeof Copy)['en-IN'] = {
  title: 'பணம் எங்கே போனது',
  all: 'எல்லா இடங்களையும் பார்க்க',
  rest: 'மற்ற எல்லாம்',
  none: 'இந்த மாதம் இன்னும் செலவு இல்லை',
  spentIn: (month) => `${month} மாதச் செலவு`,
  times: (kind, n) => `${n} ${ORDERS.includes(kind) ? 'ஆர்டர்' : kind === 'cab' ? 'ரைடு' : 'பேமெண்ட்'}`,
  most: (name, total, times) => `கடைகளிலும் ஆப்களிலும் அதிகம் போனது ${name}: ${rupees(total)}, ${times}.`,
  line: (name, total, times) => `${name} ${rupees(total)}, ${times}`,
  loose: { health: 'ஹெல்த்', fun: 'சினிமா, பொழுதுபோக்கு', bills: 'பில்கள்', people: 'நபர்கள்', cash: 'கேஷ்', local: 'மற்ற கடைகள்', unsorted: 'இன்னும் பிரிக்கவில்லை' },
  tag: {
    food_app: 'ஆப்', eating_out: 'ஹோட்டல்', quick: 'டெலிவரி', grocery: 'கடை', online: 'ஆன்லைன்', store: 'கடை', cab: 'ரைடு', travel: 'பயணம்', fuel: 'பெட்ரோல், டீசல்', health: '', fun: '', subscription: 'சப்ஸ்கிரிப்ஷன்',
    bills: 'பில்', loan: 'திருப்பிச் செலுத்தியது', insurance: 'பிரீமியம்', invest: 'முதலீடு', person: '', cash: '', local: '',
  },
  outside: (n) => `இதில் ${rupees(n)} உங்கள் பட்ஜெட்களுக்கு வெளியே.`,
  move: { to: (name) => `${name} எங்கே சேரட்டும்`, none: 'பட்ஜெட் இல்லை', done: (name, to) => (to ? `${name} இப்போது ${to} பட்ஜெட்டில், அடுத்த முறையும் அங்கேயே சேரும்.` : `${name} இப்போது எந்த பட்ஜெட்டிலும் இல்லை.`), hint: 'ஒன்றைத் தட்டி அது என்ன என்று சொல்லுங்கள், நினைவில் வைத்துக்கொள்கிறேன்.', ai: 'AI பிரித்தது' },
  sheet: { other: 'மற்றவை', none: 'பட்ஜெட் இல்லை', invest: 'முதலீடு', loan: 'லோன்', insurance: 'இன்சூரன்ஸ்', once: (to) => `இது மட்டும் இப்போது ${to} பட்ஜெட்டில்.`, earlier: (n) => `முன்பு இன்னும் ${n}`, split: 'மற்றவர்களோடு பிரிக்க', less: 'ஒருவரைக் குறைக்க', more: 'ஒருவரைச் சேர்க்க' },
  apartTitle: 'தனியாக வைத்தவை',
  apartNote: 'இந்த பேமெண்ட்களைச் செலவில் சேர்க்கவில்லை.',
  apart: { goal: 'இலக்குக்குக் கட்டியது', invest: 'முதலீடு', loan: 'EMI, லோன்', insurance: 'இன்சூரன்ஸ்', subscription: 'வழக்கமான பேமெண்ட்' },
  paidFor: { invest: (when) => `முதலீடு, ${when}`, loan: (when) => `EMI, லோனுக்குக் கட்டியது, ${when}`, insurance: (when) => `இன்சூரன்ஸுக்குக் கட்டியது, ${when}` },
  included: 'செலவுக் கணக்கில் உள்ளது',
  manage: 'அடுத்து வரும் பேமெண்ட் பார்க்க',
  back: (n) => `${rupees(n)} திரும்ப வந்தது`,
  at: (place, when) => `${place} செலவு, ${when}`,
};
