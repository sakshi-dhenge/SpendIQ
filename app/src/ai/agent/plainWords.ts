import { asksSplit } from '../../core/sum.ts';
import type { Lang } from '../../core/types.ts';
import { cantCopy } from '../../i18n/cant.ts';
import { meaningCopy, type Word } from '../../i18n/meanings.ts';
import { saidPrices } from '../../services/parse.ts';

/** How people really say things, for the phone's own reader. The model is sent their words as they were. */

/** "Can you set my food budget to 3,000?" is a request, and says the same without its manners. */
const MANNERS = /^\s*(?:(?:hey|hi|ok(?:ay)?|so|well|look|listen|arre?|bhai|yaar|savvy|please)[\s,]+)*(?:can|could|will|would) you (?:(?:please|just|kindly|also|quickly) )*(?=\p{L})/iu;
/** "It's nearly the end of the month, can you just tell me where it went?": the question begins after "tell me". */
const LEAD_IN = /^[^?₹\d]{8,90}?[,.]\s*(?:can|could|will|would) you (?:(?:please|just|kindly|also) )*(?=tell me\b|show me\b)/i;
/** "Arre bhai, kitna uda diya?" calls out first, and neither word is a shop or a greeting. */
const CALLS = /^\s*(?:(?:arr?e+y?|yaa?r|bhai|oye|अरे|यार|भाई|अहो|अगं)[\s,!]+)+(?=(?:\S+\s+){2,}\S)/iu;
const SAME: [RegExp, string][] = [
  [/\b(yesterday|today|tonight)['’]s\b/gi, '$1'],
  [/\b(?:i(?:['’]ve| have)? )?still (?:got|have)(?: left)?(?: to (?:play with|spend|use))?\b|\b(?:got )?(?:left )?to play with\b/gi, 'left to spend'],
  // Going about town has no word of its own in the budgets.
  [/\b(?:getting around|commut(?:e|es|ing))\b|\b(?:aa?n[ae]|ana) ?-?(?:jaa?n[ae])\b/gi, 'travel'], [/आ[नव][ेा][- ]?जा[नव][ेा]/g, 'सफ़र'], [/(?:येण्या|जाण्या|ये|जा)[- ]?(?:जाण्या|येण्या|जा|ये)(?=वर|साठी|त|\s)/g, 'प्रवासा'],
  // "Don't add it, I'm only asking" says that what came before it is no payment.
  [/^.*\b(?:add|note|log|likh\w*|jod\w*) (?:mat|na) kar\w*[,.]?\s*(?:(?:bas|sirf) )?(?:(?:pooch|puch) rah[ai] (?:hu|hoon|hun)[,.]?\s*)?(?=\S)/i, ''],
  [/\b(?:chuck|splurg|blow|blew|burn)(?:ed|t|n|ing)?\b(?= (?:on|at)\b)/gi, 'spent'],
];
/** "460, actually sorry, it was 640": the amount they put right in the same breath is the one they mean. */
const ITSELF = /(?:₹|rs\.? ?)?\d[\d,]*(?: (?:rupees|rs|रुपये|रुपए))?[\s,.]+(?:(?:oh|no|wait|sorry|actually|i mean|make that|arre|nahi+n?|matlab|नहीं|नाही|मतलब|अरे|सॉरी)[\s,.]+)+(?:(?:it|that) (?:was|is) |make (?:it|that) |it['’]s )?(?=(?:₹|rs\.? ?)?\d)/i;
export function plainWords(heard: string): string {
  const bare = heard.replace(CALLS, '').replace(LEAD_IN, '').replace(MANNERS, '');
  const asked = bare === heard ? heard : bare.replace(/\s*[?？]+\s*$/, /\b(?:how|what|when|where|which|who|why)\b/i.test(bare) ? '?' : '').replace(/\s+for me$/i, '');
  return SAME.reduce((s, [from, to]) => s.replace(from, to), asked.replace(ITSELF, '')).trim();
}

/** Things she never does, can't know, or that change nothing. */
const PAYS = /\b(?:bhejo|bhej (?:do|de|dijiye)|transfer kar(?:o| do| de))\b(?=.*\d)|\d.*\b(?:bhejo|bhej (?:do|de|dijiye)|transfer kar(?:o| do| de))\b|^(?:please )?(?:send|transfer|pay)\b(?=.*(?:₹|\d))(?!.*\b(?:how|what|month|every)\b)|^(?:please )?(?:pay|clear|settle) (?:off )?(?:my|the) (?:\S+ ){0,3}(?:bill|rent|emi|dues?|loan)\s*(?:(?:for me|now|today|right now|please)\s*)*[.!]?$|^(?:please )?recharge\b|^(?:please )?(?:order|book) (?:me|us|a|an|some)\b|(?:को|ko) ₹?\d[\d,]*(?: \S+)? (?:भेज|ट्रांसफर|bhej|transfer)\S* ?(?:do|दो|dena|देना|dijiye|दीजिए)?[.।]?$|ला ₹?\d[\d,]*(?: \S+)? पाठव\S*[.]?$/i;
const OWED = /\b(?:owes?|owed) me\b|\bhas(?:n['’]?t| not) paid me back\b|\bmujhe\b.*\b(?:den[ae]|lautan[ae]) (?:hain?|h)\b|मुझे .*(?:देने|लौटाने) (?:हैं|है)|मला .*(?:द्यायचे|देणं) आहे/i;
const OWER = /\b(\p{Lu}\p{L}+) (?:still )?owes? me\b|^(\p{L}+) (?:ko|को) (?:mujhe|मुझे)/u;
const LIVE = /\b(?:weather|mausam|baa?rish|paus|forecast for (?:today|tomorrow)|temperature|raining|cricket|match score|news|traffic|pnr|running late|on time|delayed|(?:train|flight) status)\b|मौसम|बारिश|पाऊस|हवामान|क्रिकेट|समाचार|बातम्या/i;
const MONEY = /\b(?:spen[dt]|paid|cost|budget|goal|goa|save|bill|salary|card)\b|खर्च|बजट|बजेट|बिल/i;
const SOURCE = /\b(?:real|actual|fake|dummy|sample|demo|made[- ]up|invented)\b.*\b(?:payments?|data|money|transactions?|numbers?|month|bank)\b|\b(?:payments?|data|numbers?|month|transactions?)\b.*\b(?:real|fake|dummy|sample|demo|made[- ]up|invented)\b|\bhow (?:do|did|would|can) you (?:know|get|see|find)\b(?!.* about me)|\bwhere (?:do|did) you (?:get|read|see)\b|\b(?:tumhe|aapko) (?:ye |yeh )?kaise (?:pata|maa?loom)\b|\b(?:asli|nakli)\b.*\b(?:data|payments?)\b|(?:असली|नकली|नक़ली|खरं|खरा|खोट[ाी])(?=.*(?:डेटा|पेमेंट|है|आहे))|(?:तुम्हें|आपको) .*कैसे (?:पता|मालूम)|तुला .*कसं (?:कळ|माहीत|समज)/i;
const LEAVE = /^(?:(?:no|nah|nope|nahi|nahin|nako|नहीं|नाही|नको)[,.! ]+)?(?:leave (?:it|that|them)(?: (?:as (?:it|they) (?:is|are)|alone|be))?|never ?mind|forget (?:it|that)|no thanks?(?: you)?|not now|reh?ne do|jaa?ne do|रहने दो|रहने दीजिए|जाने दो|राहू (?:दे|द्या)|असू (?:दे|द्या))[.!। ]*$|^(?:no|nah|nope|nahi|nahin|nako|नहीं|नाही|नको)[.!। ]*$/i;

export type Cant = { say: string; next?: string[] };
export function cantIn(heard: string, demo: boolean, lang: Lang): Cant | undefined {
  const say = cantCopy[lang];
  const t = heard.trim();
  if (LEAVE.test(t)) return { say: say.leave };
  if (PAYS.test(t)) return { say: say.pays };
  const [amount] = saidPrices(t);
  if (OWED.test(t) && amount && !asksSplit(t)) { const who = OWER.exec(t); return { say: say.owed, next: [say.askFor(who?.[1] ?? who?.[2], amount)] }; }
  if (SOURCE.test(t)) return { say: demo ? say.sample : say.own };
  return LIVE.test(t) && !MONEY.test(t) ? { say: say.live } : undefined;
}

const ASKS_MEANING = /\b(?:what(?:['’]?s| is| are| does| do)|explain|meaning|mean|matlab|define|tell me about|kya (?:hai|hota|hoti)|mhanje|better|or|vs|versus|how (?:does|do|is))\b|मतलब|म्हणजे|क्या|समझा|समजाव|कैसे|कसं|किंवा| या /i;
const DIFFER = /\bdiffer\w*|\bf[ae]r[ak]k?\b|\bantar\b|अंतर|फ़?र्क|फ़र्क़|फरक/i;
const WORDS: [Word, RegExp][] = [
  ['sip_or_fd', /\b(?:sip|mutual funds?)\b.*\b(?:or|vs|versus|ya|ki|better)\b.*\b(?:fd|fixed deposits?)\b|\b(?:fd|fixed deposits?)\b.*\b(?:or|vs|versus|ya|ki|better)\b.*\b(?:sip|mutual funds?)\b|(?:एसआईपी|एसआयपी|SIP).*(?:या|की|किंवा).*(?:एफ ?डी|FD)|(?:एफ ?डी|FD).*(?:या|की|किंवा).*(?:एसआईपी|एसआयपी|SIP)/i],
  ['minimum', /\bminimum (?:due|payment|amount)\b|मिनिमम ड्यू/i],
  ['emi', /\b(?:no[- ]?cost )?emis?\b|ईएमआई|ईएमआय/i], ['sip', /\bsips?\b|एसआईपी|एसआयपी/i], ['fd', /\bfds?\b|\bfixed deposits?\b|एफ ?डी|फिक्स्ड डिपॉ/i],
  ['fund', /\b(?:mutual|index) funds?\b|म्यूचुअल फंड|म्युच्युअल फंड|इंडेक्स फंड/i], ['cushion', /\bemergency (?:fund|money)\b|इमरजेंसी फंड|इमर्जन्सी फंड/i],
  ['score', /\bcredit score\b|\bcibil\b|क्रेडिट स्को|सिबिल/i], ['inflation', /\binflation\b|\bmehnga[iy]\b|महंगाई|महागाई/i], ['term', /\bterm (?:insurance|plan|life)\b|टर्म इंश्यो|टर्म इन्शु/i],
];
/** "What is a SIP?" The words are ready in three languages, so nobody waits for the AI, or is sent away without it. */
export function meaningIn(heard: string, lang: Lang): string | undefined {
  if (!(ASKS_MEANING.test(heard) || DIFFER.test(heard)) || saidPrices(heard).length || /\b(?:my|mine|mera|meri|mere|i am|i['’]m|am i|do i|i have|i pay)\b|मेर[ाेी]|माझ/i.test(heard)) return undefined;
  // What a rate is today is on a page, not here.
  if (/\b(?:rates?|right now|today|now|current|latest)\b|(?:ब्याज|व्याज) ?दर|रेट|आज/i.test(heard)) return undefined;
  const word = WORDS.find(([, r]) => r.test(heard))?.[0];
  // "EMI aur SIP mein kya difference hai?" is answered by what each of them is.
  const two = DIFFER.test(heard) ? WORDS.filter(([w, r]) => w !== 'sip_or_fd' && r.test(heard)).slice(0, 2) : [];
  if (two.length > 1 && word !== 'sip_or_fd') return two.map(([w]) => meaningCopy[lang][w]).join('\n\n');
  // "What is the minimum due?" is about their own card. What it means is another question.
  if (word === 'minimum' && !/\b(?:mean\w*|explain|only|just|happens?|matlab)\b|मतलब|म्हणजे|सिर्फ़?|फक्त/i.test(heard)) return undefined;
  return word && meaningCopy[lang][word];
}
