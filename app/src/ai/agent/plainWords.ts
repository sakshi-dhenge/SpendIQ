import { asksSplit } from '../../core/sum.ts';
import { askedLang } from '../../core/replyLang.ts';
import type { Lang } from '../../core/types.ts';
import { cantCopy } from '../../i18n/cant.ts';
import { scopeCopy } from '../../i18n/scope.ts';
import { meaningCopy, type Word } from '../../i18n/meanings.ts';
import { borrowed, leftIt, notMine } from '../../services/paid.ts';
import { saidPrices } from '../../services/parse.ts';
import { notHis } from './scope.ts';

/** How people really say things, for the phone's own reader. The model is sent their words as they were. */

/** "Can you set my food budget to 3,000?" is a request, and says the same without its manners. */
const MANNERS = /^\s*(?:(?:hey|hi|ok(?:ay)?|so|well|look|listen|arre?|bhai|yaar|chanakya|please)[\s,]+)*(?:can|could|will|would) you (?:(?:please|just|kindly|also|quickly) )*(?=\p{L})/iu;
/** "It's nearly the end of the month, can you just tell me where it went?": the question begins after "tell me". */
const LEAD_IN = /^[^?₹\d]{8,90}?[,.]\s*(?:can|could|will|would) you (?:(?:please|just|kindly|also) )*(?=tell me\b|show me\b)/i;
/** "Arre bhai, kitna uda diya?" calls out first, and neither word is a shop or a greeting. */
const CALLS = /^\s*(?:(?:arr+e+y?|aree+y?|are(?=,|!| (?:bhai|yaa?r|baba|suno)\b)|yaa?r|bhai|oye|hi+|hello|hey+|namaste|namaskar|good (?:morning|afternoon|evening)|chanakya|चाणक्य|अरे|यार|भाई|अहो|अगं|नमस्ते|नमस्कार|हेलो|हॅलो)[\s,!.]+)+(?=(?:\S+\s+){2,}\S)/iu;
/** How people shorten words when they type. */
const TYPED: Record<string, string> = { hw: 'how', wht: 'what', wat: 'what', whn: 'when', whr: 'where', u: 'you', ur: 'your', r: 'are', pls: 'please', plz: 'please', abt: 'about', amt: 'amount', bal: 'balance', sal: 'salary', mnth: 'month', mth: 'month', wk: 'week', yday: 'yesterday', tmrw: 'tomorrow', tdy: 'today', spnt: 'spent', cc: 'credit card', txn: 'transaction', txns: 'transactions', wud: 'would', shud: 'should', cud: 'could', thru: 'through', bcoz: 'because' };
const SHORTENED = new RegExp(`(?<![\\p{L}\\p{M}\\d'’.])(?:${Object.keys(TYPED).join('|')})(?![\\p{L}\\p{M}\\d'’])`, 'giu');
/** "hw much on uber n ola" */
export const longhand = (heard: string) => heard.replace(/\b(i|we|you|they|it|that)['’]ll\b/gi, '$1 will').replace(SHORTENED, (w) => TYPED[w.toLowerCase()]).replace(/(?<=\p{L}{2,} )n(?= \p{L}{2,})/giu, 'and');
/** Shops the microphone mishears, only where money or an order is spoken of. */
const ON_MONEY = /\b(?:spen[dt]\w*|paid|pay|order\w*|much|many|cost|bills?|budget|month|kharch\w*|kitn\w*|kiti|gaya|gele)\b|खर्च|कितन|किती|ऑर्डर/i;
const MISHEARD: [RegExp, string][] = [
  [/\b(?:sweet(?:ie|y)s?|swigg?[iey]*|swigy|sviggy|swaggy|sweegy)\b/gi, 'Swiggy'], [/\b(?:somatt?o|jomatt?o|zom+at+o|zomoto|so ?mato|zo mato)\b/gi, 'Zomato'],
  [/\b(?:blinke?t|blink it|blinkid|blankit|clinkit)\b/gi, 'Blinkit'], [/\b(?:zept[oa]|septo|jepto|zapto)\b/gi, 'Zepto'], [/\b(?:flip ?(?:cart|kart|card))\b/gi, 'Flipkart'], [/\b(?:mintra|mantra(?= (?:order|app))|mynthra)\b/gi, 'Myntra'],
  [/\b(?:rapid(?=\b(?! ?(?:fire|growth)))|rapito|rapidoo)\b/gi, 'Rapido'], [/\b(?:big basket|bigbaskit)\b/gi, 'BigBasket'],
];
export const wellHeard = (heard: string) => (ON_MONEY.test(heard) ? MISHEARD.reduce((s, [from, to]) => s.replace(from, to), heard) : heard);
const SAME: [RegExp, string][] = [
  // "Is that a lot?" can be judged against the month before.
  [/^(?:(?:and|so|but) )?(?:is|was|isn['’]?t) (?:that|it|this|₹?\d[\d,]*) (?:a lot|too much|too high|high|normal|okay|ok|good|bad|much)(?: for (?:a|one) month)?\s*\??$/i, 'compare it with last month'], [/^(?:(?:kya|aur|to) )?(?:ye|yeh|itna|itne|₹?\d[\d,]*) (?:bahut |bohot )?(?:zyada|jyada|normal|theek|thik|sahi) (?:hai|h)(?: kya)?\s*\??$/i, 'pichle mahine se compare karo'],
  // "As a chart" says how to draw it, and every answer about spending is drawn.
  [/^(?:please )?(?:show|draw|give)(?: me)? (?:my |the )?(?:spending|expenses|month|money|payments?)(?: this month)? (?:as|in|on|with) (?:a |an )?(?:pie ?)?(?:chart|graph|picture)\s*[?.]?$/i, 'where did my money go'],
  [/\s+\b(?:as|in|with|on) (?:a |an )?(?:pie ?)?(?:charts?|graphs?|table|picture)\b/gi, ''], [/^(?:show|draw|give|make)(?: me)? (?:a |an |my )?(?:pie ?)?(?:chart|graph)(?: of| for)?(?: my)?(?: (?:spending|expenses|month|money))?\s*[?.]?$/i, 'where did my money go'],
  [/^(?:please )?(?:(?:give|show|tell)(?: me)? )?(?:a |the |my )?(?:quick |short |full )?(?:summary|overview|recap|report)(?: (?:of|for) (?:my |this |the )?(?:month|spending|money|december|expenses))?\s*[?.]?$/i, 'where did my money go'], [/^(?:is|mahine) ?mahin\w* ka (?:hisab|hisaab|summary|report)(?: (?:do|dikhao|batao|bata do))?\s*$/i, 'is mahine kahan gaya paisa'],
  [/^where (?:can|could|should|do) (?:i|we) (?:cut|save|reduce|trim|find) (?:an? |another |down )?(?:extra )?((?:₹|rs\.? ?)?\d[\d,]*k?)(?: more| extra)?(?: this month)?\s*\??$/i, 'how can i save $1 more this month'],
  [/^(?:please )?(?:suggest|recommend|make|create|give)(?: me)? (?:a |some )?(?:good |new |monthly )?budgets?(?: for (?:me|next month|january))?\s*[?.]?$/i, 'plan next month budget'], [/^is (?!.*\b(?:one|gold|pass|prime|plus|black|insider|star|membership)\b)(.{3,25}?) worth it\s*\??$/i, 'how much did i spend on $1'],
  [/^how(?:['’]?s| is| are)(?: my| this)? (?:month|spending|december|january|money|finances?)(?: (?:going|looking|doing|so far))?\s*\??$/i, 'am i on track'], [/^how (?:was|were|did) (?:my )?(last month|january|february|march|april|may|june|july|august|september|october|november)(?: go)?\s*\??$/i, 'how much did i spend in $1'],
  [/^(?:so )?which (?:one|ones|of (?:them|these|those|it)) (?:should|can|could|do|must) i (?:cancel|stop|drop|cut)\s*\??$/i, 'which subscriptions do i have'], [/^(?:my |the |show (?:me )?(?:my |the )?)?top (?:\d+ )?(?:shops?|places?|merchants?|stores?|apps?)(?: (?:this|of the|of this) month)?\s*\??$/i, 'which shop got the most money this month'],
  [/^(?:toh? |aur )?(?:isme|inme|inmein|ismein|unme|unmein|in sab|in mein|is mein)(?: se)? (?:main |mai )?kya (?:band|cancel|kam) kar\S*(?: sak\S*)?(?: hoon| hu)?\s*\??$|^(?:तो |और )?(?:इसमें|इनमें|उनमें)(?: से)? (?:मैं )?क्या (?:बंद|कैंसिल|कम) कर\S*(?: सक\S*)?(?: हूँ| हूं)?\s*\??$/i, 'which subscriptions should i cancel'],
  [/^is (₹?\d[\d,]*k?) (?:too much|too high|a lot|ok(?:ay)?|fine|reasonable|alright) for (?:a |an |the )?([^?]+?)\s*\??$/i, 'can i spend $1 on $2'], [/\bshill?ak\b/gi, 'baki'],
  [/^i (?:want|need|have) to save (₹?\d[\d,]*k?)(?: (?:this month|now|more))*\s*[.!]?$/i, 'how can i save $1 more this month'], [/^(?:mujhe |muje |mujhko )?(₹?\d[\d,]*k?) (?:rupaye |rs )?bachan[aei] (?:hai|hain|h)\s*[.!]?$/i, 'is mahine $1 aur bachane hain kahan se cut karun'],
  // "Petrol daal diya 300": the word for putting it in is also a lentil.
  [/\bdaa?l (?=d(?:i|iya|iye|iyaa|e diya)\b)/gi, ''],
  [/^(?:(?:and|so) )?(?:did|has|have|is|are) (?:my |the )?(.{3,30}?) (?:increas\w*|gone up|go up|went up|going up|rising|risen)\s*\??$/i, 'compare $1 with last month'], [/^(?:kya )?(?:mera |meri |mere )?(\S.{2,30}?) (?:badh|vadh)\w*(?: (?:gay[aie]|gaye|rah[aie]|zal\w*))?(?: (?:hai|h|aahe))?(?: (?:kya|ka))?\s*\??$/i, '$1 pichle mahine se compare karo'],
  [/^(?:what(?:['’]?s| is| was) |which (?:is|was) |show (?:me )?)?(?:the |my )?(?:most expensive|costliest|priciest|biggest|largest) (?:thing|item|purchase|buy|expense)s?(?: (?:that )?(?:i|we)(?:['’]ve| have)? (?:ever )?(?:bought|made|had))?(?: this month)?\s*\??$/i, 'which payment was the biggest this month'],
  [/^(?:(?:give|show|tell) me )?(?:a |the )?(?:(?:summari[sz]e|sum up|summary of|recap(?: of)?|review(?: of)?|overview of|how was|how did) (?:my |our |the )?(?:last|past) week(?: go| look\w*)?|(?:last|past) week['’]?s? (?:summary|recap|review|report))\s*[?.]?$/i, 'how much did i spend last week'],
  [/^(?:(?:give|show|tell) me )?(?:a |the )?(?:(?:summari[sz]e|sum up|summary of|recap(?: of)?|review(?: of)?|overview of|how was|how is|how did) (?:my |our |this |the )?week(?: go(?:ing)?| look\w*)?|(?:my |the )?week(?:ly)? (?:summary|recap|review|report))\s*[?.]?$/i, 'how much did i spend this week'],
  [/^(?:(?:is|are|was|were) there |do i have |did i pay |have i paid |show me |find )?(?:any(?:thing| of)? )?(?:(?:hidden|extra|bank|secret|sneaky|unknown) (?:charges?|fees?|costs?)|(?:unusual|weird|strange|odd|suspicious|fishy|wrong) ?(?:payments?|charges?|spending)?)(?: or (?:charges?|fees?))?(?: (?:in|with|about|on) (?:my |the )?\w+(?: \w+)?)?(?: this month)?\s*\??$/i, 'anything odd this month'],
  [/^(?:(?:so|ok(?:ay)?|then|and|but)[\s,]+)*(?:what (?:are you (?:good at|for|able to do)|(?:else |all |things )?can you (?:do|help(?: me)? with)|do you do)|how (?:can|do|will|could) you help(?: me)?)(?: (?:for me|exactly|here|then))?\s*[?.]*$/i, 'what can you do?'],
  [/^(?:(?:so|ok(?:ay)?|and|but)[\s,]+)*(?:what(?:['’]?s| is)|who(?:['’]?s| is)) (?:eating|draining|killing|taking|burning)(?: up| away)? (?:(?:all|most|so much) )?(?:of )?my (?:money|salary|pay|wallet|savings)\s*[?.]*$/i, 'where does my money go'],
  // "How do I fix that?" after something was high.
  [/^(?:(?:so|and|but|ok(?:ay)?)[\s,]+)*(?:how (?:do|can|should|to) (?:i |we )?|help me )(?:fix|control|improve|solve) (?:it|that|this)\s*[?.]?$/i, 'how can i save more'], [/^(?:(?:to|toh|aur|ok)\s+)*(?:isko|usko|ise|use|isse|ye|yeh|isey|usey) (?:kaise )?(?:kam|theek|thik|control|fix) (?:kaise )?kar\w*(?: (?:hai|hu|hoon|sakte hain))?\s*[?.]?$/i, 'aur kaise bachau'], [/^(?:(?:तो|और)\s+)*(?:इसको|उसको|इसे|उसे|यह) (?:कैसे )?(?:कम|ठीक) (?:कैसे )?कर\S*(?: (?:है|हूँ))?\s*[?？।]?$/, 'और कैसे बचाऊँ'],
  [/^(?:where|what)(?:['’]?s| is) the (?:biggest |main )?(?:risk|danger)(?: in (?:it|that|this))?\s*\??$/i, 'what is my biggest risk'],
  // "Kal kitna kharch hua?" and then "aaj kitna kar sakta hoon?"
  [/^(?:(?:aur|to|toh|ok)\s+)*(?:aaj|abhi) kitna (?:kar|karu|karoon) ?(sak\w*)?(?: (?:hu|hoon|hun|hai|hain|h))?\s*\??$/i, 'aaj kitna kharch kar sakta hoon'],
  // "Tonight" says when, and not that they ask about what today cost.
  [/^((?:can|could|should|may|shall) (?:i|we) (?:order|buy|get|have|eat|take|book)\b(?:(?!\d).)*?)\s+(?:tonight|today|now|right now)\s*\??$/i, '$1?'], [/^(?:aaj|abhi|aaj raat) ((?:(?!\d).)*?\b(?:mangwa|manga|order kar|kharid|le) ?(?:lu|loon|lun|sakt[aei] hu|sakt[aei] hoon)(?: kya)?)\s*\??$/i, '$1?'],
  [/^how (?:much|expensive|costly|big)(?: of)?(?: for)? (an?|the) (.{2,30}?) (?:can|could|should) i (?:afford|buy|get)\s*\??$/i, 'how much can i spend on $1 $2'],
  [/^(?:i )?(?:(?:just|finally) )?(?:got|received|have got) (?:paid|(?:my )?salary)(?: (?:today|just now|yesterday|now))?\s*[.!]?$|^(?:my )?salary (?:(?:is|has|just|got) )*(?:here|credited|arrived|come|came|in)(?: today)?\s*[.!]?$/i, 'what can i afford'], [/^(?:meri )?(?:salary|pagar|tankhwah) (?:aa ?ga\w+|aayi|mil ga\w+)(?: (?:hai|h))?\s*[.!]?$/i, 'kitna extra hai mere paas'],
  [/^what (?:should|can|do) i do with (?:it|that|this|the money|my (?:salary|money))\s*\??$/i, 'what should i do'], [/^what(?:['’]?s| is) my (?:biggest|main|worst) (?:problem|mistake|issue|leak|weakness)\s*\??$/i, 'how can i save more'],
  [/^(?:so )?(?:should|can|shall|may) i (?:take|get|have) (?:a|an|another|one more) (?:personal |home |car |bike |education )?(?:loan|emi)\s*\??$/i, 'what will be left next month'], [/^(?:kya )?(?:main |mai )?(?:ek |ek aur )?(?:personal |home |car )?loan (?:le )?(?:lu|loon|lun|sakt[ai] hu)(?: kya)?\s*\??$/i, 'agle mahine kitna bachega'],
  // An evening out is paid from food.
  [/^(can|could|should|shall) (i|we) go out\b[^\d]*$/i, '$1 $2 order food'],
  [/\bmere paa?s (.{3,20}?) ke liye kitn\w* (?:hai|hain|h)\b/i, '$1 ke liye kitna bacha hai'],
  [/^.*\b(?:something|anything) (?:interesting|new|useful|i should know)\b.*$|^.*\b(?:surprise me|any insights?|give me an insight)\b.*$/i, 'compare it with last month'], [/^.*\bkuch (?:naya|interesting|khaas|khas)\b.*$/i, 'pichle mahine se compare karo'],
  // "Lu ya nahi?" asks, and its no is half of the question.
  [/\s+or not\s*[?？]*\s*$/i, '?'], [/\s+(?:ya|ki) (?:nahi\w*|na|mat|nako)\s*[?？]*\s*$/i, ' kya?'], [/\s+या (?:नहीं|ना|न)\s*[?？।]*\s*$/, ' क्या?'], [/\s+(?:की|किंवा) (?:नाही|नको)\s*[?？।]*\s*$/, ' का?'],
  [/\b(?:eat|ate|eating|eaten|dine|dined|dining) out(?:side)?\b/gi, 'spend on eating out'], [/\bbaa?har (?:ka )?(?:khay[aei]|khan[aei])\b/gi, 'bahar khane par kharch'],
  [/\b(yesterday|today|tonight)['’]s\b/gi, '$1'],
  [/\b(?:i(?:['’]ve| have)? )?still (?:got|have)(?: left)?(?: to (?:play with|spend|use))?\b|\b(?:got )?(?:left )?to play with\b/gi, 'left to spend'],
  [/\b(?:(?:my|meri|mer[ai]|mazh?[ai]|majh?[ai]) )?(?:salary|pagar|tankhwah) (?:khat[ae]?m|khallas|sam?pl\w*|(?:is |got )?(?:over|finished))\b(?: (?:ho ?gay[aie]|zal\w*|ka))?|(?:(?:मेर[ीा]|माझा) )?(?:पगार|सैलरी|तनख़?्वाह) (?:संपल\S*|खत्म|ख़त्म)(?: (?:हो गई|हो गया|का))?/gi, 'how much is left'],
  // "19 dec ko kya kya liya" asks what was spent that day.
  [/\bkya(?: kya)? (?:liy[aei]|kharid[aei]|khareed[aei]|khay[aei]|mangay[aei]|order kiya)\b/gi, 'kitna kharch hua'], [/क्या(?:[- ]क्या)? (?:लिया|ख़?रीदा|खाया|मँगाया|मंगाया)/g, 'कितना खर्च हुआ'], [/काय(?:[- ]काय)? घेतलं/g, 'किती खर्च झाला'],
  // "Is it going up?" is this month beside the last one.
  [/^(?:(?:and|so) )?(?:is|are) (?:it|they|that|my spending|the spending) (?:going |getting |still )*(?:up|down|higher|lower|more|less|increasing|rising|worse|better)(?: or \w+)?\s*\??$/i, 'compare it with last month'], [/^(?:(?:aur|kya) )?(?:yeh? |mera )?(?:kharch\w* )?badh? rah[aei] (?:hai|h)(?: kya)?\s*\??$/i, 'pichle mahine se compare karo'],
  // "Lunch 180, swiggy nahi canteen" is for the canteen.
  [/(\d[\d,]*)[\s,]+(\p{L}+) (?:se )?(?:nahi\w*|nahin)[\s,]+(\p{L}+)\s*$/iu, '$1 $3'], [/(\d[\d,]*)[\s,]+not (?:from |at )?(\p{L}+)[\s,]+(?:from |at |but )?(\p{L}+)\s*$/iu, '$1 $3'],
  // Going about town has no word of its own in the budgets.
  [/\b(?:getting around|commut(?:e|es|ing))\b|\b(?:aa?n[ae]|ana) ?-?(?:jaa?n[ae])\b/gi, 'travel'], [/आ[नव][ेा][- ]?जा[नव][ेा]/g, 'सफ़र'], [/(?:येण्या|जाण्या|ये|जा)[- ]?(?:जाण्या|येण्या|जा|ये)(?=वर|साठी|त|\s)/g, 'प्रवासा'],
  // "Don't add it, I'm only asking" says that what came before it is no payment.
  [/^.*\b(?:add|note|log|likh\w*|jod\w*) (?:mat|na) kar\w*[,.]?\s*(?:(?:bas|sirf) )?(?:(?:pooch|puch) rah[ai] (?:hu|hoon|hun)[,.]?\s*)?(?=\S)/i, ''],
  [/\b(?:chuck|splurg|blow|blew|burn)(?:ed|t|n|ing)?\b(?= (?:on|at)\b)/gi, 'spent'],
];
/** "460, actually sorry, it was 640": the amount they put right in the same breath is the one they mean. */
const ITSELF = /(?:₹|rs\.? ?)?\d[\d,]*(?: (?:rupees|rs|रुपये|रुपए))?[\s,.]+(?:(?:oh|no|wait|sorry|actually|i mean|make that|arre|nahi+n?|matlab|नहीं|नाही|मतलब|अरे|सॉरी)[\s,.]+)+(?:(?:it|that) (?:was|is) |make (?:it|that) |it['’]s )?(?=(?:₹|rs\.? ?)?\d)/i;
/** "24/12 ko kitna gaya?" is a day. "12/3" by itself could be a sum. */
const MONTH_NAMES = 'January February March April May June July August September October November December'.split(' ');
const dated = (s: string) => s.replace(/(?<![\d/])(\d{1,2})[/-](\d{1,2})(?:[/-]\d{2,4})?(?![\d/])/g, (all, d: string, m: string, at: number) => (+d >= 1 && +d <= 31 && +m >= 1 && +m <= 12 && (/\b(?:on|for|from|since|till)\s*$/i.test(s.slice(0, at)) || /^\s*(?:ko|ka|ki|se|la|tak|को|का|की|से|ला|चा|चं)(?=\s|$)/i.test(s.slice(at + all.length))) ? `${d} ${MONTH_NAMES[+m - 1]}` : all));
export function plainWords(heard: string): string {
  heard = wellHeard(heard);
  const bare = dated(longhand(heard)).replace(CALLS, '').replace(LEAD_IN, '').replace(MANNERS, '');
  const asked = bare === dated(longhand(heard)) ? bare : bare.replace(/\s*[?？]+\s*$/, /\b(?:how|what|when|where|which|who|why)\b/i.test(bare) ? '?' : '').replace(/\s+for me(?=\s*\?*$)/i, '');
  return SAME.reduce((s, [from, to]) => s.replace(from, to), asked.replace(ITSELF, '')).trim();
}

/** Things he never does, can't know, or that change nothing. */
const PAYS = /(?<!\p{L})(?:bill|rent|emi|kiraya|loan|बिल|किराया|ईएमआई)(?!\p{L})(?!.*\b(?:kab|kaise|kitn\w*|kya|kyu\w*|agar|if|yaad)\b)(?!.*(?:कब|कैसे|कितन|क्या|अगर|याद)).*(?<!\p{L})(?:bhar|chuka|pay kar|jama kar|भर|चुका|जमा कर) (?:do|de|dijiye|dena|दो|दीजिए|देना)\s*(?:na|please|abhi|ना)?\s*[.!]?$|\b(?:bhejo|bhej (?:do|de|dijiye)|transfer kar(?:o| do| de))\b(?=.*\d)|\d.*\b(?:bhejo|bhej (?:do|de|dijiye)|transfer kar(?:o| do| de))\b|^(?:please )?(?:send|transfer|pay)\b(?=.*(?:₹|\d))(?!.*\b(?:how|what|month|every)\b)|^(?:please )?(?:pay|clear|settle) (?:off )?(?:my|the) (?:\S+ ){0,3}(?:bill|rent|emi|dues?|loan)\s*(?:(?:for me|now|today|right now|please)\s*)*[.!]?$|^(?:please )?recharge\b(?!.*\b(?:kab|kitn\w*|hua|kiti|kadhi|when|how|due)\b)|^(?:please )?(?:order|book) (?:me|us|a|an|some)\b|^(?:please )?(?:order|book) (?!kar|kya|kitn|history|total|count|was|is|on|from)\p{L}+(?: \p{L}+)?\s*[.!]?$|(?:को|ko) ₹?\d[\d,]*(?: \S+)? (?:भेज|ट्रांसफर|bhej|transfer)\S* ?(?:do|दो|dena|देना|dijiye|दीजिए)?[.।]?$|ला ₹?\d[\d,]*(?: \S+)? पाठव\S*[.]?$/iu;
/** "Pay my card bill", which their own bank or card app does. */
export const asksToPayBill = (heard: string) => PAYS.test(longhand(heard).trim()) && /\b(?:bill|rent|emi|dues?|loan|kiraya)\b|बिल|किराया|ईएमआई/i.test(heard) && !saidPrices(heard).length;
const OWED = /\b(?:owes?|owed) me\b|\bhas(?:n['’]?t| not) paid me back\b|\bmujhe\b.*\b(?:den[ae]|lautan[ae]) (?:hain?|h)\b|मुझे .*(?:देने|लौटाने) (?:हैं|है)|मला .*(?:द्यायचे|देणं) आहे/i;
const OWER = /\b(\p{Lu}\p{L}+) (?:still )?owes? me\b|^(\p{L}+) (?:ko|को) (?:mujhe|मुझे)/u;
const LIVE = /\b(?:weather|mausam|baa?rish|paus|forecast for (?:today|tomorrow)|temperature|raining|cricket|match score|news|traffic|pnr|running late|on time|delayed|(?:train|flight) status)\b|मौसम|बारिश|पाऊस|हवामान|क्रिकेट|समाचार|बातम्या/i;
const MONEY = /\b(?:spen[dt]|paid|cost|budget|goal|goa|save|bill|salary|card)\b|खर्च|बजट|बजेट|बिल/i;
const SOURCE = /\b(?:real|actual|fake|dummy|sample|demo|made[- ]up|invented)\b.*\b(?:payments?|data|money|transactions?|numbers?|month|bank)\b|\b(?:payments?|data|numbers?|month|transactions?)\b.*\b(?:real|fake|dummy|sample|demo|made[- ]up|invented)\b|\bhow (?:do|did|would|can) you (?:know|get|see|find)\b(?!.* about me)|\bwhere (?:do|did) you (?:get|read|see)\b|\b(?:tumhe|aapko) (?:ye |yeh )?kaise (?:pata|maa?loom)\b|\b(?:asli|nakli)\b.*\b(?:data|payments?)\b|(?:असली|नकली|नक़ली|खरं|खरा|खोट[ाी])(?=.*(?:डेटा|पेमेंट|है|आहे))|(?:तुम्हें|आपको) .*कैसे (?:पता|मालूम)|तुला .*कसं (?:कळ|माहीत|समज)/i;
const LEAVE = /^(?:(?:no|nah|nope|nahi|nahin|nako|नहीं|नाही|नको)[,.! ]+)?(?:leave (?:it|that|them)(?: (?:as (?:it|they) (?:is|are)|alone|be))?|never ?mind|forget (?:it|that)|no thanks?(?: you)?|not now|reh?ne do|jaa?ne do|रहने दो|रहने दीजिए|जाने दो|राहू (?:दे|द्या)|असू (?:दे|द्या))[.!। ]*$|^(?:no|nah|nope|nahi|nahin|nako|नहीं|नाही|नको)[.!। ]*$/i;

/** "Ok", "hmm", "achha": nothing is asked, so nothing is missing. */
const HEARD = /^(?:(?:ok(?:ay)?|k|h+m+|achh?a|cool|nice|great|good|wow|theek|thik|hai|haa?n|yes|yeah|yep|sure|got it|bara|chhaan|ho|ठीक|है|अच्छा|हाँ|हां|बढ़िया|वाह|बरं|आहे|छान|हो)[\s,.!।]*){1,3}$/i;

/** Who he is, who made him, what it costs and where the money stays: what everybody asks an assistant first. */
const OTHER_AI = /\b(?:chat ?gpt|gpt|gemini|claude|alexa|siri|copilot|meta ai)\b|चैट ?जीपीटी|चॅट ?जीपीटी/i;
/** "Are you better than ChatGPT?" */
const BESIDE_AI = /\b(?:better|smarter|than|vs|versus|instead|compared?|difference|differ|different|why not|behtar|accha|achha|alag|fark|farak|se)\b|बेहतर|अच्छ|अलग|फ़?र्क|(?<![\p{L}])से(?![\p{L}\p{M}])|चांगल|पेक्षा|वेगळ|फरक/iu;
const ABOUT_HER = /\b(?:are|r) (?:you|u)\b|\b(?:tum|tu|aap|tumhi)\b|\b(?:is|yeh|ye|he) (?:this|it|he|kya)\b|\bthis\b|तुम|आप|(?<![\p{L}])तू|तुम्ही/iu;
const AN_AI = /\b(?:are|r) (?:you|u) (?:an? |really |even )*(?:ai|bot|robot|human|real(?: person)?|machine|person)\b|\b(?:tum|tu|aap|tumhi) (?:ek )?(?:ai|bot|robot|insaan|insan|asli)\b|(?:तुम|आप|तू|तुम्ही) (?:एक )?(?:AI|एआई|बॉट|रोबोट|इंसान|माणूस|खरी)/iu;
const MODEL = /\b(?:which|what|kaun ?s[ai]|kon ?s[ai]|konta|konti)\b.*\b(?:model|ai|llm)\b|\b(?:ai|sarvam)\b.*\b(?:part|here|used?|using|do|does|kya|where|kahan|how)\b|\bhow\b.*\b(?:sarvam|ai)\b|\b(?:is|does) (?:this|it) .*\b(?:ai|sarvam)\b|(?:कौन|कोणत|कहाँ|कुठे|कैसे|कसं).*(?:मॉडल|मॉडेल|AI|एआई|सर्वम|Sarvam)/iu;
const MAKER = /\bwho (?:made|built|created|designed|owns|developed|is behind)\b|\b(?:kis ?ne|kon[iy]?) (?:banay\w*|banavl\w*)\b|\b(?:made|built) by who\b|(?:किसने|कोणी) (?:बनाय|बनवल)/i;
const COSTS = /\b(?:are|is) (?:you|it|this|(?:the|this) app|spendiq) (?:free|paid)\b|\bhow much (?:do|does) (?:you|it|this|(?:the|this) app|spendiq) (?:cost|charge)\b|\b(?:free|paid) (?:hai|app|or paid)\b|(?:फ़्री|फ्री|मुफ़्त|मुफ्त|मोफत) (?:है|आहे)/i;
/** "Do you send my payments to an AI?" Only the phone knows what really goes, so no model answers it. */
const GOES_OUT = /\b(?:send|sent|sending|share|shared|sharing|upload\w*|give|go(?:es)?|going|bhej\w*|jaa?t[aei])\b.*\b(?:ai|sarvam|servers?|cloud|anyone|anybody|companies|company|internet|outside|third part\w*|kisi ko|bahar)\b|\bwhat (?:does|do|can) (?:the )?(?:ai|sarvam|you|chanakya) (?:see|know about me|send|read)\b|(?:भेज|जात[ाेी]).*(?:AI|एआई|सर्वम|सर्वर|बाहर|किसी को)|(?:AI|एआई|सर्वम|सर्वर|बाहेर|कोणाला).*(?:भेज|पाठव|जात|दिस|दिख)/i;
const SAFE = /\b(?:steal|sell|share|leak|misuse|hack|store|see|read|access|chura\w*|bech\w*)\b.*\b(?:my|mera|mere|meri|the)?\s*(?:data|money|details?|info\w*|payments?|sms|messages|bank)\b|\b(?:is|are) (?:my|this|it|the|your) ?(?:\w+ ){0,3}(?:safe|secure|private)\b(?! (?:to|place))|\b(?:privacy|safe hai|secure hai|surakshit)\b|\bcan i trust\b|\bwhere (?:is|does|do) (?:my|the) (?:data|payments?|details) (?:go|stay|stored|kept)\b|(?:डेटा|पैसे|जानकारी|माहिती).*(?:सुरक्षित|सेफ|चोर|बेच|विक)/i;
const WHOSE = /\bwhose\b.*\b(?:money|data|payments?|month|account|this)\b|\bkis ?k[aei] (?:pais\w*|data|payments?|account)\b|(?:किसके|किसका|किसकी|कोणाचे|कोणाचा) (?:पैसे|डेटा|पेमेंट|अकाउंट|खाते)/i;

/** A question about the language itself. */
const LANGUAGES = /\b(?:can|do) (?:you|u) (?:speak|understand|know|talk)\b.*\b(?:hindi|marathi|english|hinglish|tamil|telugu|kannada|malayalam|bengali|bangla|gujarati|punjabi|odia)\b|\b(?:hindi|marathi|english) (?:aati|aata|yete|yeta|samajh\w*|samajt\w*|bolte|bolti)\b|\b(?:which|what|how many|other|more) languages?\b|\blanguages?\b.*\b(?:speak|support|know|understand)\b|\b(?:speak|support|know|understand|talk|answer|reply|bol\w*|baat|batao)\b.*\b(?:kannada|tamil|telugu|bengali|bangla|gujarati|punjabi|malayalam|odia|urdu|assamese|konkani|bhojpuri)\b|\b(?:kannada|tamil|telugu|bengali|bangla|gujarati|punjabi|malayalam|odia|urdu|assamese|konkani|bhojpuri)\b.*\b(?:speak|support|know|bol\w*|baat|batao|mein|me)\b|कौन ?सी भाषा|किती भाषा|कोणत्या भाषा/i;
/** "What makes you different?", "why should I use this?" */
const WHY_THIS = /\b(?:what makes (?:you|this|it|spendiq)|how (?:are|is) (?:you|this|it|spendiq))\b.*\b(?:different|special|better|unique)\b|\bwhy (?:should|would) (?:i|we|anyone|someone) (?:use|need|install|download|try) (?:you|this|it|spendiq)\b|\bwhat(?:['’]?s| is) (?:so )?(?:special|different|unique|new) (?:about|in|with) (?:you|this|it|spendiq|the app)\b|\bwhat (?:does|is) (?:this app|spendiq|the app)(?: do| for| about)?\s*\??$|\b(?:ye|yeh|is) app\b.*\b(?:kya|kyu\w*|kaise)\b|\baap (?:mein|me) (?:kya )?(?:khaas|khas|alag)\b|(?:यह|ये|हे) (?:ऐप|ॲप).*(?:क्या|क्यों|काय|का)/i;
/** What a page on the internet knows, and their payments don't. */
const WEB = /\b(?:gold|silver|petrol|diesel|dollar|usd|bitcoin|crypto|nifty|sensex|repo|share|stock|fd|loan|interest)\b.*\b(?:prices?|rates?|today|now|inr|kitn[ei] k[aie]|bhav|bhaav|bhaw)\b|\b(?:usd|dollars?|euros?) (?:to|in|mein) (?:inr|rupees?)\b|\b(?:offers?|coupons?|promo ?codes?|discounts?|sales?|deals?)\b.*\b(?:on|at|in|pe|par|mein|today|now|running)\b|\b(?:any|best|kya|koi) (?:offers?|coupons?|deals?|discounts?)\b|(?:सोने|चाँदी|पेट्रोल|डॉलर|सोन्या)\S* (?:का|की|चा|चे)? ?(?:भाव|दाम|रेट|दर)|(?:ऑफ़?र|कूपन).*(?:है|आहे)/i;
/** Things to compare across shops. */
export const PRICES = /\b(?:cheap(?:est|er)?|lowest price|best price|compare prices?|sast[aei]|swast|find me|where (?:can|do|should) i (?:buy|get)|kahan? (?:se )?(?:lu|le|milega|milegi)|best (?:\S+ ){1,3}under)\b|सस्त|स्वस्त|कहाँ (?:से )?(?:लूँ|मिले)|कुठे (?:मिळ|घेऊ)/i;
const COMES_IN = /^\s*(?:i )?(?:just )?(?:got|received) (?:₹|rs\.? ?)?\d[\d,]*k? from\b|\brefund\w*\b.*\b(?:mil\w*|aay\w*|aa ga\w*|come|came|got|receive\w*|credited)\b|\b(?:got|get|receive\w*|mil\w*)\b.*\brefund\w*|\b(?:did|has|have)\b.*\b(?:sen[dt]|give|gave|given|pay|paid|transfer\w*) me\b|\b(?:how much|kitn\w*|kiti)\b.*\b(?:receive\w*|credited|came in|got from|aay[aei]|mil[aei]|bhej[aei]|aale|milale)\b(?!.*\b(?:kharch|bill)\b)|कितन\S* (?:पैसे |रुपये )?(?:आए|मिले|भेजे)|किती (?:पैसे )?(?:आले|मिळाले)/i;
const HOW_TO = /\bhow (?:do|can|to)\b|\b(?:kaise|kase|kasa|kashi)\b|कैसे|कसं|कसा|कसे|कशी/i;
const ADDING = /\b(?:add|enter|log|record|note|jod\w*|daal\w*|likh\w*)\b.*\b(?:payment|expense|spend\w*|kharch\w*|transaction)s?\b|\b(?:payment|expense|kharch\w*|transaction)s?\b.*\b(?:add|enter|log|jod\w*|daal\w*|dal\w*|likh\w*)\b|(?:खर्च|पेमेंट).*(?:जोड़|जोड|डाल|लिख|टाक)/i;
const SETTING = /\b(?:set|change|make|create|badl\w*|bana\w*)\b.*\b(?:budgets?|limits?)\b|\b(?:budgets?|limits?)\b.*\b(?:set|change|badl\w*|bana\w*|rakh\w*)\b|(?:बजट|बजेट).*(?:सेट|बदल|बना|ठेव)/i;
const NEW_GOAL = /\b(?:set|change|make|create|add|start|new|another|second|naya|nay[ai]|nav[aei]n?|badl\w*|bana\w*)\b.*\bgoals?\b|\bgoals?\b.*\b(?:change|badl\w*|bana\w*|set)\b|\bmy (?:new )?goal is\b|\b(?:i am|i['’]?m|want to start|start) saving for (?:an?|my|our)\b|(?:नया|नई|नवं|नवीन|दूसरा).*(?:लक्ष्य|ध्येय|गोल)|(?:लक्ष्य|ध्येय|गोल).*(?:बदल|बना)/i;
const SCANS = /\bscan\b|\bqr\b|स्कैन|स्कॅन/i;
const LOST = /\b(?:lose|lost|stolen|break|broke|change|switch)\b.*\bphone\b|\bphone\b.*\b(?:kho|gum|chori|toot|tut|harav\w*)\w*|फोन.*(?:खो|गुम|चोरी|टूट|हरव)/i;

/** What is in the kitchen, or what they should eat. Nothing here can know it, and a guess would be about their home and not their money. */
const AT_HOME = /\b(?:at|in) (?:home|the (?:fridge|kitchen|house))\b|\bghar (?:pe|par|mein|me)\b|\b(?:which|what) (?:groceries|grocery items|ration)\b|\bwhat (?:should|can|do) i (?:cook|eat|make for)\b|\bkya (?:banau|banaun|khau|khaun|pakau)\b|घर (?:पर|पे|में) |घरी |क्या (?:बनाऊँ|खाऊँ|पकाऊँ)|काय (?:बनवू|खाऊ|करू जेवायला)/iu;
/** "When I open Swiggy, tell me...": a message kept for an app. */
const ON_OPENING = /(?:\b(?:when(?:ever)?|if|jab|agar|jar|jevha)\b|जब|अगर|जर|जेव्हा).*(?:\b(?:open|khol\w*|khul\w*|ughad\w*)\b|खोल|खुल|उघड).*(?:\b(?:tell|say|show|remind|bol\w*|bata\w*|dikha\w*|yaad|sang\w*)\b|बोल|बता|दिखा|याद|सांग)|(?:\b(?:tell|say to|remind|warn) me\b).*\b(?:when(?:ever)?|if) i open\b|उघड\S* की .*सांग/iu;
/** A sum, a payment that was made, or an account to open is about money after all. */
const ABOUT_MONEY = /\b(?:how much|kitn\w*|kiti|did i|order(?:ed)?|deposit|account|fd|khata)\b|कितन|किती|खाता|खातं/i;

export type Cant = { say: string; next?: string[]; /** He turns to something of their month after it. */ turns?: true };
/** What he can say of the app itself. A model would only guess at it, so the phone says it with AI on too. `alone`: a demo with no server behind it. */
export function aboutApp(heard: string, demo: boolean, alone: boolean, lang: Lang): Cant | undefined {
  const say = cantCopy[lang];
  const t = longhand(heard).trim();
  const [amount] = saidPrices(t);
  if (SOURCE.test(t) || WHOSE.test(t)) return { say: demo ? say.sample : say.own };
  if (MAKER.test(t)) return { say: /\b(?:sarvam|ai|model|llm)\b|सर्वम|मॉडल|मॉडेल/i.test(t.replace(MAKER, '')) ? `${say.maker} ${alone ? say.model : say.modelOwn}` : say.maker };
  if (LANGUAGES.test(t) && !askedLang(t)) return { say: say.languages };
  if (!ABOUT_MONEY.test(t) && ON_OPENING.test(t)) return { say: say.onOpening };
  if (!amount && WHY_THIS.test(t)) return { say: (OTHER_AI.test(t) && say.whyNotAi) || say.why };
  if (!amount && HOW_TO.test(t)) { if (ADDING.test(t)) return { say: say.howAdd }; if (SETTING.test(t)) return { say: say.howLimit }; if (SCANS.test(t)) return { say: say.pays }; }
  if (!amount && LOST.test(t)) return { say: say.lost };
  if (!amount && OTHER_AI.test(t) && BESIDE_AI.test(t)) return { say: say.whyNotAi || say.why };
  if (OTHER_AI.test(t) && ABOUT_HER.test(t)) return { say: alone ? say.notThem : say.notThemOwn };
  if (AN_AI.test(t)) return { say: say.anAi + (alone ? say.model : say.modelOwn) };
  if (!amount && GOES_OUT.test(t) && !/\bhow much\b|\bkitn\w*|\bkiti\b|\bdid i\b|कितन|किती/i.test(t) && /\b(?:my|mera|mere|meri|data|details?|payments?|you|the|ai|sarvam|chanakya)\b|मेर|माझ|डेटा|पेमेंट/i.test(t)) return { say: say.safe };
  if (!amount && SAFE.test(t) && /\bdata\b|\bprivacy\b|\bbank details\b|डेटा/i.test(t)) return { say: say.safe };
  if (!amount && !MONEY.test(t)) {
    if (MODEL.test(t)) return { say: alone ? say.model : say.modelOwn };
    if (COSTS.test(t)) return { say: say.free };
    if (SAFE.test(t)) return { say: say.safe };
  }
  return undefined;
}

export function cantIn(heard: string, demo: boolean, lang: Lang): Cant | undefined {
  const say = cantCopy[lang];
  const t = longhand(heard).trim();
  if (LEAVE.test(t)) return { say: say.leave };
  if (HEARD.test(t) || !/[\p{L}\d]/u.test(t) || (askedLang(t) && t.split(/\s+/).length <= 5 && !/\d/.test(t) && !MONEY.test(t))) return { say: say.heard };
  if (PAYS.test(t)) return { say: say.pays };
  const [amount] = saidPrices(t);
  if (OWED.test(t) && amount && !asksSplit(t)) { const who = OWER.exec(t); return { say: say.owed, next: [say.askFor(who?.[1] ?? who?.[2], amount)] }; }
  if (leftIt(t) && !amount && !/[?？]/.test(t) && !/\b(?:how|what|when|which|kitn\w*|kiti|kya|if|agar)\b|कितन|किती|क्या|काय/i.test(t)) return { say: say.leave };
  if (notMine(t) && !leftIt(t)) return { say: say.notMine };
  if (borrowed(t) && amount) return { say: say.borrowed, next: [say.giveBack(amount)] };
  if (NEW_GOAL.test(t) && !/\b(?:how|what|when|if|kitn\w*|kab|kaise)\b|कितन|कब|कैसे|किती|कधी/i.test(t)) return { say: say.newGoal };
  const about = aboutApp(t, demo, demo, lang);
  if (about) return about;
  if (!amount && !MONEY.test(t) && !ABOUT_MONEY.test(t) && AT_HOME.test(t)) return { say: say.atHome };
  if ((!amount || /^\s*(?:i )?(?:just )?(?:got|received)\b/i.test(t)) && COMES_IN.test(t)) return { say: say.comesIn };
  if (notHis(t)) return { say: scopeCopy[lang].notHis, turns: true };
  return LIVE.test(t) && !MONEY.test(t) ? { say: say.live } : undefined;
}

/** For when no server was asked. One that didn't answer can be asked again. */
export function onlineIn(heard: string, demo: boolean, lang: Lang): Cant | undefined {
  const t = longhand(heard);
  return WEB.test(t) && !/\b(?:did|have|was|spen[dt]|paid|my|mera|mere|meri|kharch\w*|ja\w*|gay[aei]|dala|bhar\w*)\b|मेर|माझ|खर्च/i.test(t) ? { say: cantCopy[lang][demo ? 'web' : 'webOwn'] } : undefined;
}

const ASKS_MEANING = /\b(?:what(?:['’]?s| is| are| does| do)|explain|meaning|mean|matlab|define|tell me about|kya (?:hai|hota|hoti)|mhanje|better|or|ya|vs|versus|how (?:does|do|is|to|can|much)|should|kitna hona|kitn[aei] (?:hona )?chahiye|lagta|lagti)\b|मतलब|म्हणजे|क्या|समझा|समजाव|कैसे|कसं|किंवा| या |कितन\S* (?:होना |रखना )?चाहिए|किती (?:असाव|हव|पाहिजे)/i;
const DIFFER = /\bdiffer\w*|\bf[ae]r[ak]k?\b|\bantar\b|अंतर|फ़?र्क|फ़र्क़|फरक/i;
const WORDS: [Word, RegExp][] = [
  ['card_or_upi', /\bcards?\b.*\b(?:or|ya|vs|versus|ki|kinva)\b.*\bupi\b|\bupi\b.*\b(?:or|ya|vs|versus|ki|kinva)\b.*\bcards?\b|कार्ड.*(?:या|की|किंवा).*(?:UPI|यूपीआई|यूपीआय)|(?:UPI|यूपीआई|यूपीआय).*(?:या|की|किंवा).*कार्ड/i],
  ['sip_or_fd', /\b(?:sip|mutual funds?)\b.*\b(?:or|vs|versus|ya|ki|better)\b.*\b(?:fd|fixed deposits?)\b|\b(?:fd|fixed deposits?)\b.*\b(?:or|vs|versus|ya|ki|better)\b.*\b(?:sip|mutual funds?)\b|(?:एसआईपी|एसआयपी|SIP).*(?:या|की|किंवा).*(?:एफ ?डी|FD)|(?:एफ ?डी|FD).*(?:या|की|किंवा).*(?:एसआईपी|एसआयपी|SIP)/i],
  ['minimum', /\bminimum (?:due|payment|amount)\b|\bcards?\b.*\b(?:interest|late|byaa?j|vyaa?j)\b|\b(?:interest|late|byaa?j|vyaa?j)\b.*\bcards?\b|मिनिमम ड्यू|कार्ड.*(?:ब्याज|व्याज)/i],
  ['sip_or_fd', /\b(?:fd|fixed deposits?)\b.*\b(?:or|ya|vs|better)\b.*\b(?:sip|mutual funds?|index funds?)\b/i],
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
  if (word === 'minimum' && !/\b(?:mean\w*|explain|only|just|happens?|matlab|interest|late|byaa?j|vyaa?j)\b|मतलब|म्हणजे|सिर्फ़?|फक्त|ब्याज|व्याज/i.test(heard)) return undefined;
  return word && meaningCopy[lang][word];
}
