import type { feeWords as Fees, insightCopy as Copy } from '../insights.ts';
import { rupees } from '../../core/format.ts';
import { date as dated, feeFor, words } from '../insights.ts';
import { within } from './forms.ts';

const TA = 'ta-IN';
const date = (day: string) => dated(day, TA);
const times = (n: number) => (n === 1 ? 'ஒருமுறை' : n === 2 ? 'இரண்டு முறை' : `${n} முறை`);

export const feeWords: (typeof Fees)['en-IN'] = {
  bounced: 'பவுன்ஸ் ஆன பேமெண்ட்டுக்கு', late: 'தாமதமாகக் கட்டியதற்கு', balance: 'பேலன்ஸ் குறைந்ததற்கு', sms: 'SMS அலர்ட்டுக்கு', limit: 'லிமிட்டைத் தாண்டியதற்கு', foreign: 'வெளிநாட்டுப் பணத்தில் கட்டியதற்கு', interest: 'வட்டி', cash: 'கேஷ் எடுத்ததற்கு', card: 'கார்டு கட்டணம்',
};

export const insightCopy: (typeof Copy)['en-IN'] = {
  double: (f) => ({ title: `${f.place}: இரண்டு முறை கட்டியதா?`, note: `${date(f.on)} அன்று ${f.minutes === 1 ? 'ஒரு நிமிட' : `${f.minutes} நிமிட`} இடைவெளியில் ${rupees(f.amount)} வீதம் இரண்டு முறை. ஒன்று தவறாக இருந்தால், திரும்பக் கேளுங்கள்.`, action: 'பேமெண்ட்டைப் பார்க்க' }),
  short: (f) => ({ title: `${within(date(f.by))} இன்னும் ${rupees(f.need)} தேவை`, note: `அதற்குள் ${f.bank || 'பேங்க்'}-லிருந்து ${rupees(f.leaves)} போகும், அங்கே இப்போது ${rupees(f.has)} உள்ளது.`, action: 'என்ன போகும் என்று பார்க்க' }),
  part_paid: (f) => ({ title: `கார்டு பில்லில் ${rupees(f.left)} மீதி`, note: `${f.card}, கட்ட வேண்டிய நாள் ${date(f.due)}${f.late ? ' முடிந்துவிட்டது' : ''}. அடுத்த பில் வரை விட்டால், சுமார் ${rupees(f.interest)} வட்டி சேரும்.`, action: 'கார்டைப் பார்க்க' }),
  fees: (f) => ({ title: `பேங்க் கட்டணமாக ${rupees(f.all)} போனது`, note: `${f.count === 1 ? `${feeFor(f.name, TA)}, ${date(f.on)}.` : `சமீபத்தில் ${f.count} கட்டணம். பெரியது ${rupees(f.most)}, ${feeFor(f.name, TA)}.`} இதைத் திருப்பித் தருமாறு பேங்க்கிடம் கேட்கலாம்.`, action: 'பேமெண்ட்டைப் பார்க்க' }),
  twice: (f) => ({ title: `ஒரே நேரத்தில் ${f.count === 2 ? 'இரண்டு' : f.count} ${{ music: 'மியூசிக்', video: 'ஸ்ட்ரீமிங்', storage: 'ஸ்டோரேஜ்', ai: 'AI' }[f.job]} பிளான்`, note: `${f.names}: மாதம் ${rupees(f.all)}. ${f.least} இல்லாவிட்டால் அதில் ${rupees(f.saves)} மிச்சமாகும்.`, action: 'வழக்கமான பேமெண்ட் பார்க்க' }),
  price_up: (f) => ({ title: `${f.name} ${rupees(f.more)} கூடியது`, note: `முன்பு ${rupees(f.was)}, இப்போது ${rupees(f.now)}. வருடத்துக்கு ${rupees(f.year)} அதிகம்.`, action: 'வழக்கமான பேமெண்ட் பார்க்க' }),
  orders: (f) => ({ title: `இந்த மாதம் ${f.count} ஃபுட் ஆர்டர்`, note: `மொத்தம் ${rupees(f.all)}, ஒவ்வொன்றும் சுமார் ${rupees(f.each)}. அடுத்த மாதம் இரண்டு குறைத்தால் சுமார் ${rupees(f.saves)} மிச்சமாகும்.`, action: 'சாப்பாட்டைப் பார்க்க' }),
  visits: (f) => ({ title: `${f.app}: ${times(f.opened)} திறந்தது, ${f.paid ? `${times(f.paid)} கட்டியது` : 'பேமெண்ட் இல்லை'}`, note: 'கடந்த 7 நாளில், எனக்குத் தெரியும் பேமெண்ட்களிலிருந்து.', action: 'பேமெண்ட்களைப் பார்க்க' }),
  baskets: (f) => ({ title: `${f.count} சின்ன மளிகை டெலிவரி`, note: `இந்த மாதம் ஒவ்வொன்றும் சுமார் ${rupees(f.each)}. ஒவ்வொன்றுக்கும் தனிக் கட்டணம் இருக்கலாம், ஒரே ஆர்டராகப் போட்டால் ஒருமுறைதான்.`, action: 'மளிகையைப் பார்க்க' }),
  cabs: (f) => ({ title: `${f.count} கேப் ரைடு, ${rupees(f.all)}`, note: `ஒரு ரைடு சுமார் ${rupees(f.each)}, உங்கள் மெட்ரோ பயணம் சுமார் ${rupees(f.fare)}. இரண்டை மாற்றினால் ${rupees(f.keeps)} மிச்சமாகும்.`, action: 'பயணத்தைப் பார்க்க' }),
  big_one: (f) => ({ title: `ஒரே பேமெண்ட்டில் ${words(TA, f).budget} தாண்டியது`, note: `${f.place}, ${rupees(f.amount)}. ${f.without ? `அது இல்லாவிட்டால் இன்னும் ${rupees(f.without)} மீதி இருந்திருக்கும்.` : 'அது இல்லாவிட்டால் சரியாக பட்ஜெட்டுக்குள் இருந்திருக்கும்.'}`, action: 'பட்ஜெட்டைப் பார்க்க' }),
  month: (f) => ({ title: `${words(TA, f).on} வழக்கத்தை விட ${rupees(f.by)} ${f.way === 'less' ? 'குறைவு' : 'அதிகம்'}`, note: `இதுவரை ${f.spent ? rupees(f.spent) : 'எதுவும் இல்லை'}. கடந்த இரண்டு மாதங்களில் இந்த நாளுக்குள் சுமார் ${rupees(f.usual)}.`, action: 'பட்ஜெட்டைப் பார்க்க' }),
  free: (f) => ({ title: `${f.goal} இலக்குக்கு இப்போது ${rupees(f.amount)} போடலாம்`, note: `${f.all ? 'இலக்குக்கு இன்னும் தேவை இவ்வளவுதான்' : f.days === 1 ? 'ஒரு நாள் முன்னதாக முடியும்' : `${f.days} நாள் முன்னதாக முடியும்`}${f.of > f.amount ? `. மொத்தம் ${rupees(f.of)} சேமிக்கலாம், அதில் இது ஒரு பகுதி` : ''}. கார்டு, ரின்யூ, பட்ஜெட்டுக்கான பணம் ஏற்கனவே தனியாக உள்ளது.`, action: 'எப்படி என்று பார்க்க' }),
  ahead: (f) => ({ title: `${f.goal} ${f.days} நாள் முன்னதாக உள்ளது`, note: `தவிர்த்தது, கூடுதலாகப் போட்டது சேர்த்து, பிளானை விட ${rupees(f.extra)} அதிகம். இப்போது அநேகமாக ${date(f.by)} அன்று முடியும்.`, action: 'இலக்கைப் பார்க்க' }),
  refund: (f) => ({ title: `${f.place}: ${rupees(f.amount)} திரும்ப வந்தது`, note: f.budget ? `அது மீண்டும் ${words(TA, f).budgetOf}டில் உள்ளது.` : 'அது இனி செலவாகக் கணக்காகாது.', action: 'பேமெண்ட்டைப் பார்க்க' }),
};
