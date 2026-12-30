import type { AskRoute } from '../core/ask.ts';
import { pastIn, spelled, type Past } from '../core/when.ts';
import { financeWord } from '../core/things.ts';
import { brandIn } from '../core/where.ts';
import { GENERAL, guessCategory, readAmount } from './parse.ts';
import type { CategoryHint } from './types.ts';

/** What the phone reads in a question by itself, whichever route was picked for it. */

export const LEFT = /\bleft\b|\bremaining\b|\bbalance\b|\bbach(a|e|i|ta|te|ega|enge)?\b|\bbaa?ki\b|\bbaaki\b|\bshill?ak\b|\bur(la|le|li|lay)\b|बच(ा|े|ी|ता|ते|ेगा|ेंगे)?(?=[\s?।.,]|$)|उर(ल|त)|शिल्लक|बाकी|बैलेंस|बॅलन्स/;
/** The three facts at the top of Home, asked aloud. */
const BANK = /\b(bank|account|khat[ae])\b|बैंक|बँक|खात[ाेय]|अकाउंट/;
const BALANCE = /\bbalance\b|\bnet worth\b|\bhow much (?:money )?do (?:i|we) have\b|\bmere paa?s kitn\w*|\bmajhyakade kiti\b|मेरे पास कितन|माझ्याकडे किती|बैलेंस|बॅलन्स/;
const CARD = /\b(credit )?card\b|कार्ड/;
const OWED = /\b(bill|dues?|owe|owed|outstanding|limit)\b|बिल|बकाया|थकबाकी/;
const CAN_SAVE = /\bhow much (can|could|should) (i|we) (save|put away)\b|\bfree to save\b|\bkitn\w* (paisa |paise )?bacha? (sakt|pa)|कितन\S* (पैसे |पैसा )?बचा (सकत|पा)|किती (पैसे )?वाचव(ू|ता)/;
function heldIn(t: string): 'bank' | 'card' | 'free' | undefined {
  if (CAN_SAVE.test(t)) return 'free';
  if (GONE.test(t.replace(/\bpay\b/g, ' ')) && !OWED.test(t)) return undefined;
  if (CARD.test(t) && (OWED.test(t) || HOW_MUCH.test(t))) return 'card';
  return BALANCE.test(t) || (BANK.test(t) && (HOW_MUCH.test(t) || LEFT.test(t))) ? 'bank' : undefined;
}
const SAVED = /\bsaved\b|\bdid i save\b|\bbach(ay|aa|ae)\w*|बचाय|बचाए|वाचव(ल|ू)|वाचल|\bvachav|\bvachl\w*/;
const GONE = /\b(spent|spend|spending|paid|pay|bought|buy|gave|give|cost|went|gone)\b|\bkharch\w*|\b(gay[aei]|gaye|ud[ai]\w*|lag[ae]|laga|diy[ae]|diye|kiy[ae]|hu[ae]|aa?y[ai]|gel[aei]|zal[aei]|jhal[aei])\b|खर्च|(आय|आल|गय|गए|उड़|उड|लग|दिय|दिए|गेल|लागल|दिल|झाल)[\u0900-\u097f]*/;
const HOW_MUCH = /\bhow much\b|\bhow many\b|\bwhat (did|have) (i|we)\b|\bwhat('s| is| was) my\b|\bkitn\w*|\bkiti\b|कितन|किती|\bkharcha?\b|खर्च|\bspent\b|\bspend(ing)?\b/;
/** Money still to go, which nothing in the past answers. */
const AHEAD = /\b(can|could|should|will|would|shall|need|afford|sakt[aei]|sak[ue]|chahiye|chahie|lagega|lagenge|lagtil|lagel|hoga)\b|सकत|शक|चाहिए|पाहिजे|लागेल|लागतील|लगेगा|लगेंगे|होगा/;
const WHY = /\bwhy\b|\bkyu|\bkyo|क्यों|क्यूँ|\bका\s*\?/;
const VERSUS = /\b(compare|vs|versus|zyada|more|jyada|jast)\b|ज्यादा|ज़्यादा|तुलना|जास्त/;
const WHERE = /\bwhere\b.*\b(money|salary|it all|spend|spent)\b|\b(pais[ae]|salary|kharch)\b.*\bkaha?n?\b|(पैस|सैलरी|पगार|खर्च).*(कहाँ|कहां|कुठे)/;
const MOST = /\bmost\b|\bhighest\b|\bsabse\b|zyada|सबसे|ज़्यादा|ज्यादा|जास्त/;
export const BIGGEST = /\b(biggest|largest|highest|most expensive|costliest)\b|\bsabse (bad[aei]|meh[ae]?ng[aei])\b|\bsarvat moth|सबसे (बड़|बड|महंग|महँग)|(सगळ्यात|सर्वात) (मोठ|महाग)/;
export const GOAL = /\bsaving (?:up )?for\b|\bkis(?:ke)? liye bach\w*|किस(?:के)? लिए बचा|कशासाठी (?:\S+ )?वाचव|\bgoal|\bgoa\b|trip|ट्रिप|(?<!\bso )\bfar\b|kitna door|गोव|लक्ष्य|कितनी दूर|किती दूर|ध्येय/;
const TELL_ME = /\b(remind|alarm)\b|yaad dila|याद दिला|आठवण/;
const BUYING = /\b(buy|get|order)\b|\b(le|kharid|khareed|mangwa) (sak\w+|l[uo]n?|lu|loon)\b|\b(len[aei]|kharidn[aei]|mangwan[aei]) (hai|hain|h|chahiye)\b|(ले|खरीद) (सक|लूं|लूँ|लू)|(लेन|खरीदन)[ाेी] (है|हैं|चाहिए)|घेऊ|घ्यायच|विकत/;
/** "Can I afford a trip to Bali?" The whole of it is the thing, and only its price is missing. */
const AFFORD = /\bcan (?:i|we) (?:really |even )?afford (?:a |an |the |this |that |to buy (?:a |an |the )?)?(?!it\b|to\b|this\b|that\b)(\p{L}[^?\d]{2,30}?)(?: (?:this|next|right|now|today|tonight|yet)\b.*)?\s*\??$/iu;
/** "Can I buy a MacBook?" is weighed by its price too. What is left for shopping says nothing about it. */
const COSTLY = /\b(?:can|could|may) (?:i|we) (?:buy|get|order|afford)\b.*\b(?:macbook|laptop|computer|iphone|ipad|tablet|smart ?phone|phone|tv|television|fridge|refrigerator|washing machine|ps ?5|playstation|xbox|camera|sofa|bike|scooter|scooty|car|apple watch|drone|treadmill)\b(?! (?:cover|case|charger|cable|rental|wash|service|recharge|bill|stand|bag))/;
const SHOULD_BUY = /\b(?:should|shall) (?:i|we) (?:buy|get|order)\b|\bthinking (?:of|about) (?:buying|getting)\b/;
const NOT_A_THING = /\b(shares?|stocks?|crypto|bitcoin|gold|mutual|funds?|sip|loan|insurance)\b|शेयर|शेअर|सोना|सोनं|लोन|कर्ज/;
/** "Can I go to a concert for 3000", "gift for mom 1500?" */
const MAY_I = /^(?:(?:so|ok(?:ay)?|and|then) )*(?:can|could|should|may|shall) (?:i|we)\b(?!.*\b(?:save|invest|repay|lend|give|send|transfer|keep|reach|earn|get back|withdraw)\b)/;
const ASKS_ELSE = /\b(?:upar|neeche|niche|above|over|below|under|than|zyada|jyada|jast|kam|payments?|spends?|kharch\w*|baki|left|saved?|goal|budgets?|sure|how|what|when|where|which|who|why|did|was|were|if|is|are|do|does|save|kitn\w*|kab|kaha\w*|kaun\w*|kyu\w*|kaise|agar|kiti|kadhi|kuthe)\b|कितन|कब|कह|कौन|क्यों|कैसे|अगर|किती|कधी|कुठे|जर|ऊपर|वर(?=\s|$)|नीचे|ज़्यादा|ज्यादा|जास्त|कम|खर्च|पेमेंट/;
const GOING = /\b(jan[ae]|karn[aei]|len[aei]|dekhn[aei]) (hai|h|hain)\b|\b(want to|going to|planning)\b|(जान|करन|देखन|लेन)[ाेी] है|(जायच|करायच|बघायच|घ्यायच)/;

const TALK: [RegExp, Extract<AskRoute, { kind: 'talk' }>['about']][] = [
  [/\bhow (can|do|should|to) (i |we )?save\b|\bsave (more|money)\b|\bdo to save\b|\b(kaise|kase) (bacha|vachav)|\bbachat kaise|कैसे बचा|(कसे|कशी|कसं) वाचव|बचत कैसे|खर्च (कसा|कशी|कसे) कमी/, 'save'],
  [/\bwhat should (?:i|we) do(?: (?:now|today|next|first|this month))?\s*\??\s*$|\b(?:any|give me|some|a) (?:good |money |saving )?(?:advice|tips?|suggestions?)\b|\bhelp me save\b|\bwhere (?:can|could|should|do) (?:i|we) save\b|\bspend less\b|\bkaha\w* (?:\w+ )?bach[au]\w*|(?:कहाँ|कहां) (?:\S+ )?बचा|कुठे (?:\S+ )?वाचव|\bba?cha(?:ne|t) k[aei] tari\w*|(?:बचाने|बचत) (?:का|के|की) (?:तरीक|टिप)|(?:वाचवायच|बचतीच)\S* (?:मार्ग|उपाय)|\bwhat (?:can|could|should) (?:i|we) (?:skip|cut|cut down|stop|reduce)\s*\??\s*$|\b(?:ab|aaj) (?:kya|kay) kar\w*|(?:अब|आज|आता) (?:क्या करूँ|क्या करूं|काय करू)|(?:कोई|एखाद[ाी]) (?:सलाह|सुझाव|टिप|सल्ला)/, 'save'],
  [/\b(am i|are we) (doing|okay|ok|on track|fine)\b|\bhow am i doing\b|\bmonth kaisa\b|\b(?:kaisa|kaise|kaisi) (?:kar|chal) rah\w*|\bmahin[ae] kaisa\b|\bsab theek\b|महीना कैसा|महिना कसा/, 'okay'],
  [/\bwho (are|r) (you|u)\b|^(?:help(?: me)?|madad|start|test(?:ing)?|menu|मदद|मदत)\s*[!?.]*$|\bk(?:ya|ay)(?: k(?:ya|ay))? (?:kar|karu) (?:sak|shak)\w*(?: (?:ho|hain?|aahe))?\s*\??$|\bwho am i (?:talking|speaking|chatting) (?:to|with)\b|\bwhat (?:can|could|should|do) i ask\b|\bwhat (are|can) you\b|\b(tum|aap|tu) (kaun|kon|kya)\b|\bkaun ho\b|\byour name\b|(तुम|आप|तू) (कौन|क्या)|(तू|तुम्ही) (कोण|काय)/, 'who'],
  [/\bjokes?\b|chutkula|चुटकुल|विनोद|जोक/, 'joke'],
  [/^(ok |okay |great |many )?(thanks|thank|thx|tysm|shukriya|dhanya\w*|शुक्रिया|धन्यवाद|थैंक|आभार)/, 'thanks'],
  [/^(hi+|hello|hey+|hii|yo|namaste|namaskar|hola|good (morning|afternoon|evening|night)|bhai|नमस्ते|नमस्कार|हाय|हेलो|हॅलो|सुप्रभात)\b|^(नमस्ते|नमस्कार|हाय|हेलो|हॅलो)|\b(?:hear me|are you (?:there|listening)|sun rah[iae] ho)\b|\b(kaise ho|kaisa hai|kaisi ho|kya haal|how are you)\b|कैसे हो|कैसा है|कसा आहेस|कसे आहात/, 'hi'],
];
/** "Bhai, kitna uda diya?" greets and asks, and the question is what matters. */
const talkIn = (t: string) => { const about = TALK.find(([r]) => r.test(t))?.[1]; return about === 'hi' && (HOW_MUCH.test(t) || GONE.test(t)) ? undefined : about; };

/** They ask what to change, so the changes themselves belong on the screen. */
export const asksSave = (heard: string) => { const t = spelled(heard); return talkIn(t.trim()) === 'save'; };

/** Everything around the name of a thing in a question about money. What is left without these is what they mean. */
const AROUND = new RegExp(`^(${[
  'how|much|many|alone|itself|by itself|what|whats|where|when|which|who|did|do|does|have|has|had|i|im|ive|we|my|me|our|the|a|an|this|that|these|those|them|it|its|is|was|were|are|be|been|on|at|to|for|over|during|from|in|of|with|by|before|after|know|all|total|altogether|so|far|just|only|please|tell|show|give|gave|spent|spend|spending|spends|expenses?|paid|pay|payments?|bought|buy|buying|cost|costs|went|gone|go|get|money|cash flow|rupees?|rs|inr|amount|left|up|out|about|and|also|compare|vs|versus|more|most|than|or|between|month|months|week|weeks|day|days|year|now|till|until|yet|you|can|should|save|saved|remaining|balance|budget|account|bank|using|via|through|orders?|ordering|today|morning|night|evening|really|actually|ever|even|ok|okay|hey|hi|bro|per|each|every|average|usually|low|high|less|big|biggest|largest|highest|expensive|costliest|single|purchase|thing|things|stuff|one|other|others|s',
  'kitn[aei]|kitni|kya|kab|kaun|kon|kaunsa|kaisa|kaise|kaha|kahan|kyu|kyun|kyon|mera|mere|meri|maine|mene|main|mein|mai|me|mujhe|hum|humne|ne|ko|ka|ke|ki|pe|par|per|se|tak|liye|wala|wale|wali|hai|hain|ho|hu[ae]|hui|aay[ai]|aaye|aya|tha|the|thi|gay[aei]|gaye|kiy[ae]|kiye|kar|karke|kart[ae]|diy[aei]|diye|lag[aei]|laga|liy[ae]|ud[ai]\\w*|kharch\\w*|pais[ae]|paison|rupay[ae]?|rupaiya|bach\\w*|baa?ki|batao|bata|bataiye|zyada|jyada|sabse|kam|aur|ya|aaj|ab|abhi|bhai|yaar|wo|woh|ye|yeh|poora|pura|saar[aei]|mahin\\w*|haft\\w*|hafte|din|bada|badi|bade|mehnga|kharid[aei]|total|hisaab|hisab|dikhao|dikha|de|do|na|toh|to|bhi|hi|phir|raat|subah|kis|kis(?:me|mein|pe|par|ko|ka|ke|ki|se)|kise|dono|donon',
  'kiti|zal[aei]|jhal[aei]|gel[aei]|majh[aei]|mi|mala|aahe|ahe|aahet|ahet|var|madhe|sathi|url[aei]|ani|sarvat|jast',
  'कितन.*|आय.*|आए|आल.*|क्या|कब|कौन.*|कहाँ|कहां|कैसे|क्यों|मेर.*|मैंने|मैने|मैं|में|मे|मुझे|हम|हमने|ने|को|का|के|की|पर|पे|से|तक|लिए|वाल.*|है|हैं|हो|हुआ|हुई|हुए|था|थे|थी|गया|गए|गये|गई|किय.*|किए|दिय.*|दिए|लगा|लगे|लगी|लिय.*|उड़.*|उड.*|खर्च.*|पैस.*|रुप.*|बच.*|बाकी|बताओ|बताइए|सबसे|ज्यादा|और|या|आज|अब|अभी|यह|ये|वो|पूरा|कुल|सब|महीन.*|हफ्त.*|दिन.*|भी|बड़.*|बड.*|महंग.*|जाता|जाते|जाती|किस|किसे|किस(?:में|मे|को|का|के|की|पर|पे|से)|दोनों|दोनो',
  'किती|अजून|आणखी|कधी|कुठे|काय|माझ.*|मी|मला|आम्ही|झाल.*|गेल.*|केल.*|दिल.*|लागल.*|आहे|आहेत|वर|मध्ये|साठी|ला|ची|चा|चे|चं|आणि|किंवा|सगळ.*|सर्वात|जास्त|उर(?:ल|त|ेल).*|शिल्लक|एकूण|महिन.*|आठवड.*|दिवस.*|मोठ.*|वाचव.*|हिशोब|सांग.*|तर|पण|हे|ते|तो|ती|होत.*',
].join('|')})$`);
const OF = /^(ka|ke|ki|का|के|की|च[ाेीं])$/;
const AND = /^(and|aur|or|n|vs|versus|ya|और|आणि|या|किंवा|with)$/;
/** Marathi writes these onto the word: "दंतवैद्यावर", "पेट्रोलला". */
const stem = (w: string) => (/[\u0900-\u097f]/.test(w) && w.length > 4 ? w.replace(/(ंसाठी|साठी|मध्ये|वरून|वर|ला|चं|चे|चा|ची|च्या)$/, '') : w);

/** The part of what they said that asks about spending: "How much on Uber, and how far is Goa?" is two questions. */
function spendingPart(said: string): string {
  const parts = said.split(/[?।;](?=\s|$)|(?:,|\s(?:and|aur|और|आणि))\s+(?=(?:how|when|what|tell|kab|kitn|agla|batao|कब|कितन|किती|कधी|अगल|पुढ))/i);
  return parts.find((p) => GONE.test(spelled(p)) && !LEFT.test(spelled(p))) ?? said;
}

/** The shops and things they named, without the budgets and the days: "uber and ola" is two. */
export function namesIn(rest: string, cats: CategoryHint[]): string[] {
  const names: string[] = [];
  let run: string[] = [];
  const close = () => { if (run.length) names.push(brandIn(run.join(' ')) ?? run.join(' ')); run = []; };
  for (const w of rest.split(/\s+/).filter(Boolean)) {
    const bare = stem(w);
    // "Bijli ka bill" is one thing.
    if (run.length && OF.test(w)) continue;
    if (AND.test(w) || AROUND.test(w) || AROUND.test(bare) || /^[₹\d.]+$/.test(w) || isBudget(bare, cats) || isBudget(w, cats)) close();
    else run.push(brandIn(w) ? w : bare);
  }
  close();
  return [...new Set(names)].slice(0, 4);
}
const isBudget = (w: string, cats: CategoryHint[]) => (GENERAL.test(w) && !!guessCategory(w, cats)) || cats.some((c) => c.name.toLowerCase() === w);
/** The budget they named as a whole, "food", and not a thing in it, "pizza". */
export const budgetIn = (rest: string, cats: CategoryHint[]) => { const w = rest.split(/\s+/).find((x) => isBudget(x, cats) || isBudget(stem(x), cats)); return w ? guessCategory(w, cats) : undefined; };

/** The name as they wrote it: "Ramesh", not "ramesh". */
export const theirs = (name: string, heard: string) => name.split(' ').map((w) => heard.match(/[\p{L}\p{M}\d]+/gu)?.find((x) => spelled(x) === w) ?? w).join(' ');

type Spent = Extract<AskRoute, { kind: 'spent' }>;
const when = (p: Past, otherwise: Spent['period'] = 'this_month') => ({ period: p.period ?? otherwise, ...(p.span && { span: p.span }) });

function spentRoute(heard: string, route: AskRoute, now: Date, cats: CategoryHint[]): Spent {
  const past = pastIn(spendingPart(heard), now);
  const asked = route.kind === 'spent' ? route : undefined;
  const categoryId = budgetIn(past.rest, cats);
  const names = WHY.test(spelled(heard)) ? [] : namesIn(past.rest, cats).filter((n) => !categoryId || brandIn(n)).map((n) => theirs(n, heard));
  // A thing's own budget comes along, so an answer about nothing found can still say what that budget has seen.
  const near = categoryId ?? (names.length === 1 ? guessCategory(names[0], cats) : names.length ? undefined : asked?.categoryId);
  return { kind: 'spent', ...when(past, asked?.period), ...(near && { categoryId: near }), ...(names.length && { names }) };
}

/** "And yesterday?", "what about Zomato", "और किराना?" after a question about what was spent. */
function followed(heard: string, last: Spent, now: Date, cats: CategoryHint[]): Spent | undefined {
  const past = pastIn(heard, now);
  const categoryId = budgetIn(past.rest, cats);
  const names = namesIn(past.rest, cats);
  const short = heard.trim().split(/\s+/).length <= 5;
  if (!(past.period || past.span || categoryId || (short && names.length && (brandIn(names[0]) || /^(and|what about|aur|और|आणि)\b|^(और|आणि)/i.test(heard.trim()))))) return undefined;
  const { names: before, categoryId: budget, ...rest } = last;
  const about = names.length ? { names } : categoryId ? { categoryId } : { ...(before && { names: before }), ...(budget && { categoryId: budget }) };
  return { ...(past.period || past.span ? { kind: 'spent' as const, ...when(past) } : rest), ...about };
}

export const asksSpent = (t: string) => HOW_MUCH.test(t) && GONE.test(t) && !AHEAD.test(t) && !LEFT.test(t) && !SAVED.test(t);

/** Undefined when the words add nothing to the route that was picked. */
export function askedFor(route: AskRoute, heard: string, last: AskRoute | undefined, now: Date, cats: CategoryHint[]): AskRoute | undefined {
  const t = spelled(heard);
  const past = pastIn(heard, now);
  const named = namesIn(past.rest, cats);
  const amount = readAmount(past.rest);
  const afford = !amount ? AFFORD.exec(heard)?.[1].trim() : undefined;
  if (afford && !NOT_A_THING.test(t) && !/^(?:food|groceries|travel)$/.test(guessCategory(afford, cats) ?? '') && !/\bgoa\b/i.test(afford)) return { kind: 'price', item: afford };
  // "Should I buy a PS5 or go to Goa?" can only be weighed with a price. Dinner and a cab cost about the same each time, so what is left answers those.
  if (!amount && (SHOULD_BUY.test(t) || COSTLY.test(t)) && !NOT_A_THING.test(t) && !/^(?:food|groceries|travel)$/.test(guessCategory(t, cats) ?? '')) { const what = named.find((n) => !GOAL.test(n) && !/^(?:something|anything|new|more|less|or)$/.test(n)); if (what) return { kind: 'price', item: theirs(what, heard) }; }
  // "मैं ज़्यादा पैसे कैसे बचाऊँ" is no question about the most or about what was saved, whatever its words were read as.
  const about = talkIn(t.trim());
  const talk = route.kind === 'unknown' || (about === 'save' && !amount) ? about : undefined;
  if (TELL_ME.test(t)) return { kind: 'unknown' };
  const budget = budgetIn(past.rest, cats);
  if (BIGGEST.test(t)) return { kind: 'biggest', ...when(past), ...(budget && { categoryId: budget }) };
  if (!amount && !budget && GOAL.test(t) && LEFT.test(t) && !BANK.test(t) && !CARD.test(t)) return { kind: 'goal' };
  const held = amount || budget ? undefined : heldIn(t);
  if (held) return { kind: 'money', of: held };
  if (talk) return { kind: 'talk', about: talk };
  // A price makes it something to plan, which the route already says.
  if (amount && route.kind !== 'spent') return route.kind === 'unknown' && (GOING.test(t) || MAY_I.test(t) || (named.length > 0 && named.length <= 3 && /[?？]\s*$/.test(heard) && !ASKS_ELSE.test(t))) ? { kind: 'plan', amount, ...thing(past.rest, cats) } : undefined;
  if (SAVED.test(t) && !AHEAD.test(t)) return GOAL.test(t) ? { kind: 'goal' } : { kind: 'saved' };
  // “How much goes to EMIs?” has no past-tense spending verb.
  if (HOW_MUCH.test(t) && !AHEAD.test(t) && !LEFT.test(t) && !/\b(?:due|next|to invest|return|returns|rate)\b|अगली|पुढच|करूं|करू\?|करावा/.test(t)) {
    const words = past.rest.split(/\s+/);
    const kind = words.map(financeWord).find(Boolean);
    if (kind && !named.some(brandIn) && !budgetIn(past.rest, cats)) return { kind: 'spent', ...when(past), names: [kind] };
  }
  if (WHERE.test(t)) return { kind: 'top_category', ...(!MOST.test(t) && { all: true as const }) };
  if (route.kind === 'top_category' && named.length < 2) return undefined;
  // "How much on food, and how far is Goa?" is two questions, and this one is already right.
  if (route.kind === 'goal' && GOAL.test(t)) return undefined;
  if (GOAL.test(t) && (AHEAD.test(t) || route.kind === 'unknown') && route.kind !== 'spent') return { kind: 'goal' };
  if (route.kind === 'spent' || asksSpent(t) || (VERSUS.test(t) && named.filter(brandIn).length > 1)) return spentRoute(heard, route, now, cats);
  const next = last?.kind === 'spent' && !LEFT.test(t) ? followed(heard, last, now, cats) : undefined;
  if (next) return next;
  if (LEFT.test(t) && !guessCategory(t, cats) && !named.length) return { kind: 'left' };
  if (route.kind !== 'unknown' || !BUYING.test(t) || NOT_A_THING.test(t)) return undefined;
  const { item, categoryId } = thing(past.rest, cats);
  return item ? { kind: 'price', item: theirs(item, heard), ...(categoryId && { categoryId }) } : undefined;
}

/** What they want to buy or do, in their own word. */
function thing(rest: string, cats: CategoryHint[]): { item?: string; categoryId?: string } {
  const item = namesIn(rest.split(' ').filter((w) => !BUY_WORD.test(w)).join(' '), cats)[0];
  const categoryId = guessCategory(rest, cats);
  return { ...(item && { item }), ...(categoryId && { categoryId }) };
}
const BUY_WORD = /^(can|could|should|will|would|shall|want|wanna|going|planning|need|new|afford|sakt[aei]|sak[ue]|len[aei]|le|lu|lun|loon|jan[ae]|karn[aei]|dekhn[aei]|kharid\w*|khareed\w*|mangwa\w*|hoon|hun|hu|chahiye|naya|nayi|ek|chalega|सकत.*|ले|लेन.*|लूं|लू|खरीद.*|हूं|चाहिए|जान.*|करन.*|देखन.*|नया|नई|एक|घेऊ|घ्यायच.*|शक.*|जायच.*|करायच.*|बघायच.*|का|विकत|नवीन)$/;
