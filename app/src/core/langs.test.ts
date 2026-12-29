import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asDevanagari, LANGS, LANGUAGES, langOf, lettersIn, shareOf, stopOf, worldTag } from './langs.ts';
import { askedLang, isIn, needsAsking, replyLang } from './replyLang.ts';
import { digits } from './when.ts';

/** One everyday question in each of the eight, in its own letters and typed in English ones. */
const ASKED = {
  'bn-IN': ['এই মাসে খাবারে কত খরচ হয়েছে?', 'ei mase khabare koto khoroch hoyeche'],
  'ta-IN': ['இந்த மாதம் சாப்பாட்டுக்கு எவ்வளவு செலவு ஆச்சு?', 'indha maasam saapaattuku evvalavu selavu aachu'],
  'te-IN': ['ఈ నెల తిండికి ఎంత ఖర్చయింది?', 'ee nela tindiki entha kharchayindi'],
  'kn-IN': ['ಈ ತಿಂಗಳು ಊಟಕ್ಕೆ ಎಷ್ಟು ಖರ್ಚಾಯಿತು?', 'ee tingalu ootakke eshtu kharchaayitu'],
  'ml-IN': ['ഈ മാസം ഭക്ഷണത്തിന് എത്ര ചെലവായി?', 'ee maasam bhakshanathinu ethra chelavaayi'],
  'gu-IN': ['આ મહિને ખાવા પર કેટલો ખર્ચ થયો?', 'aa mahine khava par ketlo kharch thayo'],
  'pa-IN': ['ਇਸ ਮਹੀਨੇ ਖਾਣੇ ਤੇ ਕਿੰਨਾ ਖਰਚ ਹੋਇਆ?', 'es mahine khane te kinna kharcha hoya'],
  'od-IN': ['ଏହି ମାସରେ ଖାଇବାରେ କେତେ ଖର୍ଚ୍ଚ ହେଲା?', 'ehi masare khaibare kete kharcha hela'],
} as const;
const eight = Object.entries(ASKED) as [keyof typeof ASKED, readonly [own: string, typed: string]][];

test('the letters of a question say which language it is in, whatever the app is set to', () => {
  for (const [lang, [own]] of eight) for (const app of LANGS) assert.equal(replyLang(own, app), lang, own);
  assert.equal(replyLang('டீ twenty, auto eighty, and lunch one hundred fifty', 'en-IN'), 'en-IN');
  assert.equal(replyLang('खाने पर कितना गया?', 'ta-IN'), 'hi-IN');
  assert.equal(replyLang('ऑर्डर 500', 'bn-IN'), 'hi-IN');
  assert.equal(replyLang('Food?', 'ta-IN'), 'ta-IN');
});

test('a question in English letters is asked about only when our lists don’t know it and it isn’t plainly English', () => {
  for (const [lang, [own, typed]] of eight) {
    assert.ok(!needsAsking(own), own);
    // Punjabi and Gujarati share so many words with Hindi that the lists take some of them for it.
    if (lang !== 'gu-IN' && lang !== 'pa-IN') assert.ok(needsAsking(typed), typed);
  }
  for (const q of ['Where did my money go this month?', 'What if I skip two food orders every week?', 'Compare Zomato and Swiggy', 'biryani 500', 'Remind me about rent', 'Paid 500 to Ravi for dinner', 'Which subscriptions should I cancel first?', 'EMI on 40000 for 12 months at 14%']) assert.ok(!needsAsking(q), q);
  assert.ok(!needsAsking('anandhaas sangeetha 500', ['Anandhaas', 'Sangeetha Veg']));
});

test('an answer is held to the language and the letters of the question', () => {
  for (const [lang, [own]] of eight) {
    assert.ok(isIn(own, lang, own));
    assert.ok(!isIn(own, lang === 'ta-IN' ? 'te-IN' : 'ta-IN', own));
    assert.ok(!isIn('You spent ₹8,791 on food this month.', lang, own));
    assert.ok(!isIn(own, 'en-IN', 'How much on food?'));
  }
  const typed = ASKED['ta-IN'][1];
  assert.ok(isIn('Indha maasam saapaattuku ₹8,791 selavu aachu. Swiggy la dhaan adhigam.', 'en-IN', typed, '', 'ta-IN'));
  assert.ok(!isIn('You spent ₹8,791 on food this month, most of it on Swiggy.', 'en-IN', typed, '', 'ta-IN'));
  assert.ok(!isIn(ASKED['ta-IN'][0], 'en-IN', typed, '', 'ta-IN'));
});

test('they can ask for any of the eleven by its name', () => {
  const asked = { 'Reply in Tamil please': 'ta-IN', 'talk in bangla': 'bn-IN', 'தமிழில் சொல்லு': 'ta-IN', 'తెలుగులో చెప్పు': 'te-IN', 'ಕನ್ನಡದಲ್ಲಿ ಹೇಳು': 'kn-IN', 'മലയാളത്തിൽ പറയൂ': 'ml-IN', 'ગુજરાતીમાં કહો': 'gu-IN',
    'ਪੰਜਾਬੀ ਵਿੱਚ ਦੱਸੋ': 'pa-IN', 'ଓଡ଼ିଆରେ କୁହ': 'od-IN', 'বাংলায় বলো': 'bn-IN', 'ஆங்கிலத்தில் சொல்': 'en-IN', 'answer only in english': 'en-IN', 'हिंदी में बताओ': 'hi-IN', 'मराठीत सांग': 'mr-IN', 'तमिल में बताओ': 'ta-IN' } as const;
  for (const [said, lang] of Object.entries(asked)) assert.equal(askedLang(said), lang, said);
  for (const said of ['Trip to Tamil Nadu cost?', 'How much did I pay in rent?', ...eight.map(([, [own]]) => own)]) assert.equal(askedLang(said), undefined, said);
});

test('each language is found by the tag of a phone, and Odia has two', () => {
  for (const lang of LANGS) assert.equal(langOf(worldTag(lang)), lang);
  assert.deepEqual([worldTag('od-IN'), langOf('or'), langOf('ta-LK'), langOf('bn_BD'), langOf('fr-FR'), langOf('ur-IN')], ['or-IN', 'od-IN', 'ta-IN', 'bn-IN', undefined, undefined]);
});

test('its own name and greeting are in its own letters, and end as its sentences do', () => {
  for (const lang of LANGS) {
    const { name, hello } = LANGUAGES[lang];
    assert.equal(lettersIn(name), lang === 'en-IN' ? undefined : lang === 'mr-IN' ? 'hi-IN' : lang);
    assert.equal(shareOf(hello, lang), 1);
    assert.ok(hello.endsWith(stopOf(lang)), hello);
  }
});

test('digits of every alphabet are read, and the same sound is the same letter in Devanagari', () => {
  assert.deepEqual(['₹১,৬০৮', '௫௦௦', '౧౨', '೩೪', '൭൮', '૯૦', '੫੬', '୧୨', '१२'].map(digits), ['₹1,608', '500', '12', '34', '78', '90', '56', '12', '12']);
  assert.deepEqual(['রমেশ', 'రమేశ్', 'ರಮೇಶ್', 'રમેશ', 'ਰਮੇਸ਼'].map((w) => asDevanagari(w).slice(0, 3)), Array(5).fill('रमे'));
});
