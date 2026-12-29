import type { pictureCopy as Copy, pictureHours as Hours } from '../pictures.ts';
import { rupees } from '../../core/format.ts';
import { within } from './forms.ts';

export const pictureHours: (typeof Hours)['en-IN'] = { morning: 'காலை', afternoon: 'மதியம்', evening: 'மாலை', night: 'இரவு', no_time: 'நேரம் தெரியாத பேமெண்ட்' };

const most = (what: string, times: boolean) => `${what}: அதிக ${times ? 'பேமெண்ட்' : 'செலவு'}`;

export const pictureCopy: (typeof Copy)['en-IN'] = {
  below: (month, since) => (since ? `${since} முதல் ${month} மாதத்தை விடக் குறைவு` : `மாதம் முழுக்க ${month} மாதத்தை விடக் குறைவு`),
  above: (month, since) => (since ? `${since} முதல் ${month} மாதத்தை விட அதிகம்` : `மாதம் முழுக்க ${month} மாதத்தை விட அதிகம்`),
  near: (month) => `கிட்டத்தட்ட ${month} மாதம் போலவே`,
  ahead: (n, date) => `${date} வரை இன்னும் சுமார் ${rupees(n)}`, about: (n) => `சுமார் ${rupees(n)}`,
  topDay: (day, _on, times) => most(day, times),
  topWeekday: (day, times) => most(day, times),
  topHour: (part, times) => most(pictureHours[part], times),
  topMonth: (month, times) => most(month, times),
  already: (month) => `${month} ஏற்கனவே எல்லாவற்றையும் விட அதிகம்`,
  usual: (n) => `வழக்கமாக ${rupees(n)}`,
  cut: 'இடத்துக்கேற்ப உயரத்தைக் குறைத்துக் காட்டியுள்ளோம்',
  most: (name, half) => (half ? `பாதிக்கு மேல் ${name}` : `அதிகம் ${name}`),
  reason: (name) => `பெரிய மாற்றம் ${name}`,
  times: (name, n) => `${name} ${n === 2 ? 'இரண்டு' : n} மடங்கு`,
  higher: (name) => `${name} அதிகம்`, alike: 'கிட்டத்தட்ட சமம்', only: (name) => `${name} மட்டும்`,
  leaves: (n, date) => `${within(date)} ${rupees(n)} போகும்`, allLeaves: (date) => `${within(date)} முழுவதும் போகும்`,
  left: (p) => (p ? `${p}% மீதி` : 'எதுவும் மீதி இல்லை'), free: (p) => `அதில் ${p}% சேமிக்கலாம்`, saved: (p) => `${p}% சேர்ந்தது`,
  goes: (from, to) => `${from}%-லிருந்து ${to}% ஆகும்`, over: (p) => `பட்ஜெட்டை விட ${p}% அதிகம்`,
  plan: {
    now: 'இப்போது', after: 'பிறகு', short: (n) => `${rupees(n)} பற்றாக்குறை`,
    room: 'இதற்கு இடம் உள்ளது', all: 'மீதி முழுவதும் இதற்கே போகும்', over: 'பட்ஜெட்டில் உள்ள மீதியை விட அதிகம்',
    from: (from) => `${from.budgetOf}டிலிருந்து எடுக்கலாம்`,
  },
  stays: (p) => `சம்பளத்தில் ${p}% மீதி`, overPay: 'சம்பளத்தை விட அதிகம்',
};
