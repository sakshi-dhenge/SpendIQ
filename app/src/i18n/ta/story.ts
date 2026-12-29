import type { storyCopy as Copy } from '../story.ts';
import { rupees } from '../../core/format.ts';

export const storyCopy: (typeof Copy)['en-IN'] = {
  row: (month) => `உங்கள் ${month}, 30 நொடியில்`,
  rowNote: 'உங்கள் பேமெண்ட்களை வைத்து சாணக்யா சொல்கிறார்',
  nudge: (month) => ({ title: `உங்கள் ${month}, 30 நொடியில்`, body: 'உங்கள் பேமெண்ட்களை வைத்து சாணக்யா குரலில் சொல்கிறார்.' }),
  all: (month, count, amount, soFar) => (soFar ? `${month} மாதம் இதுவரை ${count} பேமெண்ட், மொத்தம் ${rupees(amount)}.` : `${month} மாதம் ${count} பேமெண்ட், மொத்தம் ${rupees(amount)}.`),
  where: (first, amount, then, most, monthly) => `${most ? `அதிகம் போனது ${first}` : `பெயர் தெரிந்தவற்றில் அதிகம் போனது ${first}`}, ${rupees(amount)}.${then.length ? ` அடுத்தது ${then.join(', ')}.` : ''}${monthly ? ` மாதா மாதம் போகும் ${rupees(monthly)} இதில் சேரவில்லை.` : ''}`,
  changed: (by, more, before, sameDay) => `இது ${before} மாதம்${sameDay ? ' இதே நாள் வரை' : ''} ஆனதை விட ${rupees(by)} ${more ? 'அதிகம்' : 'குறைவு'}.`,
  reason: (name, by, more) => `${name} மட்டும் ${rupees(by)} ${more ? 'அதிகம்' : 'குறைவு'}.`,
  reasonGone: (name, by, month) => `அதில் ${rupees(by)} ${name}, ${month ? `${month} மாதம்` : 'இந்த முறை'} அங்கே செலவு இல்லை.`,
  reasonNew: (name, by, before) => `அதில் ${rupees(by)} ${name}, ${before} மாதம் அது இல்லை.`,
  monthly: 'மாதா மாதம்',
  short: { people: 'நபர்கள்', bills: 'பில்', health: 'ஹெல்த்', fun: 'பொழுதுபோக்கு', cash: 'கேஷ்', local: 'பக்கத்துக் கடை' },
  wentBack: (name, count, amount) => `${name}: ${count} முறை, மொத்தம் ${rupees(amount)}.`,
  next: (month, what, keeps) => `${month} மாதத்துக்கு ஒரு யோசனை: ${what}. மாதம் ${rupees(keeps)} மிச்சமாகும்.`,
  nextGoal: (month, what, keeps, goal, days) => `${month} மாதத்துக்கு ஒரு யோசனை: ${what}. மாதம் ${rupees(keeps)} மிச்சமாகும், ${goal} ${days === 1 ? 'ஒரு நாள்' : `${days} நாள்`} முன்னதாக முடியும்.`,
  stop: '.',
  kept: 'மிச்சம்',
  days: (till, month) => `${month} 1–${till}`,
  ask: 'சாணக்யாவிடம் கேட்க',
  plan: (month) => ({ label: `${month} பிளான் செய்ய`, ask: `${month} மாதத்தை எனக்காக பிளான் செய்யுங்கள்` }),
  question: (what) => `அடுத்த மாதம் இதை எப்படித் தொடங்குவது: ${what}?`,
  close: 'மூட',
  sound: (on) => (on ? 'குரலை ஆஃப் செய்ய' : 'குரலை ஆன் செய்ய'),
  part: (n, of) => `பகுதி ${n} / ${of}`,
  hint: 'அடுத்த பகுதிக்கு வலது பக்கமும், முந்தையதுக்கு இடது பக்கமும் தட்டுங்கள். நிறுத்தி வைக்க, அழுத்திப் பிடியுங்கள்.',
};
