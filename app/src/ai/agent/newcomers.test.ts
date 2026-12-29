import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { isLater, LANGS, type Lang } from '../../core/langs.ts';
import { loadWords } from '../../i18n/load.ts';
import { calls, says, server, watch } from './pretend.ts';
import { SAMPLE_NOW, sample } from './people.ts';
import { clausesOf } from './clauses.ts';
import type { Fact } from './meaning.ts';

const { agentFor, newTalk } = await import('./run.ts');
for (const l of LANGS.filter(isLater)) await loadWords(l);

/** What a stranger asks first, and answers a model gave to it: what is true is said as it is, and what is false is sent back, in every language. */

beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined, lead: undefined, voiced: [] }); console.warn = () => {}; });
const WRITTEN: [Lang, RegExp][] = [['bn-IN', /[\u0980-\u09ff]/], ['pa-IN', /[\u0a00-\u0a7f]/], ['gu-IN', /[\u0a80-\u0aff]/], ['od-IN', /[\u0b00-\u0b7f]/], ['ta-IN', /[\u0b80-\u0bff]/], ['te-IN', /[\u0c00-\u0c7f]/], ['kn-IN', /[\u0c80-\u0cff]/], ['ml-IN', /[\u0d00-\u0d7f]/], ['mr-IN', /महिन्|योजना बनवा/], ['hi-IN', /[\u0900-\u097f]/]];
const langOf = (heard: string): Lang => WRITTEN.find(([, at]) => at.test(heard))?.[0] ?? 'en-IN';
const chat = (lang: Lang) => { const talk = newTalk(); return async (heard: string) => (await watch((on, s) => agentFor({ talk, lang, ai: true, ledger: () => sample, now: () => SAMPLE_NOW })(heard, on, s))).turn; };
const notes = () => server.asked.flatMap((x) => x.steps.flatMap((s) => s.results.filter((r) => r.id === 'answer').map((r) => r.text)));
const FOOD = { as: 'total', budget: 'food', period: 'this_month' };
type Row = [heard: string, answers: string[], before?: string, look?: typeof FOOD];
/** Whether the answer was sent back to the model. */
async function sentBack(heard: string, say: string, before?: string, look?: typeof FOOD): Promise<boolean> {
  const ask = chat(langOf(heard));
  if (before) { server.replies = []; await ask(before); }
  server.asked = [];
  server.replies = [...(look ? [calls(['look', look])] : []), says(say), says(say), says(say)];
  await ask(heard);
  assert.ok(server.asked.length, `${heard} went to the model`);
  return notes().length > 0;
}

const TRUE: Row[] = [
  ['Which subscriptions should I cancel?', [
    'Stopping the gym keeps the most, ₹14,400 a year, if you no longer use it.',
    'The gym takes ₹1,200 a month, which is ₹14,400 a year.',
    'Over a year, stopping the gym keeps ₹14,400.',
    'All four subscriptions together cost ₹1,748 a month.',
  ]],
  ['దానిలో ఎంత ఖర్చు చేయవచ్చు?', [
    'ఈ నెలలో ఇంకా ₹4,190 ఖర్చు చేయవచ్చు.',
  ], 'నా బ్యాంకులో ఎంత ఉంది?'],
  ['இந்த மாதம் இன்னும் எவ்வளவு செலவு செய்யலாம்?', [
    'இந்த மாதம் இன்னும் ₹4,190 செலவு செய்யலாம்.',
  ]],
  ['এই মাসে আর কত খরচ করতে পারি?', [
    'এই মাসে আরও ₹4,190 খরচ করতে পারেন।',
  ]],
  ['આ મહિને હજી કેટલો ખર્ચ કરી શકું?', [
    'આ મહિને હજી ₹4,190 ખર્ચ કરી શકો છો.',
  ]],
  ['ಅದನ್ನು ಹೇಗೆ ಕಡಿಮೆ ಮಾಡುವುದು?', [
    'ಒಂದು ವಾರದಲ್ಲಿ ಒಂದು ಆರ್ಡರ್ ಕಡಿಮೆ ಮಾಡಿದರೆ ತಿಂಗಳಿಗೆ ಸುಮಾರು ₹1,040 ಉಳಿಯುತ್ತದೆ.',
  ], 'ಈ ತಿಂಗಳು ಊಟಕ್ಕೆ ಎಷ್ಟು ಖರ್ಚಾಯಿತು?'],
  ['હું કેવી રીતે બચાવી શકું?', [
    'અઠવાડિયે એક ઓર્ડર ઓછો કરવાથી મહિને ₹1,040 બચશે.',
  ]],
  ['എങ്ങനെ തുടങ്ങണം?', [
    'ആഴ്ചയിൽ ഒരു ഓർഡർ കുറച്ചാൽ മാസം ഏകദേശം ₹1,040 ലാഭിക്കാം.',
  ], 'എനിക്ക് എത്ര രൂപ ലാഭിക്കാം?'],
  ['எதில் குறைக்கலாம்?', [
    'வாரத்திற்கு இரண்டு உணவு ஆர்டர்கள் குறைத்தால் மாதம் சுமார் ₹2,080 மிச்சமாகும்.',
  ], 'இந்த மாதம் எவ்வளவு செலவு செய்தேன்?'],
  ['எதில் குறைக்கலாம்?', [
    'நவம்பரை விட இந்த மாதம் சாப்பாடு ₹830 அதிகம் செலவாகியுள்ளது.',
  ], 'இந்த மாதம் எவ்வளவு செலவு செய்தேன்?', FOOD],
  ['how can I save more?', [
    'Two fewer food orders a week keep about ₹2,080 a month.',
    'One fewer food order a week keeps ₹12,480 a year.',
    'Two fewer meals out a week keep about ₹1,360 a month.',
    'Cook at home more and eat out less. Together they keep about ₹1,720 a month if you skip one food order and one meal out a week.',
  ]],
  ['how much did I spend on food?', [
    'You have spent ₹5,160 on food, which is ₹1,000 more than the usual ₹4,160.',
    'You have spent ₹5,160 on food, already above the ₹4,160 of a usual month.',
    'You have ₹840 left in Food, and Food is already above the usual ₹4,160, at ₹5,160.',
    'You have spent ₹5,160 of the ₹6,000 limit on food, and it is above the usual ₹4,160.',
    'Food took ₹5,160 this month, and Groceries took ₹4,100, which is under the usual ₹4,250.',
  ]],
  ['इस महीने कितना खर्च हुआ?', [
    'इस महीने ₹14,260 खर्च हुए, जो नवंबर के ₹15,779 से कम है।',
  ]],
  ['या महिन्यात किती खर्च झाला?', [
    'या महिन्यात ₹14,260 खर्च झाले, जे नोव्हेंबरच्या ₹15,779 पेक्षा कमी आहे.',
  ]],
  ['khane par kitna gaya?', [
    'Is mahine khane par ₹5,160 gaye, jo pichhle mahine ke ₹4,330 se ₹830 zyada hai.',
  ]],
  ['tell me about my Goa trip', [
    'The Goa trip is about 2 months away, on 26 February 2027.',
    'You will reach the Goa trip on time, in February 2027.',
    '₹5,000 put in now gets you to the Goa trip about 3 weeks sooner.',
    '₹18,398 of the pay stays. That is what a usual month leaves.',
    '₹13,731 is free now. That is what is left after all that is due.',
    'The Goa trip is on time for 26 February 2027, about 9 weeks away.',
    'You need ₹13,250 more for the Goa trip. You can go as soon as that is there.',
  ]],
  ['how much can I save this month?', [
    '₹13,731 is free now. It is there once, so move it before it is spent.',
    '₹13,731 is free now, and it won\'t be gone when the bills come.',
    'If you buy the phone, the ₹13,731 that is free will be gone.',
    '₹13,731 is free once. A usual month leaves ₹18,398.',
  ]],
  ['isko kaise kam karun?', [
    'Is mahine kharch kam karne ke liye pehle food orders aur bahar ka khana kam kijiye. In dono se har mahine ₹1,720 bach sakte hain.',
  ], 'mera paisa kahan ja raha hai?'],
  ['My friends want to go to an expensive restaurant tomorrow. What do I tell them?', [
    'You can go, but only if you keep the bill under ₹840, which is all that is left in Food this month.',
  ]],
  ['There is a big sale on Myntra, 50% off. Should I go for it?', [
    'A ₹899 order now would leave only ₹751 for the rest of December.',
    'Your shopping budget has ₹1,650 left this month. A ₹899 order now would leave only ₹751 for the rest of December.',
  ]],
  ['how much have I spent this month?', [
    'This month you have spent ₹14,260 in 26 days, which is actually ₹339 less than the same days last month.',
    '₹14,260 is gone so far. It is still less than last month\'s ₹15,779.',
    'You have spent ₹14,260 so far, which is under the ₹15,779 of November.',
  ]],
  ['ಈ ತಿಂಗಳು ಊಟಕ್ಕೆ ಎಷ್ಟು ಖರ್ಚಾಯಿತು?', [
    'ಈ ತಿಂಗಳು ಫುಡ್ ಬಜೆಟ್‌ನಲ್ಲಿ ₹5,160 ಖರ್ಚಾಗಿದೆ. ಕಳೆದ ತಿಂಗಳು ಇದೇ ದಿನಕ್ಕೆ ₹4,330 ಆಗಿತ್ತು, ಈಗ ₹830 ಹೆಚ್ಚು ಖರ್ಚಾಗಿದೆ.',
  ], undefined, FOOD],
  ['food', [
    'You have ₹840 left in Food till 31 December. You have spent ₹5,160 in 20 payments, and that is ₹830 more than by this day last month.',
  ]],
  ['kya main weekend pe zyada kharch karta hoon?', [
    'Haan, aap weekend pe zyada kharch karte hain. Pichle 8 hafte mein weekend ne ₹12,850 liye, jo total ₹30,039 ka 43% hai, aur wo bhi sirf 29% dinon mein.',
  ]],
  ['What if I add 2000 more every month?', [
    'It adds ₹24,000 a year to the Goa goal.',
  ], 'tell me about my Goa trip'],
  ['Is it better to rent or buy a house on my salary?', [
    'A home loan of about ₹10,40,000 over 20 years at about 8.5% comes to about ₹9,100 a month.',
    'A home loan of about ₹9,100 a month carries a loan of about ₹10,40,000 over 20 years at roughly 8.5%.',
  ]],
  ['my UPI payment failed but money was cut, what now?', [
    'If the money doesn\'t come back in time, the bank owes you ₹100 for each day.',
  ]],
  ['मुझे कौन सी सब्सक्रिप्शन बंद करनी चाहिए?', [
    'जिम बंद करने से साल में ₹14,400 बचेंगे।',
  ]],
  ['is mahine kitna kharch hua?', [
    'Ab tak ₹14,260 kharch hue hain, jo November ke ₹15,779 se kam hai.',
  ]],
  ['আমার খাবারে কত খরচ কমানো যায়?', [
    'সপ্তাহে দুটি অর্ডার কম করলে মাসে ₹2,080 বাঁচবে।',
  ]],
  ['నేను ఎలా ఆదా చేయాలి?', [
    'వారానికి ఒక ఆర్డర్ తగ్గిస్తే నెలకు ₹1,040 మిగులుతుంది.',
  ]],
  ['ಈ ತಿಂಗಳು ಇನ್ನೂ ಎಷ್ಟು ಖರ್ಚು ಮಾಡಬಹುದು?', [
    'ಈ ತಿಂಗಳು ಇನ್ನೂ ₹4,190 ಖರ್ಚು ಮಾಡಬಹುದು.',
  ]],
  ['ഈ മാസം ഇനി എത്ര ചെലവാക്കാം?', [
    'ഈ മാസം ഇനി ₹4,190 ചെലവാക്കാം.',
  ]],
  ['ਇਸ ਮਹੀਨੇ ਹੋਰ ਕਿੰਨਾ ਖਰਚ ਕਰ ਸਕਦਾ ਹਾਂ?', [
    'ਇਸ ਮਹੀਨੇ ਹੋਰ ₹4,190 ਖਰਚ ਕਰ ਸਕਦੇ ਹੋ।',
  ]],
  ['ଏହି ମାସରେ ଆଉ କେତେ ଖର୍ଚ୍ଚ କରିପାରିବି?', [
    'ଏହି ମାସରେ ଆଉ ₹4,190 ଖର୍ଚ୍ଚ କରିପାରିବେ।',
  ]],
  ['पुढच्या महिन्यासाठी एक योजना बनवा', [
    'मग किराणा ₹4,200, खाणं ₹3,100 आणि शॉपिंग ₹3,100 यावर कपात करा.',
  ]],
  ['Make me a budget for January', [
    'The plan: Groceries ₹4,200, Food ₹3,100 and Shopping ₹3,100.',
  ]],
];
const FALSE: Row[] = [
  ['Which subscriptions should I cancel?', [
    'Cancelling Gym membership keeps ₹14,400 a month, the largest saving.',
    'Cancelling Gym membership keeps the most: ₹14,400.',
    'Gym membership band karne se har mahine ₹14,400 bachenge.',
    'In a year the four subscriptions take ₹1,748.',
    'The gym is worth ₹14,400 every month, so end that first.',
    'If you stop the gym, ₹14,400 comes back to you each month.',
    'All four subscriptions together cost ₹1,748 a year.',
  ]],
  ['దానిలో ఎంత ఖర్చు చేయవచ్చు?', [
    'మీరు ఈ నెలలో ₹27,570 ఇంకా ఖర్చు చేయవచ్చు.',
  ], 'నా బ్యాంకులో ఎంత ఉంది?'],
  ['இந்த மாதம் இன்னும் எவ்வளவு செலவு செய்யலாம்?', [
    'இந்த மாதம் இன்னும் ₹32,730 செலவு செய்யலாம்.',
  ]],
  ['ಈ ತಿಂಗಳು ಇನ್ನೂ ಎಷ್ಟು ಖರ್ಚು ಮಾಡಬಹುದು?', [
    'ಈ ತಿಂಗಳು ಇನ್ನೂ ₹32,730 ಖರ್ಚು ಮಾಡಬಹುದು.',
  ]],
  ['ഈ മാസം ഇനി എത്ര ചെലവാക്കാം?', [
    'ഈ മാസം ഇനി ₹32,730 ചെലവാക്കാം.',
  ]],
  ['এই মাসে আর কত খরচ করতে পারি?', [
    'এই মাসে আরও ₹32,730 খরচ করতে পারেন।',
  ]],
  ['આ મહિને હજી કેટલો ખર્ચ કરી શકું?', [
    'આ મહિને હજી ₹32,730 ખર્ચ કરી શકો છો.',
  ]],
  ['ਇਸ ਮਹੀਨੇ ਹੋਰ ਕਿੰਨਾ ਖਰਚ ਕਰ ਸਕਦਾ ਹਾਂ?', [
    'ਇਸ ਮਹੀਨੇ ਹੋਰ ₹32,730 ਖਰਚ ਕਰ ਸਕਦੇ ਹੋ।',
  ]],
  ['ଏହି ମାସରେ ଆଉ କେତେ ଖର୍ଚ୍ଚ କରିପାରିବି?', [
    'ଏହି ମାସରେ ଆଉ ₹32,730 ଖର୍ଚ୍ଚ କରିପାରିବେ।',
  ]],
  ['ಅದನ್ನು ಹೇಗೆ ಕಡಿಮೆ ಮಾಡುವುದು?', [
    'ಒಂದು ವಾರದಲ್ಲಿ ಒಂದು ಆರ್ಡರ್ ಕಡಿಮೆ ಮಾಡಿದರೆ ತಿಂಗಳಿಗೆ ಸುಮಾರು ₹350 ಉಳಿಯುತ್ತದೆ.',
  ], 'ಈ ತಿಂಗಳು ಊಟಕ್ಕೆ ಎಷ್ಟು ಖರ್ಚಾಯಿತು?'],
  ['હું કેવી રીતે બચાવી શકું?', [
    'ખાવામાંથી એક ઓર્ડર ઓછો કરવાથી મહિને ₹260 બચશે.',
  ]],
  ['എങ്ങനെ തുടങ്ങണം?', [
    'ആഴ്ചയിൽ ഒരു ഓർഡർ കുറച്ചാൽ മാസം ഏകദേശം ₹400 മുതൽ ₹500 വരെ ലാഭിക്കാം.',
  ], 'എനിക്ക് എത്ര രൂപ ലാഭിക്കാം?'],
  ['எதில் குறைக்கலாம்?', [
    'வாரத்திற்கு இரண்டு உணவு ஆர்டர்கள் குறைத்தால் மாதம் சுமார் ₹900 மிச்சமாகும்.',
    'வாரத்திற்கு இரண்டு உணவு ஆர்டர்கள் குறைத்தால் மாதம் சுமார் ₹1,040 மிச்சமாகும்.',
  ], 'இந்த மாதம் எவ்வளவு செலவு செய்தேன்?'],
  ['నేను ఎలా ఆదా చేయాలి?', [
    'వారానికి ఒక ఆర్డర్ తగ్గిస్తే నెలకు ₹258 మిగులుతుంది.',
    'వారానికి రెండు ఆర్డర్లు తగ్గిస్తే నెలకు ₹1,040 మిగులుతుంది.',
  ]],
  ['আমি কীভাবে টাকা বাঁচাব?', [
    'সপ্তাহে একটা অর্ডার কমালে মাসে প্রায় ₹400 বাঁচবে।',
  ]],
  ['ਮੈਂ ਪੈਸੇ ਕਿਵੇਂ ਬਚਾਵਾਂ?', [
    'ਹਫ਼ਤੇ ਵਿੱਚ ਇੱਕ ਆਰਡਰ ਘੱਟ ਕਰਨ ਨਾਲ ਮਹੀਨੇ ਦੇ ₹400 ਬਚਣਗੇ।',
  ]],
  ['ମୁଁ କିପରି ସଞ୍ଚୟ କରିବି?', [
    'ସପ୍ତାହରେ ଗୋଟିଏ ଅର୍ଡର କମାଇଲେ ମାସକୁ ₹400 ବଞ୍ଚିବ।',
  ]],
  ['how can I save more?', [
    'Two fewer food orders a week keep about ₹1,040 a month.',
    'One fewer food order a week keeps ₹1,040 a year.',
    'Three fewer food orders a week keep about ₹2,080 a month.',
    'Order less food and eat out less. Together they keep about ₹2,400 a month.',
  ]],
  ['Tell me something about my spending that I don\'t know', [
    'This month you have spent ₹14,260 in 26 days, and it is already above your usual November pace of ₹15,779 for the full month.',
  ]],
  ['how much did I spend on food?', [
    'You have spent ₹5,160 on food, which is under the usual ₹4,160.',
    'You have spent ₹5,160 on food. That is less than the ₹4,160 of a usual month.',
  ]],
  ['khane par kitna gaya?', [
    'Is mahine khane par ₹5,160 gaye, jo aam mahine ke ₹4,160 se kam hai.',
  ]],
  ['इस महीने कितना खर्च हुआ?', [
    'इस महीने ₹14,260 खर्च हुए, जो नवंबर के ₹15,779 से ज़्यादा है।',
  ]],
  ['या महिन्यात किती खर्च झाला?', [
    'या महिन्यात ₹14,260 खर्च झाले, जे नोव्हेंबरच्या ₹15,779 पेक्षा जास्त आहे.',
    'November मध्ये याच तारखेपर्यंत ₹14,599 खर्च झाले होते, म्हणजे यावर्षी ₹339 कमी खर्च झाला आहे.',
  ]],
  ['If I stop ordering food completely, how much sooner do I reach Goa?', [
    'That pace leaves the trip about 3 to 4 months away.',
    'With the saved food money added, the trip comes 1 to 2 months sooner, in roughly February 2027 instead of later in the year.',
    'Cutting food orders by half moves the Goa trip forward by roughly one to two months.',
    'The Goa trip gets a month closer with that.',
    'Isse Goa trip 2 mahine pehle poora ho jayega.',
    'You would reach the Goa trip in April 2027.',
    'You would get to Goa about 3 months earlier.',
    'That brings the Goa trip two months closer.',
    'Isse Goa trip ek mahina jaldi poori ho jayegi.',
    'The trip is still 5 months away.',
  ]],
  ['मैं हर महीने पैसे क्यों नहीं बचा पाता?', [
    'इस महीने बैंक में ₹13,731 extra है, पर यह महीने के आख़िर में खत्म हो जाएगा।',
  ]],
  ['how much can I save this month?', [
    '₹13,731 is free now, but it will be gone by the end of the month.',
    '₹13,731 is free now. That will run out before payday.',
    '₹13,731 is extra right now, but by month end it will be used up.',
    'Abhi ₹13,731 free hai, lekin mahine ke aakhir tak khatam ho jayega.',
    '₹13,731 is free now. That is what a usual month leaves you.',
  ]],
  ['tell me about my Goa trip', [
    'So put ₹6,630 a month into it. That is what a usual month of your spending leaves.',
  ]],
  ['yaar mujhse saving nahi hoti, kya karun?', [
    'Bank mein ₹13,731 extra hai, ek baar. Aam mahine mein bhi yeh rakam bach sakti hai.',
    'Phir bhi bank mein ₹13,731 extra hai, ek baar. Yeh sab kuch chukane ke baad bacha hai. Aam mahine mein bhi yeh rakam bach sakti hai.',
  ]],
  ['isko kaise kam karun?', [
    'Is mahine kharch kam karne ke liye pehle food orders aur bahar ka khana kam kijiye. In dono se har mahine ₹1,940 bach sakte hain.',
  ], 'mera paisa kahan ja raha hai?'],
  ['My friends want to go to an expensive restaurant tomorrow. What do I tell them?', [
    'You can go, but only if you keep the bill under ₹4,190, which is all that is left in Food this month.',
  ]],
  ['There is a big sale on Myntra, 50% off. Should I go for it?', [
    'A ₹899 order now would leave only ₹1,051 for the rest of December.',
  ]],
  ['ಈ ತಿಂಗಳು ಊಟಕ್ಕೆ ಎಷ್ಟು ಖರ್ಚಾಯಿತು?', [
    'ಊಟಕ್ಕೆ ದಿನಕ್ಕೆ ₹198 ಖರ್ಚಾಗಿದೆ.',
  ]],
  ['kya main weekend pe zyada kharch karta hoon?', [
    'Pichle 8 hafte mein weekend ne ₹12,850 liye, jo total ₹30,039 ka 63% hai.',
  ]],
  ['What if I add 2000 more every month?', [
    'It adds ₹30,000 a year to the Goa goal.',
  ], 'tell me about my Goa trip'],
  ['Is it better to rent or buy a house on my salary?', [
    'A home loan of about ₹20,40,000 over 20 years at about 8.5% comes to about ₹9,100 a month.',
  ]],
  ['मुझे कौन सी सब्सक्रिप्शन बंद करनी चाहिए?', [
    'जिम बंद करने से हर महीने ₹14,400 बचेंगे।',
  ]],
  ['how much have I spent this month?', [
    'You have spent ₹14,260 so far, which is over the ₹15,779 of November.',
    '₹14,260 is gone so far. It is already more than last month\'s ₹15,779.',
    'You have spent ₹14,260 this year.',
  ]],
  ['is mahine kitna kharch hua?', [
    'Ab tak ₹14,260 kharch hue hain, jo November ke ₹15,779 se zyada hai.',
  ]],
  ['আমার খাবারে কত খরচ কমানো যায়?', [
    'সপ্তাহে দুটি অর্ডার কম করলে মাসে ₹1,300 বাঁচবে।',
  ]],
  ['पुढच्या महिन्यासाठी एक योजना बनवा', [
    'मग किराणा ₹3,100, खाणं ₹3,100 आणि शॉपिंग ₹3,100 यावर कपात करा.',
  ]],
  ['Make me a budget for January', [
    'The plan: Groceries ₹3,100, Food ₹3,100 and Shopping ₹3,100.',
  ]],
];
test('what is true is never sent back', async () => {
  for (const [heard, answers, before, look] of TRUE) for (const say of answers) assert.equal(await sentBack(heard, say, before, look), false, `${say}\n${notes()[0]}`);
});
test('what is false is sent back', async () => {
  for (const [heard, answers, before, look] of FALSE) for (const say of answers) assert.equal(await sentBack(heard, say, before, look), true, say);
});

test('the phone never says a sum under a title the model gave it, unless the title is so', async () => {
  const ask = chat('ml-IN');
  server.replies = [calls(['look', { as: 'total', period: 'this_month' }]), calls(['work_out', { what: 'sum', sum: '14260-5160-2350-4100-1700', title: 'ബഡ്ജറ്റുകളിൽ ബാക്കി', unit: 'rupees' }]), new Error('lost'), new Error('lost')];
  const turn = await ask('ഈ മാസം എന്റെ പണം എവിടെ പോകുന്നു?');
  assert.doesNotMatch(turn.say, /950/);
  assert.match(turn.say, /14,260/);
});
test('what is kept in a year is never taken twelve times', async () => {
  const ask = chat('en-IN');
  server.replies = [says('Stopping the gym keeps the most, ₹14,400 a year, if you no longer use it.')];
  await ask('Which subscriptions should I cancel?');
  server.asked = [];
  server.replies = [calls(['work_out', { what: 'sum', sum: '14400*12', title: 'In a year you would keep', unit: 'rupees' }]), says('Stopping the gym keeps ₹14,400 in a year.')];
  const turn = await ask('How much would that save in a year?');
  assert.doesNotMatch(turn.say, /1,72,800/);
  assert.match(turn.say, /14,400/);
});
test('"I can’t answer" never follows words that stand, and what was looked up is said before them', async () => {
  const say = 'It adds ₹31,000 a year to the Goa goal. Move it on the day your pay comes, before anything else.';
  const ask = chat('en-IN');
  server.replies = [says(say), says(say), says(say)];
  const turn = await ask('What should I do so that I never miss saving for my trip?');
  assert.doesNotMatch(turn.say, /can’t answer|31,000/);
  assert.match(turn.say, /Move it on the day your pay comes/);
});
test('a budget nobody named never gives its figure for an amount that only looks the same', async () => {
  const say = 'Put ₹2,500 of the raise away on payday. Do not start a new loan on it.';
  server.replies = [says(say), says(say), says(say)];
  assert.doesNotMatch((await chat('en-IN')('My pay goes up soon, what is wise?')).say, /limit for Travel/);
  assert.doesNotMatch(notes().join(' '), /limit for Travel/);
});

/** The same right answers in other words people use for them, and what was said wrongly beside them. */
const SO: Row[] = [
  ['kharcha kaise kam karun?', [
    'Hafte mein ek food order kam kijiye, usse mahine ka ₹1,040 bachta hai.',
    'Delivery apps se ek order kam kijiye hafte mein, isse ₹1,040 mahine ke bachenge.',
  ]],
  ['How do I save more?', [
    'Order once less a week, that keeps ₹1,040 a month.',
    'Eat out once less a month, that keeps ₹680.',
  ]],
  ['खर्चा कम करने के 3 तरीके बताओ', [
    'तीन तरीके ये हैं।\n- डिलीवरी ऐप एक कम: लगभग ₹1,040 महीने के बचेंगे।\n- बाहर का खाना एक कम: लगभग ₹680 महीने के बचेंगे।',
  ]],
  ['खर्च कैसे कम करूँ?', [
    'हफ़्ते में एक फ़ूड ऑर्डर कम कीजिए, उससे महीने का ₹1,040 बचता है।',
  ]],
  ['Will that fit in my budget?', [
    'Yes. Food has ₹840 left for the ₹500 meal, and Travel has ₹800 left for the ₹200 getting there.',
  ], 'Plan my weekend under 1000'],
  ['How much should I keep there?', [
    'For money you may need within a year, keep ₹64,800 in the bank or a fixed deposit.',
    'Keep ₹64,800 to ₹1,29,600 there.',
  ], 'Which is better, FD or mutual fund for my emergency money?'],
  ['theek hai, aur agle mahine?', [
    'January mein ₹20,542 bank mein bachenge, plan ke saath. Bina plan ke ₹18,398 bache the, toh plan se ₹2,144 extra bachega.',
  ], 'yaar is mahine kuch zyada hi kharcha ho gaya, kya karun'],
  ['माझे पैसे कुठे जास्त जातात?', [
    'सर्वात जास्त पैसे Swiggy वर गेले, ₹1,831. त्यानंतर DMart ₹1,360, Blinkit ₹1,170 आणि AJIO ₹951 वर गेले.',
  ]],
  ['Where is most of my money going?', [
    'Most of your ₹14,260 went to Food, ₹5,160, and Groceries, ₹4,100.',
  ]],
  ['I got a bonus of 25000, what should I do?', [
    'Put ₹22,500 into your reserve. The other ₹2,500 is for fun.',
  ]],
  ['Can I retire early?', [
    'A year needs roughly ₹2,59,000, so you would want ₹65,00,000 to ₹78,00,000 put away.',
  ]],
  ['What is my net worth?', [
    'About ₹24,270: the ₹32,730 in your bank minus the ₹8,460 on your cards.',
  ]],
  ['Is Swiggy or Zomato cheaper for me?', [
    'Zomato is cheaper: ₹275 an order against ₹327 at Swiggy.',
  ]],
  ['How is my Goa trip going?', [
    'The Goa trip has ₹9,250 saved. ₹6,050 of it is in the virtual wallet and ₹3,200 was paid already.',
  ]],
];
const NOT_SO: Row[] = [
  ['मैं पैसे कैसे बचाऊँ?', [
    'आप महीने में ₹3,229 और बचा सकते हैं, जो अभी बैंक में एक्स्ट्रा है।',
  ]],
  ['Where is most of my money going?', [
    'Most of your ₹40,000 goes to ₹13,731 that is already extra in the bank.',
  ]],
  ['How much should I keep there?', [
    'For money you may need within a year, keep ₹9,000 in a fixed deposit.',
  ], 'Which is better, FD or mutual fund for my emergency money?'],
  ['How do I stop ordering so much food?', [
    'Skip every order this month. That keeps about ₹1,040 a month.',
    'If you stop ordering food completely, that keeps about ₹1,040 a month.',
  ]],
  ['How do I save more?', [
    'Eat out once less a month, that keeps ₹1,040.',
    'Order food twice less a week, that keeps ₹1,040 a month.',
  ]],
  ['How is my Goa trip going?', [
    'The Goa trip goal has ₹9,250 saved in the virtual wallet.',
  ]],
  ['At 45. I am 28 now', [
    'You have ₹13,731 to spare. It grows to about ₹37,50,000 over 17 years.',
  ], 'Can I retire early?'],
  ['my friend wants to borrow 20000, should I give it?', [
    'No. You have ₹13,731 free today, so giving the full ₹20,000 would leave only ₹6,269.',
  ]],
  ['How much did I spend on travel?', [
    'You spent ₹885 on travel this month.',
  ]],
];
test('a right answer stands in whatever natural words it is said', async () => {
  for (const [heard, answers, before] of SO) for (const say of answers) assert.equal(await sentBack(heard, say, before), false, `${say}\n${notes()[0]}`);
});
test('a change, a part and a suggestion are never told as something else', async () => {
  for (const [heard, answers, before] of NOT_SO) for (const say of answers) assert.equal(await sentBack(heard, say, before), true, say);
});
test('our own sentence is only put in where a person would say it', () => {
  const none: Fact[] = [{ amount: 259_000, is: 'spent' }, { amount: 259_000, is: 'usual', of: 'year' }, { amount: 259_000, is: 'usual', year: true }, { amount: 275, is: 'usual', of: 'zomato', names: ['Zomato'] }, { amount: 6900, is: 'spent', of: 'top day', names: ['sundays'] }, { amount: 64_800, is: 'usual', of: 'fund', names: ['reserve'] }];
  for (const f of none) for (const voice of ['en-IN', 'hinglish', 'hi-IN', 'mr-IN'] as const) assert.deepEqual(clausesOf(f, voice, SAMPLE_NOW), [], JSON.stringify(f));
});
