import type { waysCopy as Copy } from '../ways.ts';
import { rupees } from '../../core/format.ts';

const THING: Partial<Record<string, string>> = { food_app: 'ஃபுட் ஆர்டர்', eating_out: 'வெளிச் சாப்பாடு', cab: 'கேப் ரைடு', online: 'ஆன்லைன் ஆர்டர்', store: 'கடை ஷாப்பிங்' };

export const waysCopy: (typeof Copy)['en-IN'] = {
  title: 'சேமிக்க வழிகள்',
  keep: 'மாதம் மிச்சமாகக்கூடியது',
  sooner: (goal, days) => `அப்படி ஒவ்வொரு மாதமும் ${goal} ${days === 1 ? 'ஒரு நாள்' : `${days} நாள்`} முன்னதாக வரும்.`,
  then: 'அடுத்தது', also: 'இவற்றையும் பார்க்கலாம்',
  less: (of, n, week) => `${week ? 'வாரம்' : 'மாதம்'} ${n === 1 ? 'ஒரு' : 'இரண்டு'} ${THING[of] ?? 'செலவு'} குறைக்கலாம்`,
  seen: (month, count, each) => `${month} மாதம் ${count} முறை, ஒவ்வொன்றும் சுமார் ${rupees(each)}`,
  seenFees: (month, count, all, fees) => `${month} மாதம் ${count} முறை, ${rupees(all)}. அதில் சுமார் ${rupees(fees)} பிளாட்ஃபார்ம் கட்டணம்.`,
  card: (name, places, month, missed) => ({ title: `${places.length ? `${places.join(', ')}-ல்` : 'ஆன்லைனில்'} ${name} பயன்படுத்தலாம்`, why: `${month} மாதம் ${rupees(missed)} வேறு வழியில் கட்டியது.` }),
  cabs: (month, count, each, fare) => ({ title: 'இரண்டு முறை கேப்புக்குப் பதில் மெட்ரோ', why: `${month} மாதம் ${count} முறை, ஒவ்வொன்றும் சுமார் ${rupees(each)}. மெட்ரோ சுமார் ${rupees(fare)}.` }),
  twice: (job, names, all, least) => ({ title: `ஒரு ${{ music: 'மியூசிக்', video: 'ஸ்ட்ரீமிங்', storage: 'ஸ்டோரேஜ்', ai: 'AI' }[job]} பிளான் போதும்`, why: `${names}, மொத்தம் மாதம் ${rupees(all)}. ${least} நிறுத்தினால் இவ்வளவு மிச்சமாகும்.` }),
  plan: (name, when) => ({ title: `${name} நிறுத்தலாம்`, why: `அடுத்த ரின்யூ ${when}. இனி பயன்படுத்தவில்லை என்றால் மட்டும்.` }),
  lower: (w, n) => `${w.budgetOf}டை ${rupees(n)} குறைக்க`,
  lowered: (w, limit) => `${w.budget} இப்போது மாதம் ${rupees(limit)}`,
  see: 'பார்க்க', plans: 'இரண்டையும் பார்க்க', theCard: 'கார்டைப் பார்க்க',
  later: 'இப்போது வேண்டாம்', laterSaid: 'சரி, இந்த மாதம் இல்லை',
  none: { title: 'இன்னும் குறிப்பாக எதுவும் தெரியவில்லை', note: 'மாதம் போகப் போக, உங்கள் ஆர்டர், ரைடு, பிளான்களைப் பார்க்கிறேன்.' },
  now: (n) => `அதோடு, பேங்க்கில் ${rupees(n)} கூடுதலாக உள்ளது, அதை இன்றே சேமிக்கலாம்.`,
  home: (n) => `மாதம் ${rupees(n)} மிச்சப்படுத்தலாம்`,
  homeNote: (first, more) => (more ? `${first}, இன்னும் ${more}` : first),
  go: 'வழிகளைப் பார்க்க', choose: 'தொடங்க, ஒன்றைத் தேர்வு செய்யுங்கள்',
  start: { title: 'சேமிக்க எந்த வழியில் தொடங்கலாம்?', note: 'சாணக்யாவோடு பேசிப் பார்க்க' },
};
