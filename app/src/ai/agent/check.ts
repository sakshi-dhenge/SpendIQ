import type { Names } from '../names.ts';
import { isIn, typedIn } from '../../core/replyLang.ts';
import { inEnglishLetters, inLanguage } from '../inLanguage.ts';
import type { Lang } from '../../core/types.ts';
import { digits } from '../../core/when.ts';
import { unmask } from '../names.ts';
import { isKnown, madeFrom, saidIn } from './numbers.ts';
import { debtAsMoney, daysMiscounted, daysSaid, oversized, restSaid, spentAsHeld, theirs, type Left } from './holds.ts';
import type { Fact } from './meaning.ts';
import { claimed } from './claimed.ts';
import { judge, undated, unsettled, type Proof, type Wrong } from './proof.ts';
import { monthAt } from './reader.ts';
import { HELPLINES, isScam } from './scope.ts';
import type { Final, Source } from './types.ts';
import { apart, cutTo, inParts, plainOf, tidy } from './words.ts';

/** Holds what he wants to say against what is known, before anybody sees or hears it. */

const UNKIND = /\b(?:irresponsible|reckless|wasteful|careless|lazy|stupid|foolish|shame(?:ful)?|ashamed|your fault|you (?:wasted|blew))\b|लापरवाह|फ़?िज़?ूलखर्च|फ़ुज़ूल|बेवकूफ|बेवकूफ़|आलसी|बेजबाबदार|उधळपट्टी|मूर्ख|आळशी/iu;
const DAILY = /(?:₹|rs\.?\s*)[\d,.]+\s*(?:(?:(?:per|a|each|every)\s+|\/\s*)day|daily(?! (?:spend|need|expens|use))|roz(?!mar|\s+k[aei]\s+khar)|रोज़?(?![\u0900-\u097F])|प्रतिदिन|दररोज|প্রতিদিন|দৈনিক|தினமும்|ஒரு நாளைக்கு|రోజుకు|ప్రతిరోజూ|ದಿನಕ್ಕೆ|ಪ್ರತಿದಿನ|ദിവസവും|ഒരു ദിവസം|દરરોજ|રોજના?|ਰੋਜ਼|ਰੋਜ਼|ପ୍ରତିଦିନ|ଦିନକୁ)|(?:daily|roz|रोज़?|प्रतिदिन|दररोज|প্রতিদিন|দৈনিক|দিনে|தினமும்|(?:ஒரு )?நாளைக்கு|రోజుకు|ప్రతిరోజూ|ದಿನಕ್ಕೆ|ಪ್ರತಿದಿನ|ദിവസവും|ഒരു ദിവസം|દરરોજ|રોજ|ਰੋਜ਼|ਰੋਜ਼|ପ୍ରତିଦିନ|ଦିନକୁ)\s*₹/iu;
/** "By the same day last month", in the languages where a day is said like "a day". */
const SAME_DAY = /(?:ಇದೇ|ಅದೇ|ఇదే|అదే|இதே|அதே|ഇതേ|അതേ|একই|এই|આ જ|એ જ|ਇਸੇ|ਉਸੇ|ଏହି|ସେହି|isi|usi|इसी|उसी|याच|त्याच)\s+(?:ದಿನಕ್ಕೆ|రోజుకు|நாளைக்கு|ഒരു ദിവസം|দিনে|રોજ|ਰੋਜ਼|ଦିନକୁ|roz|रोज)\s*(?=₹)/giu;
/** A claim about everybody else, which nothing here can show. */
const NEVER_WRONG = /\bi (?:have not|haven['’]?t|have never|was never|am never|can['’]?t|cannot|never) (?:ever )?(?:been |be |get |make )?(?:wrong|mistakes?|mistaken|an? (?:error|mistake))\b|\b(?:always|100 ?%|completely|perfectly) (?:right|correct|accurate|exact)\b|\bmain (?:kabhi )?galat nahi\b/i;
const OTHERS = /\b(?:more|less|better|worse|fewer) than (?:most|many|other|the average) (?:people|person|others|families|users)\b|\bthan most\b(?! of)|\b(?:zyada|adhik)?tar logo?n? se\b|ज़्यादातर लोगों से|ज्यादातर लोगों से|बहुतेक लोकांपेक्षा|इतरांपेक्षा/iu;
/** Something of his that waits for their tap. */
const READY = /\btap\b[^.]{0,30}\bsends?\b|\bmessage (?:to [^.]{1,30} )?is ready\b|\bready to send\b|\bbhejne ke liye taiyar\b|\btap (?:karte|kar[eo]|karein)[^.]{0,30}\bbhej|(?:भेजने के लिए|पाठवायला) तैयार|संदेश तयार/iu;
/** The part of a promise that only says something is there. */
const IS_READY = /\b(?:message|text|reminder|draft|split) (?:(?:for|to) (?:\w+ ){1,3})?is (?:now )?ready(?: to (?:share|send|copy))?\b|\bready to (?:share|send|copy)\b|(?:मैसेज|रिमाइंडर) तैयार|(?:मेसेज|मॅसेज|रिमाइंडर|आठवण) तयार/giu;
/** A card to tap, or what a message on it says. */
const ON_CARD = /\b(?:one )?tap (?:on )?(?:the|this) (?:card|button|share button)\b|\bthe message (?:says|tells|asks|reads)\b|\bcard (?:par|pe) (?:ek )?(?:baar )?tap\b|कार्ड पर (?:एक )?(?:बार )?टैप|कार्डवर (?:एक(?:दा)? )?टॅप/iu;
/** A tool by its name, which says nothing to them. */
const TOOL = /\s(?:from|in|by|per|on) the (?:look|status)\b(?! of)/giu;
const ADDRESS = /https?:\/\/[^\s)]+|\bwww\.[^\s)]+/giu;
/** Says that he did something, or will. Only a call can do that, so without one it is a promise nobody keeps. */
const CLAIMS = new RegExp([
  String.raw`\bI(?:['’]ll| will) (?:also |then |now )?(?:remind|notify|let you know|tell you (?:when|once|if)|add|set|log|note|move|watch|keep (?:an eye|track))\b`,
  String.raw`\bI(?:['’]ve| have)?(?: just| now| also)? (?:added|logged|noted|recorded|moved|scheduled|set (?:a|an|the|your|it|up))\b`,
  String.raw`\b(?:reminder|limit|budget|goal|payment|alert) (?:is|has been) (?:now )?(?:set|added|created|updated|scheduled|moved)\b`,
  String.raw`\b(?:message|text|reminder|draft|split) (?:for \w+ )?is (?:now )?ready\b|\bready to (?:share|send|copy)\b`,
  String.raw`^\W*(?:done|added|noted|logged|reminder set)\b`,
  String.raw`\bI['’]?a?m (?:now |also )?(?:setting|adding|scheduling|moving|logging)\b|\b(?:set|add|note|schedule|save) kar (?:rah[aei]|det[aei]|d(?:oo|u)n?g[ai])\b`,
  '(?:सेट|नोट|दर्ज|ऐड) कर (?:रह[ाी]|देत[ाी])',
  String.raw`\b(?:has|have) been (?:removed|deleted|cancell?ed|paid)\b(?! (?:to|from|for|on|by|back|in)\b)|\bI (?:have |['’]ve )?(?:removed|deleted|cancell?ed)\b|\b(?:hata|delete|cancel|remove) (?:kar )?(?:diy[ae]|di) (?:gay[aei]|hai)\b|\b(?:bharne|bhejne|pay karne) ke liye taiy[a]+r h(?:oo|u)n?\b`,
  String.raw`\byaad dil(?:aa?) d(?:oo|u)n?g[ai]\b|\byaad dilaung[ai]\b|\b(?:jod|add kar|set kar|note kar|darj kar|likh) (?:diy[ae]|di|liya|d(?:oo|u)n?g[ai])\b|\baathvan (?:karun )?dein\b`,
  'याद दिला(?:ऊ| दू)[ँं]ग[ाी]|(?:जोड़|जोड़|दर्ज कर|नोट कर|सेट कर) (?:दिया|दी|दिए|लिया|दू[ँं]ग[ाी])|बता दू[ँं]ग[ाी] जब',
  '(?:मैसेज|रिमाइंडर) तैयार|(?:मेसेज|मॅसेज|रिमाइंडर|आठवण) तयार',
  'आठवण (?:करून )?देईन|(?:जोडल|नोंदवल)(?:ा|े|ी|ं)|(?:सेट|नोंद) केल(?:ा|े|ी|ं)|कळवेन',
  'যোগ করেছি|যোগ করে দিয়েছি|মনে করিয়ে দেব|சேர்த்துவிட்டேன்|சேர்த்துட்டேன்|நினைவூட்டுவேன்|நினைவூட்டுகிறேன்|జోడించాను|చేర్చాను|గుర్తు చేస్తాను|ಸೇರಿಸಿದ್ದೇನೆ|ನೆನಪಿಸುತ್ತೇನೆ|ചേർത്തിട്ടുണ്ട്|ഓർമ്മിപ്പിക്കാം',
  'ઉમેરી દીધ(?:ું|ો|ી|ા)|યાદ અપાવીશ|ਜੋੜ ਦਿੱਤ(?:ਾ|ੀ|ੇ)|ਯਾਦ ਕਰਵਾ(?:ਵਾਂ|ਊਂ| ?ਦਿਆਂ)ਗ[ਾੀ]|ଯୋଡ଼ିଦେଇଛି|ଯୋଡ଼ିଛି|ମନେ ପକାଇଦେବି',
].join('|'), 'iu');
/** "Say 'new goal' and I'll set it up" is an offer, and nothing is said to be done. */
const OFFERS = /\b(?:say|tell me|type)\b[^.!?]{2,90}?\band I(?:['’]ll| will)\b[^.!?]*/giu;
export const claims = (say: string) => CLAIMS.test(plainOf(say).replace(OFFERS, ' '));
export const UNDONE = 'Nothing was done or set for this question, so an answer must not say that it was, or that it will be.';
/** A promise to look or to work it out, when nothing comes after an answer. */
const LATER = [
  // "I will work it out and tell you", in every language: nothing comes after an answer.
  String.raw`\bI(?:['’]ll| will) (?:now |just |quickly |first )*(?:work (?:it|this|that) out|calculate|find (?:it |this |that )?out|figure (?:it|this|that) out|check|look (?:it|this|that|into)|get back to you)\b|\blet me (?:now |just |quickly |first )*(?:work|calculate|check|find out|look|figure)\b`,
  String.raw`\b(?:nikaa?l|hisaa?b|jod|gin|dekh|check|calculate|pata)\w*(?: (?:kar|karke|ke|laga|lagakar|lagake)){0,2}(?: \w+)? bata(?:t[ai] h(?:oo|u)n?|oo?n?g[ai]|u+n?g[ai]|(?:t[ae]|t[ei]) hain)\b|\b(?:kadhun|kaadhun|hishob karun|hishoba karun|mojun|baghun|shodhun|tapasun)(?: \w+)? sang(?:t[oae]|en)\b`,
  '(?:निकाल|हिसाब(?: कर| लगा)?|जोड़|जोड़|गिन|देख|पता कर|चेक कर)(?: ?कर)?(?:के)?(?: \\S+)? बता(?:त[ाी] ह(?:ूँ|ूं)|(?:ऊ|उ)[ँं]ग[ाी]|ते हैं)|(?:काढून|हिशोब करून|हिशेब करून|मोजून|बघून|पाहून|शोधून|तपासून)(?: \\S+)? सांग(?:त[ोे]|ेन)',
  'হিসাব করে (?:বলছি|বলব|জানাচ্ছি|জানাব)|দেখে (?:বলছি|বলব|জানাচ্ছি|জানাব)|(?:கணக்கிட்டு|கணக்கு போட்டு|பார்த்து|பார்த்துட்டு) சொல்(?:கிறேன்|றேன்|லுகிறேன்|லுறேன்|வேன்|லுவேன்)|(?:లెక్కించి|లెక్కేసి|లెక్క వేసి|చూసి) (?:చెబుతాను|చెప్తాను)|(?:ಲೆಕ್ಕ ಹಾಕಿ|ಲೆಕ್ಕಹಾಕಿ|ನೋಡಿ) (?:ಹೇಳುತ್ತೇನೆ|ಹೇಳ್ತೀನಿ|ತಿಳಿಸುತ್ತೇನೆ)|(?:കണക്കാക്കി|കണക്കുകൂട്ടി|നോക്കി|നോക്കിയിട്ട്) (?:പറയാം|പറയാമേ)',
  '(?:ગણીને|હિસાબ કરીને|જોઈને) (?:કહું|કહીશ|જણાવું|જણાવીશ)|(?:ਹਿਸਾਬ ਕਰਕੇ|ਹਿਸਾਬ ਲਾ ਕੇ|ਗਿਣ ਕੇ|ਦੇਖ ਕੇ|ਵੇਖ ਕੇ) (?:ਦੱਸਦ[ਾੀ]|ਦੱਸਾਂਗ[ਾੀ]|ਦੱਸੂੰਗ[ਾੀ])|(?:ହିସାବ କରି|ଗଣି|ଦେଖି) (?:କହୁଛି|କହିବି|ଜଣାଉଛି|ଜଣାଇବି)',
].join('|');
/** Leaves the person with a sum or a look that a tool does at once. */
const LEAVES = new RegExp([
  String.raw`\byou(?:['’]d| would|['’]ll| will)? (?:need|have) to (?:add|subtract|calculate|work out|check|count|compare)\b|\b(?:needs?|has|have) to be (?:added|calculated|worked out|checked|counted)\b|\bI(?:['’]d)? need (?:the|your|a) (?:\w+ ){0,3}(?:rate|spending|expenses?)\b`,
  // "₹13,250 aur jodne honge" is money still to save, and no sum left to them.
  String.raw`(?<!₹[\d,]{1,12}(?: aur)? )\b(?:jod|calculate|check|confirm|dekh)\w* (?:kar(?:na|ne|ni) |ne |na |ni )?(?:ke liye|padeg[ai]|hog[ai]|hong[ei])\b`,
  '(?:जोड़|जोड़|गिन|हिसाब कर|मोज|बेरीज कर)(?:ना|नी|ने|कर देखना|ावी|ावा|ावे|ायला|ा) ?(?:होगा|होगी|पड़ेगा|पड़ेगी|लागेल|लागतील|आणि)|(?:जानना|माहीत असणे|माहिती असणे) (?:ज़रूरी|जरूरी|गरजेचे|आवश्यक)',
  LATER,
].join('|'), 'iu');
export const leaves = (say: string) => LEAVES.test(plainOf(say));
export const UNFINISHED = 'Your answer left them a sum or a check to do. work_out, look and status do it now: call what is missing. For a SIP without a rate, work out what they put in. For what a month needs, look as months.';
/** What a bank pays on money changes by the week, so a rate that nothing gave is a guess. */
const DEPOSIT = /\b(?:fds?|rds?|fixed deposits?|recurring deposits?|term deposits?|savings accounts?|liquid funds?|ppf|epf)\b|एफ़?डी|आरडी|फिक्स्?ड|फ़िक्स्?ड|मुदत ठेव|ठेवी|बचत खात/i;
const RATE = /(\d+(?:\.\d+)?)(?:\s*(?:to|-|–|se|से|ते)\s*(\d+(?:\.\d+)?))?\s*(?:%|per ?cent(?:age)?\b|प्रतिशत|टक्के|फ़?ीसदी|pratishat\b)(?!\s*(?:of|part|share|का|की|हिस्स|भाग|ka|ki|hiss\w*)(?![\p{L}\p{M}]))/giu;
const ratesIn = (text: string) => [...text.matchAll(RATE)].flatMap((x) => [x[1], x[2]].flatMap((n) => (n ? [Number(n)] : [])));
/** `given` is what the tools said, and any number of theirs is theirs to go on from. */
const guessedRate = (say: string, given: string, heard: string) => {
  const known = new Set([...ratesIn(given), ...(heard.match(/\d+(?:\.\d+)?/g) ?? []).map(Number)]);
  return say.split(/(?<=[.!?।])\s+|\n+/).some((x) => DEPOSIT.test(x) && ratesIn(x).some((n) => !known.has(n)));
};
/** What the thing they ask about costs. */
const priceIn = (heard: string) => { const all = saidIn(heard).filter((x) => x.value >= 100 && (x.money || !(x.value >= 1990 && x.value < 2100))).map((x) => x.value); return all.length ? Math.max(...all) : undefined; };
/** Verbs that say whether the person is a woman or a man. Of himself he says हूँ. */
const GUESSES = /चाहत[ीे] (?:हैं|हो)|(?:^|[\s,])आप [^।.?!]*ती हैं/u;
/** What is over this is cut at the end of a sentence. */
const WORDS = { say: 130, next: 14 } as const;

/** What a person can do, said to a woman only. The plural every form letter uses fits anybody, and Marathi ends a sentence with a full stop. */
const fair = (say: string, lang?: Lang) => {
  const any = say.replace(/(?<=(?:^|[\s*])(?:ले|कर|ख़रीद|ख़रीद|खरीद|रख|देख|बचा|दे|जोड़|जोड़|चुका|बना|पूछ|जा) सक)ती(?= हैं)/gu, 'ते');
  return lang === 'mr-IN' ? any.replace(/\s?।/g, '.') : any;
};

const ME = /\b(?:mera|mere|meri|mujhe|mujhko|muje|main|mai)\b/i;
const SOMEBODY = /\b(?:log\w*|dost\w*|friend\w*|bhai\w*|behen\w*|maa|papa|mummy|parents?|wife|husband|pati|patni|bachch\w*|banks?|company|broker\w*|unhon\w*|woh?|ve)\b/i;
/** "Yeh unke kaam ka hai", of the person who asked: with nobody else in the talk it can only be them. */
const toYou = (say: string, heard: string) => (ME.test(heard) && !SOMEBODY.test(`${heard} ${say}`) ? say.replace(/\b(U|u)nk([aei])\b/g, (_, u: string, end: string) => `${u === 'U' ? 'A' : 'a'}apk${end}`).replace(/\b(U|u)n(?:he(?:in|n)?|ko)\b/g, (_, u: string) => `${u === 'U' ? 'A' : 'a'}apko`) : say);

const TO_COME = /\b(?:due|bills?|emis?|rent|pay ?day|salary|pay comes|renews?|by)\b|बिल|ईएमआई|सैलरी|पगार|किराय/i;
export type Checked = { say: string; next: string[]; /** What is wrong with it, for the model to put right once. */ bad: string[]; /** What its amounts are. */ said?: Fact[]; };
const STILL_READS = /\b(?:still|currently|being|yet to)\b[^.!?]{0,24}\b(?:being read|reading|be read|loading|syncing|being (?:fetched|loaded|updated))\b|\b(?:read|load|sync|padh\w*|update) (?:ho|ja) rah\w*|पढ़[ाेी]? जा रह|(?:रीड|लोड|अपडेट) हो रह|वाचल[ाेी] जात|वाच(?:त|ले) (?:आहे|जात)/i;
const NOTHING_READ = /\b(?:not|nahi\w*|no)\b|n['’]t\b|नाही|नहीं/i;
export function check(final: Final, { sums, known, sources, names, lang, heard = '', before = '', typed, acted = false, ready, paidOn, budgets, spent, told = '', proof, card }: { /** Whether any card stands beside it, when that is known. */ card?: boolean; /** Only amounts of money have to stand somewhere. A count or a day may be his own. */ sums?: true; /** What its amounts are held against. Without it, only whether they are there. */ proof?: Proof; /** Totals of payments that no balance has. */ spent?: ReadonlySet<number>; /** The days of the payments that were looked at, when any were. */ paidOn?: ReadonlySet<number>; budgets?: Left[]; /** What the results say. */ told?: string; /** Something was done for this question. */ acted?: boolean; /** Whether something waits for their tap, when that is known. */ ready?: boolean; /** The language of their question in English letters, when the server had to find it out. */ typed?: Lang; known: ReadonlySet<number>; sources: Source[]; names: Names; /** What to answer in, and what they said. */ lang?: Lang; heard?: string; /** The question before it, which a short one goes on from. */ before?: string }): Checked {
  const own = apart(tidy(toYou(fair(final.say, lang), heard)), final.next ?? []);
  const say = inParts(cutTo(own.say, WORDS.say)).replace(TOOL, '');
  // Something to ask next is in their words, and a guess in it can't be checked, so one with a new number is dropped.
  const next = own.next.map((x) => plainOf(tidy(x))).filter((x) => x && theirs(x) && x.split(' ').length <= WORDS.next && saidIn(x).every((n) => isKnown(n, known)) && !(proof && judge(x, proof).bad.length)).slice(0, 3);
  const all = plainOf(say);
  const bad: string[] = [];
  if (!say) bad.push('There is no sentence in it.');
  const judged = proof && judge(all, proof, `${all} ${heard} ${before}`);
  // An amount is held against what it means. Here only a share, a count or a year is left, or every number when nothing is known of meanings.
  // "On 15 January" is known when a bill, a goal or the next pay has that day, whether or not a result named it.
  const dates = new Set([...(proof?.dues ?? []).map((d) => d.on), ...(proof?.days ?? []), ...(proof?.payOn ? [proof.payOn] : [])].map((d) => d.slice(5, 10)));
  const isDay = (x: { value: number; end: number; money: boolean }) => !x.money && x.end >= 0 && dates.has([monthAt(all.slice(x.end)), x.value].map((n) => String(n).padStart(2, '0')).join('-'));
  const made = madeFrom(`${all} ${heard} ${before}`, known);
  const proven = new Set(judged?.facts.map((f) => f.amount));
  const wrong = [...new Set(saidIn(all).filter((x) => (!sums || x.money) && !proven.has(x.value) && !isDay(x) && !isKnown(x, known) && !made(x) && !HELPLINES.includes(x.value)).map((x) => x.text))];
  if (wrong.length) bad.push(`${wrong.join(', ')} ${wrong.length === 1 ? 'is' : 'are'} in no line about their money, in no result and not in their words. Take the right amount from there. If ${wrong.length === 1 ? 'it is a sum' : 'they are sums'}, write each part with its amount beside it.`);
  if (judged && proof) bad.push(...[
    ...judged.bad.filter((x) => !wrong.includes(x.said.text) && (x.fact || !made(x.said))).map((x) => x.why), unsettled(all, judged, proof), undated(judged, all),
    ...claimed(all, proof, `${told} ${proof.before ?? ''} ${heard} ${before}`, (x) => judge(x, proof, all).facts, priceIn(heard) ?? priceIn(before)),
  ].filter((x) => x !== undefined));
  // "Your bills are due on 23 and 26 December": days to come, on which nothing was paid yet.
  const toCome = new Set([...dates].map((d) => Number(d.slice(3))));
  const off = paidOn?.size ? all.split(/(?<=[.।!?])\s+|\n+/).flatMap((x) => daysSaid(x).filter((d) => !paidOn.has(d) && !(TO_COME.test(x) && toCome.has(d)))) : [];
  if (off.length) bad.push(`Nothing like that was paid on ${off.join(' or ')}. It was on ${[...paidOn!].sort((a, b) => a - b).join(', ')}. With more than six days, say how many they are and which cost the most.`);
  const count = daysMiscounted(all, told);
  if (count) bad.push(count);
  if (isScam(heard) && !saidIn(heard).length && (proof ? saidIn(all).some((x) => !proof.given.has(x.value) && !HELPLINES.includes(x.value)) : /₹/.test(all))) bad.push('Under a warning of fraud, say nothing about their money or budgets.');
  const size = oversized(all, budgets);
  if (size) bad.push(size);
  const held = spent && spentAsHeld(all, spent);
  if (held) bad.push(`₹${held} is what was spent, and no balance. What the wallet holds is in status goal, and what the bank holds in status bank. Say that, or that you can't see it.`);
  if (guessedRate(all, `${told} ${proof?.before ?? ''}`, `${heard} ${before}`)) bad.push('No result gave that rate. Rates of deposits change, so say no percentage: say that you couldn\'t check today\'s, and that the bank\'s own website has it.');
  const debt = debtAsMoney(all, told);
  if (debt) bad.push(`₹${debt} is below zero: money that is missing, not money they have. Say "overdrawn" or "below zero" in the same sentence.`);
  const rest = restSaid(all);
  if (rest && !/\bthe (?:rest|others?)\b/i.test(told)) bad.push(`No result says what "${rest}". Leave that out.`);
  const daily = DAILY.exec(all.replace(SAME_DAY, ' '))?.[0];
  // A fine of ₹100 a day is a rule, and no habit of theirs.
  const ruled = daily && new RegExp(`${/₹\s*[\d,]*\d/.exec(daily)?.[0].replace(/\s/g, '') ?? '(?!)'} (?:a|per|each|every|for (?:each|every)) day`, 'i').test(told);
  if (daily && !ruled) bad.push('Give a total, never a daily amount.');
  // A reason that sounds likely is still made up. Only while their emails really are being read may he ask them to wait.
  if (proof && all.split(/(?<=[.।!?])\s+|\n+/).some((x) => STILL_READS.test(x) && !NOTHING_READ.test(x)) && !proof.unknown.some((u) => /still being read$/.test(u.why)) && !/still being read/.test(told)) bad.push('Nothing is being read now, so that reason is wrong, and waiting changes nothing. Give the reason the result gives, and what they add in the app.');
  if (sums && new RegExp(LATER, 'iu').test(all)) bad.push('You said that you will look or work it out, and nothing comes after an answer. Call the tool now, or leave that sentence out.');
  if (UNKIND.test(all)) bad.push('It judges them. Say what happened, without blame.');
  if ((all.match(ADDRESS) ?? []).some((a) => !sources.some((s) => s.url.startsWith(a.replace(/[.,]$/, ''))))) bad.push('It has an address that no result gave.');
  if (lang && !isIn(all, lang, heard, before, typed)) bad.push(`Say all of it, and next, again in ${lang !== 'en-IN' ? inLanguage(lang) : typedIn(heard, before) ? 'the same Hindi or Marathi in English letters that they typed' : typed && typed !== 'en-IN' ? inEnglishLetters(typed) : 'plain English, with no Hindi word in it'}.`);
  if (!acted && claims(ready ? say.replace(IS_READY, ' ') : say)) bad.push(`${UNDONE} If something is ready, say so and that one tap on the card does it.`);
  if (!acted && ready === false && READY.test(say)) bad.push('No message was written, so nothing is ready to send. Give them the words to send in your answer.');
  if (card === false && !ready && ON_CARD.test(all)) bad.push('There is no card and no message. Leave out what one tap does and what a message says.');
  if (GUESSES.test([all, ...next].join(' '))) bad.push('It guesses whether they are a woman or a man. Ask without that verb: "जोड़ दूँ?", "चाहें तो".');
  if (/[{}]|<[\p{L}][^<>\n]*>/u.test(all)) bad.push('Write the amount itself, not {c1} and no <brackets>. Without the amount, answer without it.');
  if (NEVER_WRONG.test(all)) bad.push('Nobody is never wrong. Say that you can be, and that they can check any amount on the card.');
  if (OTHERS.test(all)) bad.push('Nobody knows what other people spend or save. Leave them out.');
  // Amounts look the same everywhere in the app, so ₹१,६०८ is written ₹1,608.
  return { say: digits(unmask(say, names)), next: isScam(heard) ? [] : unmask(next, names).map(digits), bad, ...(judged?.facts.length && { said: judged.facts }) };
}
