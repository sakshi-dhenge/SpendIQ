import type { AskRoute } from '../core/ask.ts';
import { dayKey } from '../core/money.ts';
import { dayIn, digits } from '../core/when.ts';
import { guessCategory, itemIn, parsePurchase, readAmount } from './parse.ts';
import type { CategoryHint } from './types.ts';

/** One spelling for each word, so a list below holds it once: no nukta, and ँ written as ं. */
const plain = (s: string) => s.normalize('NFD').replace(/\u093c/g, '').normalize('NFC').replace(/ँ/g, 'ं').toLowerCase();
const wordsOf = (s: string) => plain(digits(s)).split(/[^\p{L}\p{M}\d]+/u).filter(Boolean);

/** They say the money has gone. */
const PAID = /^(dalwa(?:ya|yi|ye)|bharwa(?:ya|yi|ye)|mang(?:wa)?ay[aei]|डलवाय[ाी]|भरवाय[ाी]|मँगवाय[ाी]|मंगवाय[ाी]|मँगाय[ाी]|मंगाय[ाी]|paid|spent|sent|transferred|lent|loaned|dal[aei]|dalwaya|डाल[ाेी]|bhej[aei]|bheji|bhejdiye|bhar[aei]|bharl[aei]|भेजे|भेजा|भेजी|भरा|भरल[ाेी]|पाठवल[ाेी]|bought|ordered|gave|took|cost|di[ya]+|diye|lag[aei]|kharid[aei]|liya|khay[aei]|kiy[ae]|hu[ae]|gaye|dil[aei]|lagl[aei]|ghetl[aei]|kel[aei]|zhale|jhale|zale|bharle|दिए|दिये|दिया|लगे|लगा|लगी|खरीद[ाेी]|लिया|खाया|खाई|किया|किए|किये|हुआ|हुए|गए|गये|दिल[ाेी]|दिलं|लागल[ाेी]|घेतल[ाेी]|घेतलं|केल[ाेी]|झाल[ाेी]|भरले)$/;
/** A question, a "no", money that came in, or a whole week of spending. None of these is one payment. */
const NOT_ONE = /^(can|could|should|shall|will|would|if|how|what|when|where|why|which|is|are|does|did|afford|okay|left|kya|kitn[aei]|kab|kahan|kaise|kyu|kyun|kyon|chahiye|sakt[aei]|chal(eg|ti|ta)\w*|hoga|kiti|क्या|कितन[ाेी]|किती|कब|कहां|कैसे|क्यों|चाहिए|सकत[ाेी]|चलेग[ाी]|चालेल|होगा|received|refund|salary|income|mujhe|mujhko|mila|mile|मुझे|मला|मिला|मिले|मिळाले|week|month|hafte|hafta|mahine|हफ्ते|हफ्ता|महीने|महिन्यात|आठवड्यात)$/;
const FROM_SOMEONE = /\b(gave|paid|sent) me\b/;
/** Without a verb it is a payment only when nothing says they still want it, are looking for it, or are changing or measuring something. */
const NOT_YET = /^(want|need|find|show|search|compare|cheap(er|est)?|prices?|up|dhund\w*|dikha\w*|sast[aei]|track|iphone|pixel|galaxy|ढूंढ.*|दिखा.*|सस्त[ाेी]|दाम|किंमत|भाव|buy|get|order|pay|send|transfer|add|move|set|save|make|cancel|remind|book|it|only|instead|maybe|about|more|less|under|below|within|upto|andar|sirf|then|len[aei]|lun?|loon|lo|le|kar(u|un|oon|o|na|ni)?|den[aei]|hain?|hoon|bhej|mang(wa|va)\w*|goal|goa|trip|लेन[ाेी]|लूं|लो|ले|कर(ूं|ना|नी|ो|ू)?|देन[ाेी]|है|हैं|हूं|आहे|भेज|मंगवा.*|घे|घेऊ|घ्यायच.*|हव[ाेी]|पाहिजे|जोड|डाल|अंदर|सिर्फ|फक्त|गोवा|ट्रिप|लक्ष्य|ध्येय|kg|gm?s?|grams?|ml|l|lit(re|er)s?|packs?|pcs|pieces?|size|साइज|[gt]b|inch|km|min(ute)?s?|hours?|am|pm|baje|बजे|वाजता)$|(eg[ai]|enge|[uo]ng[ai]|ेग[ाी]|एग[ाी]|ेंगे|ूंग[ाी])$/;
/** Around the thing they paid for, and never part of its name. */
const AROUND = /^(transfer|i|we|my|the|an?|on|at|to|in|for|of|just|today|tonight|now|had|last|morning|afternoon|evening|night|yesterday|maine|mene|main|hu?mne|abhi|aaj|kal|kaal|subah|dopahar|shaa?m|raat|ne|ko|par|pe|mein|me|se|ke|ka|ki|la|liye|mi|kharch|आज|कल|काल|अभी|आत्ता|सुबह|दोपहर|शाम|रात|सकाळी|दुपारी|संध्याकाळी|रात्री|मैंने|मैने|हमने|मी|आम्ही|ने|को|पर|पे|में|से|के|का|की|लिए|ला|वर|साठी|खर्च)$/;
const AND = /^(and|aur|or|n|और|आणि)$/;
/** Somebody else's money, or none at all: "my friend spent 500", "office treat", "I paid nothing for lunch". */
const NOT_MINE = /^\s*(?:my |the |our )?(?:friends?|brother|sister|mom|mum|mother|dad|father|wife|husband|boss|office|company|team|roommates?|flatmates?|colleagues?|cousins?|he|she|they|someone|somebody)\b(?:(?!\b(?:me|i|my)\b).)*\b(?:spent|paid|bought|ordered|covered|treated)\b|\b(?:office|company|friend|boss)(?:['’]s)? treat\b|\btreated (?:me|us)\b|\b(?:paid|spent|bought|cost(?: me)?) nothing\b|\bgot it (?:for )?free\b|\b(?:did ?n['’]?o?t|did not) (?:buy|pay|spend|order)\b|\bkuch (?:nahi|nahin) (?:kharid\w*|liy[ae]|kharch\w*|mangay\w*)|\b(?:dost|doston|bhai|didi|papa|mummy|maa|office|company|boss) ne (?:mujhe )?(?:₹?\d[\d,]* )?(?:diy[ae]|diye|bhar[ae]|pay kiya|khilaya)\b|कुछ नहीं (?:ख़?रीद|लिया|खर्च)|काहीच (?:घेतलं|खर्च)/i;
export const notMine = (text: string) => NOT_MINE.test(text) && !/[?？]/.test(text) && !/\b(?:how|what|why|when|which|if|kitn\w*|kya|agar)\b/i.test(text);

/** Rent and loans are kept apart from the budgets, so they never go into one by a guess. */
const APART = /^(rent|emi|kiraya|loan|किराया|भाडं|ईएमआई|लोन)$/;

/** Money kept for later, which is a plan even when the keeping is done: "1200 dinner ke liye alag rakh diye". */
const ASIDE = /^(plan|planning|reserve|aside|keep|rakh\w*|alag|रख.*|अलग|ठेव.*|वेगळ.*|प्लान|बुक)$/;
const NO = /^(don|dont|not|never|mat|nahi|nahin|nako|naka|मत|नहीं|नही|नाही|नको|नकोस|नका)$/;
const YESTERDAY = /^(yesterday|kaal|काल|कालच.*)$/;
const SMALL = 200;
const hasPaid = (ws: string[]) => ws.some((w) => PAID.test(w));

/** "I almost paid 850 but put them back", "पिज़्ज़ा नहीं मँगाया": nothing was bought, so nothing is written down as spent. */
const LEFT_IT = /\b(?:almost|nearly) (?:paid|bought|ordered|got|spent|took|booked)\b|\b(?:was|were) (?:about|going) to (?:pay|buy|order|get|spend|book)\b|\bput (?:it|them|that|those|these) (?:back|down)\b|\b(?:didn['’]?t|did not|never) (?:buy|order|get|take|book)\b|\bwalked away\b|\b(?:i |we )?(?:just )?skipped\b|\b(?:count|log|add|note) (?:it|that|this) as (?:a )?skip\w*|\b(?:wap[ae]s|vapas) rakh\w*|\bchh?od (?:diy[aei]|di)\b|\b(?:nahi\w*|nahin) (?:kharid[aei]|liy[aei]|li|mangay[aei]|mangwaya|order kiya)\b|\bparat thev\w*|वापस रख|(?:छोड़|छोड़) दि|नहीं (?:खरीद|ख़रीद|लिय|लिए|ली(?![\p{L}\p{M}])|मँगाय|मंगाय|मँगवाय|मंगवाय)|परत ठेव|सोडून दिल|(?:घेतल|मागवल)[ाेी]?(?:ं)? ?ना(?:ही|हीत)/iu;
export const leftIt = (text: string) => LEFT_IT.test(text);

/** Money that came from somebody and has to go back. It is neither spent nor earned. */
const BORROWED = /\bborrow(?:ed|ing)?\b|\budhaa?r\b(?!.*\b(?:diy[aei]|chuka\w*|lauta\w*|wapas)\b)|\b(?:lent|loaned) me\b|उधार(?!.*(?:दिय|दिए|चुका|लौटा|वापस))|उसने (?:घेतल|पैसे)/iu;
export const borrowed = (text: string) => BORROWED.test(text);

/** They told us about money that has left: "auto ke 60 diye", "chai 20". Nothing when it is a question, a plan or a wish. */
export function paidIn(text: string, cats: CategoryHint[], now = new Date()): Extract<AskRoute, { kind: 'log' }> | undefined {
  const ws = wordsOf(text);
  const paid = hasPaid(ws);
  // "I have 500 in cash" is what they own.
  if (!paid && /\b(?:i|we)(?:['’]ve| have)(?: got)?\b|\b(?:mere|hamare|majhya|aamchya) ?(?:paa?s|kade)\b|मेरे पास|माझ्याकडे/i.test(text)) return undefined;
  if (leftIt(text) || borrowed(text) || notMine(text) || text.includes('?') || ws.some((w) => ASIDE.test(w) || NO.test(w)) || ws.some((w) => NOT_ONE.test(w)) || (!paid && ws.some((w) => NOT_YET.test(w))) || FROM_SOMEONE.test(ws.join(' '))) return undefined;
  // "Rahul ne 500 diye" is money that came in. "Main ne" is them.
  if (ws.some((w, i) => /^(ne|ने)$/.test(w) && !/^(main?|hu?m|मैं|हम)$/.test(ws[i - 1] ?? ''))) return undefined;

  // "Kal" is both yesterday and tomorrow, and only the verb says which.
  // "Auto 60 kal", a few rupees and no verb, is how a small spend is noted down.
  const kal = ws.some((w) => /^(kal|कल)$/.test(w));
  const noted = kal && !paid && ws.length <= 4 && (readAmount(ws.filter((w) => !/^(kal|कल)$/.test(w)).join(' ')) ?? SMALL) < SMALL && !!guessCategory(text, cats);
  const yesterday = ws.some((w) => YESTERDAY.test(w)) || ws.join(' ').includes('last night') || (paid && kal) || noted;
  const { on, rest } = dayIn(yesterday ? ws.filter((w) => !YESTERDAY.test(w) && !/^(kal|कल)$/.test(w)).join(' ') : text, now);
  if (on && dayKey(on) !== dayKey(now)) return undefined;
  const amount = readAmount(rest);
  if (!amount) return undefined;

  if (!guessCategory(text, cats) && ws.some((w) => APART.test(w))) return undefined;
  const thing = parsePurchase(text, cats).item;
  const names = (thing === 'This purchase' ? [] : thing.split(' ')).filter((w) => !AROUND.test(plain(w)) && !PAID.test(plain(w)))
    .filter((w, i, all) => !AND.test(plain(w)) || (i > 0 && i < all.length - 1));
  // Marathi writes "for" onto the word: "ऑटोला" is about an "ऑटो".
  const bare = names.map((w) => { const stem = w.replace(/(ला|साठी|वर)$/, ''); return stem !== w && stem.length > 1 && guessCategory(stem, cats) ? stem : w; });
  const phrase = bare.join(' ');
  const categoryId = guessCategory(text, cats) ?? guessCategory(phrase, cats);
  if (!paid && (!names.length || names.length > (categoryId ? 3 : 2))) return undefined;
  const item = bare.length > 0 && bare.length <= (paid ? 2 : 3) && (!categoryId || itemIn(phrase, cats)) ? phrase : itemIn(phrase, cats);
  return { kind: 'log', amount, ...(categoryId && { categoryId }), ...(item && { item: /^[A-Z][^A-Z]*$/.test(item) ? item.toLowerCase() : item }), ...(yesterday && { yesterday }) };
}

/** Whether a sentence says that something was paid, so a day still to come can't be recorded as money gone. */
export const saysPaid = (text: string) => hasPaid(wordsOf(text));
/** "Plan my weekend under 1,000" asks for help. Nothing was chosen that money could be kept for. */
const PLANS_TIME = /\bplan(?:ning)? (?:(?:out|me|for|my|our|the|a|this|next|coming) )*(?:week ?end|week|day|evening|month)\b|\bweek ?end (?:ka |ke liye |cha )?plan\b|वीकेंड (?:का |के लिए |चा )?प्लान/i;
export const setsAside = (text: string) => !PLANS_TIME.test(text) && wordsOf(text).some((w) => ASIDE.test(w));
export const saysNo = (text: string) => !/^\s*(?:but |and |so |ok )?why not\s*[?.!]*\s*$/i.test(text) && wordsOf(text).some((w) => NO.test(w));
/** "Yesterday" counts only if they said it. */
export const saysYesterday = (text: string) => { const ws = wordsOf(text); return ws.some((w) => YESTERDAY.test(w) || /^(kal|कल)$/.test(w)) || ws.join(' ').includes('last night'); };
