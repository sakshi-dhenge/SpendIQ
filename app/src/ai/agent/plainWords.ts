import { asksSplit } from '../../core/sum.ts';
import type { Lang } from '../../core/types.ts';
import { cantCopy } from '../../i18n/cant.ts';
import { meaningCopy, type Word } from '../../i18n/meanings.ts';
import { borrowed } from '../../services/paid.ts';
import { saidPrices } from '../../services/parse.ts';

/** How people really say things, for the phone's own reader. The model is sent their words as they were. */

/** "Can you set my food budget to 3,000?" is a request, and says the same without its manners. */
const MANNERS = /^\s*(?:(?:hey|hi|ok(?:ay)?|so|well|look|listen|arre?|bhai|yaar|savvy|please)[\s,]+)*(?:can|could|will|would) you (?:(?:please|just|kindly|also|quickly) )*(?=\p{L})/iu;
/** "It's nearly the end of the month, can you just tell me where it went?": the question begins after "tell me". */
const LEAD_IN = /^[^?₹\d]{8,90}?[,.]\s*(?:can|could|will|would) you (?:(?:please|just|kindly|also) )*(?=tell me\b|show me\b)/i;
/** "Arre bhai, kitna uda diya?" calls out first, and neither word is a shop or a greeting. */
const CALLS = /^\s*(?:(?:arr?e+y?|yaa?r|bhai|oye|hi+|hello|hey+|namaste|namaskar|good (?:morning|afternoon|evening)|savvy|अरे|यार|भाई|अहो|अगं|नमस्ते|नमस्कार|हेलो|हॅलो)[\s,!.]+)+(?=(?:\S+\s+){2,}\S)/iu;
/** How people shorten words when they type. */
const TYPED: Record<string, string> = { hw: 'how', wht: 'what', wat: 'what', whn: 'when', whr: 'where', u: 'you', ur: 'your', r: 'are', pls: 'please', plz: 'please', abt: 'about', amt: 'amount', bal: 'balance', sal: 'salary', mnth: 'month', mth: 'month', wk: 'week', yday: 'yesterday', tmrw: 'tomorrow', tdy: 'today', spnt: 'spent', cc: 'credit card', txn: 'transaction', txns: 'transactions', wud: 'would', shud: 'should', cud: 'could', thru: 'through', bcoz: 'because' };
const SHORTENED = new RegExp(`(?<![\\p{L}\\p{M}\\d'’.])(?:${Object.keys(TYPED).join('|')})(?![\\p{L}\\p{M}\\d'’])`, 'giu');
/** "hw much on uber n ola" */
export const longhand = (heard: string) => heard.replace(SHORTENED, (w) => TYPED[w.toLowerCase()]).replace(/(?<=\p{L}{2,} )n(?= \p{L}{2,})/giu, 'and');
const SAME: [RegExp, string][] = [
  // "Is that a lot?" can be judged against the month before.
  [/^(?:(?:and|so|but) )?(?:is|was|isn['’]?t) (?:that|it|this|₹?\d[\d,]*) (?:a lot|too much|too high|high|normal|okay|ok|good|bad|much)(?: for (?:a|one) month)?\s*\??$/i, 'compare it with last month'], [/^(?:(?:kya|aur|to) )?(?:ye|yeh|itna|itne|₹?\d[\d,]*) (?:bahut |bohot )?(?:zyada|jyada|normal|theek|thik|sahi) (?:hai|h)(?: kya)?\s*\??$/i, 'pichle mahine se compare karo'],
  // "Petrol daal diya 300": the word for putting it in is also a lentil.
  [/\bdaa?l (?=d(?:i|iya|iye|iyaa|e diya)\b)/gi, ''],
  [/^(?:(?:and|so) )?(?:did|has|have|is|are) (?:my |the )?(.{3,30}?) (?:increas\w*|gone up|go up|went up|going up|rising|risen)\s*\??$/i, 'compare $1 with last month'], [/^(?:kya )?(?:mera |meri |mere )?(\S.{2,30}?) (?:badh|vadh)\w*(?: (?:gay[aie]|gaye|rah[aie]|zal\w*))?(?: (?:hai|h|aahe))?(?: (?:kya|ka))?\s*\??$/i, '$1 pichle mahine se compare karo'],
  // An evening out is paid from food.
  [/^(can|could|should|shall) (i|we) go out\b[^\d]*$/i, '$1 $2 order food'],
  [/\bmere paa?s (.{3,20}?) ke liye kitn\w* (?:hai|hain|h)\b/i, '$1 ke liye kitna bacha hai'],
  [/^.*\b(?:something|anything) (?:interesting|new|useful|i should know)\b.*$|^.*\b(?:surprise me|any insights?|give me an insight)\b.*$/i, 'compare it with last month'], [/^.*\bkuch (?:naya|interesting|khaas|khas)\b.*$/i, 'pichle mahine se compare karo'],
  // "Lu ya nahi?" asks, and its no is half of the question.
  [/\s+or not\s*[?？]*\s*$/i, '?'], [/\s+(?:ya|ki) (?:nahi\w*|na|mat|nako)\s*[?？]*\s*$/i, ' kya?'], [/\s+या (?:नहीं|ना|न)\s*[?？।]*\s*$/, ' क्या?'], [/\s+(?:की|किंवा) (?:नाही|नको)\s*[?？।]*\s*$/, ' का?'],
  [/\b(?:eat|ate|eating|eaten|dine|dined|dining) out(?:side)?\b/gi, 'spend on food'], [/\bbaa?har (?:ka )?(?:khay[aei]|khan[aei])\b/gi, 'khane par kharch'],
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
export function plainWords(heard: string): string {
  const bare = longhand(heard).replace(CALLS, '').replace(LEAD_IN, '').replace(MANNERS, '');
  const asked = bare === longhand(heard) ? bare : bare.replace(/\s*[?？]+\s*$/, /\b(?:how|what|when|where|which|who|why)\b/i.test(bare) ? '?' : '').replace(/\s+for me$/i, '');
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

/** "Ok", "hmm", "achha": nothing is asked, so nothing is missing. */
const HEARD = /^(?:(?:ok(?:ay)?|k|h+m+|achh?a|cool|nice|great|good|wow|theek|thik|hai|haa?n|yes|yeah|yep|sure|got it|bara|chhaan|ho|ठीक|है|अच्छा|हाँ|हां|बढ़िया|वाह|बरं|आहे|छान|हो)[\s,.!।]*){1,3}$/i;

/** Who she is, who made her, what it costs and where the money stays: what everybody asks an assistant first. */
const OTHER_AI = /\b(?:chat ?gpt|gpt|gemini|claude|alexa|siri|copilot|meta ai)\b|चैट ?जीपीटी|चॅट ?जीपीटी/i;
const ABOUT_HER = /\b(?:are|r) (?:you|u)\b|\b(?:tum|tu|aap|tumhi)\b|\b(?:is|yeh|ye|he) (?:this|it|he|kya)\b|\bthis\b|तुम|आप|(?<![\p{L}])तू|तुम्ही/iu;
const AN_AI = /\b(?:are|r) (?:you|u) (?:an? |really |even )*(?:ai|bot|robot|human|real(?: person)?|machine|person)\b|\b(?:tum|tu|aap|tumhi) (?:ek )?(?:ai|bot|robot|insaan|insan|asli)\b|(?:तुम|आप|तू|तुम्ही) (?:एक )?(?:AI|एआई|बॉट|रोबोट|इंसान|माणूस|खरी)/iu;
const MODEL = /\b(?:which|what|kaun ?s[ai]|kon ?s[ai]|konta|konti)\b.*\b(?:model|ai|llm)\b|\b(?:ai|sarvam)\b.*\b(?:part|here|used?|using|do|does|kya|where|kahan|how)\b|\bhow\b.*\b(?:sarvam|ai)\b|\b(?:is|does) (?:this|it) .*\b(?:ai|sarvam)\b|(?:कौन|कोणत|कहाँ|कुठे|कैसे|कसं).*(?:मॉडल|मॉडेल|AI|एआई|सर्वम|Sarvam)/iu;
const MAKER = /\bwho (?:made|built|created|designed|owns|developed|is behind)\b|\b(?:kis ?ne|kon[iy]?) (?:banay\w*|banavl\w*)\b|\b(?:made|built) by who\b|(?:किसने|कोणी) (?:बनाय|बनवल)/i;
const COSTS = /\b(?:are|is) (?:you|it|this|(?:the|this) app|spendiq) (?:free|paid)\b|\bhow much (?:do|does) (?:you|it|this|(?:the|this) app|spendiq) (?:cost|charge)\b|\b(?:free|paid) (?:hai|app|or paid)\b|(?:फ़्री|फ्री|मुफ़्त|मुफ्त|मोफत) (?:है|आहे)/i;
const SAFE = /\b(?:steal|sell|share|leak|misuse|hack|store|see|read|access|chura\w*|bech\w*)\b.*\b(?:my|mera|mere|meri|the)?\s*(?:data|money|details?|info\w*|payments?|sms|messages|bank)\b|\b(?:is|are) (?:my|this|it|the|your) ?(?:data|app|money|payments?|details?)? ?(?:safe|secure|private)\b|\b(?:privacy|safe hai|secure hai|surakshit)\b|\bcan i trust\b|\bwhere (?:is|does|do) (?:my|the) (?:data|payments?|details) (?:go|stay|stored|kept)\b|(?:डेटा|पैसे|जानकारी|माहिती).*(?:सुरक्षित|सेफ|चोर|बेच|विक)/i;
const WHOSE = /\bwhose\b.*\b(?:money|data|payments?|month|account|this)\b|\bkis ?k[aei] (?:pais\w*|data|payments?|account)\b|(?:किसके|किसका|किसकी|कोणाचे|कोणाचा) (?:पैसे|डेटा|पेमेंट|अकाउंट|खाते)/i;

const COMES_IN = /\brefund\w*\b.*\b(?:mil\w*|aay\w*|aa ga\w*|come|came|got|receive\w*|credited)\b|\b(?:got|get|receive\w*|mil\w*)\b.*\brefund\w*|\b(?:did|has|have)\b.*\b(?:sen[dt]|give|gave|given|pay|paid|transfer\w*) me\b|\b(?:how much|kitn\w*|kiti)\b.*\b(?:receive\w*|credited|came in|got from|aay[aei]|mil[aei]|bhej[aei]|aale|milale)\b(?!.*\b(?:kharch|bill)\b)|कितन\S* (?:पैसे |रुपये )?(?:आए|मिले|भेजे)|किती (?:पैसे )?(?:आले|मिळाले)/i;
const HOW_TO = /\bhow (?:do|can|to|should)\b|\b(?:kaise|kase|kasa|kashi)\b|कैसे|कसं|कसा|कसे|कशी/i;
const ADDING = /\b(?:add|enter|log|record|note|jod\w*|daal\w*|likh\w*)\b.*\b(?:payment|expense|spend\w*|kharch\w*|transaction)s?\b|\b(?:payment|expense|kharch\w*|transaction)s?\b.*\b(?:add|enter|log|jod\w*|daal\w*|dal\w*|likh\w*)\b|(?:खर्च|पेमेंट).*(?:जोड़|जोड|डाल|लिख|टाक)/i;
const SETTING = /\b(?:set|change|make|create|badl\w*|bana\w*)\b.*\b(?:budgets?|limits?)\b|\b(?:budgets?|limits?)\b.*\b(?:set|change|badl\w*|bana\w*|rakh\w*)\b|(?:बजट|बजेट).*(?:सेट|बदल|बना|ठेव)/i;
const SCANS = /\bscan\b|\bqr\b|स्कैन|स्कॅन/i;
const LOST = /\b(?:lose|lost|stolen|break|broke|change|switch)\b.*\bphone\b|\bphone\b.*\b(?:kho|gum|chori|toot|tut|harav\w*)\w*|फोन.*(?:खो|गुम|चोरी|टूट|हरव)/i;

export type Cant = { say: string; next?: string[] };
export function cantIn(heard: string, demo: boolean, lang: Lang): Cant | undefined {
  const say = cantCopy[lang];
  const t = longhand(heard).trim();
  if (LEAVE.test(t)) return { say: say.leave };
  if (HEARD.test(t)) return { say: say.heard };
  if (PAYS.test(t)) return { say: say.pays };
  const [amount] = saidPrices(t);
  if (OWED.test(t) && amount && !asksSplit(t)) { const who = OWER.exec(t); return { say: say.owed, next: [say.askFor(who?.[1] ?? who?.[2], amount)] }; }
  if (borrowed(t) && amount) return { say: say.borrowed, next: [say.giveBack(amount)] };
  if (SOURCE.test(t) || WHOSE.test(t)) return { say: demo ? say.sample : say.own };
  if (MAKER.test(t)) return { say: say.maker };
  if (!amount && HOW_TO.test(t)) { if (ADDING.test(t)) return { say: say.howAdd }; if (SETTING.test(t)) return { say: say.howLimit }; if (SCANS.test(t)) return { say: say.pays }; }
  if (!amount && COMES_IN.test(t)) return { say: say.comesIn };
  if (!amount && LOST.test(t)) return { say: say.lost };
  if (OTHER_AI.test(t) && ABOUT_HER.test(t)) return { say: demo ? say.notThem : say.notThemOwn };
  if (AN_AI.test(t)) return { say: say.anAi + (demo ? say.model : say.modelOwn) };
  if (!amount && !MONEY.test(t)) {
    if (MODEL.test(t)) return { say: demo ? say.model : say.modelOwn };
    if (COSTS.test(t)) return { say: say.free };
    if (SAFE.test(t)) return { say: say.safe };
  }
  return LIVE.test(t) && !MONEY.test(t) ? { say: say.live } : undefined;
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
