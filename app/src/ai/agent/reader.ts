import { digits } from '../../core/when.ts';
import { saidIn, type Said } from './numbers.ts';

/**
 * What a sentence says about each amount in it: that it is left, spent, a limit or in the bank, whose it is, and of which month.
 * It reads only what stands beside an amount. Where that is unclear it says nothing, because a false alarm costs a real answer.
 */

/** What an amount can mean. Figures are tagged with one of these in `meaning.ts`. */
export type Is =
  | 'bank' | 'overdrawn' | 'owed' | 'bill' | 'minimum' | 'interest' | 'pay' | 'free' | 'short' | 'need'
  | 'limit' | 'spent' | 'left' | 'over' | 'usual' | 'each' | 'diff' | 'heading'
  | 'target' | 'saved' | 'to_go' | 'monthly' | 'keeps' | 'stays' | 'suggested';
/** Whose it is: "food" to a budget's id. Names are in small letters and without the dot under a letter. */
export type Names = ReadonlyMap<string, string>;
export type Claim = { said: Said; /** Empty when nothing beside it says what it is. */ is: Is[]; /** Who or what is named beside it. */ of: string[]; /** Of all budgets or banks together. */ all: boolean; /** Of a month as it usually goes. */ usual: boolean; /** "2026-12", when one month is meant and it is the only amount there. */ month?: string; sentence: string; /** It says that this is not so: "not overdrawn by ₹500". */ denied: boolean; /** Only a loose word such as "on your card" says it. */ loose: boolean; /** One payment, and not all of a place or a budget. */ single: boolean; /** It supposes something, or tells what comes after a change. */ supposed: boolean; /** It speaks of an answer given before. */ earlier: boolean; /** What the line over a row says, when the row says nothing. */ lead?: Is[]; /** "₹10,799 of ₹24,000": the other amount. */ pair?: { value: number; whole: boolean }; /** Said to be there or theirs: "Food has ₹369". */ has: boolean; /** Nothing but a name stands in its clause: "Food: ₹5,160". */ beside: boolean; /** The largest or the smallest of several. */ most: boolean; /** A row of a list. */ row: boolean; /** The name stands in its own part of the sentence, and wasn't carried over from the one before. */ here: boolean; /** Everybody named since the amount before it: "Swiggy and Zomato took ₹2,731". */ group: string[]; /** Told as something of every month. */ monthly: boolean; /** The part of the sentence it stands in. */ clause: string };

/** The dot under a Devanagari letter is written in two ways or not at all. */
export const bare = (s: string) => digits(s).normalize('NFC').replace(/\u093c/g, '').replace(/[*_’]/g, (x) => (x === '’' ? "'" : ' ')).toLowerCase();
const B = String.raw`(?<![\p{L}\p{M}])`;
const E = String.raw`(?![\p{L}\p{M}])`;
const word = (...all: string[]) => new RegExp(`${B}(?:${all.join('|')})${E}`, 'giu');
/** "Can spend", in the eight later languages. */
export const CAN_LATER = /খরচ (?:করতে|করা) (?:পার\S*|যা\S*)|செலவு (?:செய்ய|பண்ண)(?:லாம்|\s?முடியும்)\S*|செலவ(?:ழிக்க|ிட)(?:லாம்|\s?முடியும்)\S*|ఖర్చు (?:చేయ|చేసుకో|పెట్ట)(?:వచ్చు|ొచ్చు|గల)\S*|ఖర్చు (?:చెయ్యొచ్చు|చేయొచ్చు|పెట్టొచ్చు)|ಖರ್ಚು ಮಾಡ(?:ಬಹುದು|ಬಲ್ಲ)\S*|ಖರ್ಚು\s?ಮಾಡಬಹುದ\S*|ച[െി]ല(?:വാക്ക|വഴിക്ക|വിട)(?:ാം|ാൻ (?:കഴിയും|പറ്റും))|ખર્ચ(?:ી)? (?:કરી )?શક\S*|ਖਰਚ ਕਰ ਸਕ\S*|ଖର୍ଚ୍ଚ କରି\s?ପାର\S*/gu;
/** The first that fits a stretch of words takes it, so the longer ones come first. `noun` is said before its amount: "the limit is ₹6,000". */
const CUES: { is: Is[]; at: RegExp; noun?: true; near?: number; /** Only counts when nothing else is said of the amount. */ weak?: true }[] = [
  // "Keep the bill under ₹840" names how far it may go, which is mostly what is left.
  { is: ['left', 'free', 'limit', 'suggested', 'stays', 'keeps', 'usual', 'each', 'need'], at: /(?<![\p{L}\p{M}])(?:keep|stay|spend|remain)(?: [\p{L}']+){0,3} (?:under|below|within|up to)(?=\s+(?:about |the |your )*₹)/giu, near: 0 },
  // "Food mein sirf ₹840 hai" says what is in there now: what is left of a budget, or what is put aside for a goal.
  { is: ['left', 'saved'], at: /(?<![\p{L}\p{M}])(?<!(?:bank|account|khate|khaate|बैंक|खाते|अकाउंट) )(?:mein|me|में) (?:sirf|bas|keval|abhi|ab|सिर्फ़|सिर्फ|बस|केवल|अभी|अब)(?=\s+(?:sirf |bas |सिर्फ )?\*{0,2}₹\s?[\d,]+\*{0,2} (?:hai|hain|है|हैं)(?![\p{L}\p{M}]| (?:kharch|खर्च)))/giu, near: 0 },
  // "Travel the least at ₹800", said of the budgets.
  { is: ['left'], at: /(?<![\p{L}\p{M}])the least (?:left )?(?:at|with)(?=\s+(?:only |just |about )?\*{0,2}₹)/giu, near: 0 },
  // "The rest, ₹24,650, is for the month": what a pay has over once the first things are put aside.
  { is: ['stays', 'free', 'left', 'keeps'], at: /(?<![\p{L}\p{M}])the rest (?:of it )?(?:is|stays) (?:for )?[^.₹\d]{0,30}(?=\*{0,2}₹)/giu, near: 0 },
  { is: ['stays', 'free', 'left', 'keeps'], at: /(?<![\p{L}\p{M}])the rest(?: of it)?,(?=\s+(?:about )?\*{0,2}\s?₹)/giu, near: 0 },
  { is: ['free'], at: word('free (?:amount|money)(?: (?:left|still))? to (?:save|spend|use)') },
  { is: ['bank'], at: word('bank (?:mein|me) bach[aei]', 'बैंक में बच[ाेी](?: हुए)?'), noun: true },
  { is: ['to_go'], at: word('still to (?:save|go|find|reach)', '(?:left|remaining|more) to (?:save|go|find|collect)', 'to go', 'still needs?(?: to be saved)?', 'aur (?:chahiye|bachan[ae]|jod\\w*)', '(?:jod|bacha)n[ae] (?:baa?ki|hai|hain)', 'ajun (?:have|lagtil|jamv\\w*|sathv\\w*)', 'और (?:चाहिए|जोड़ने|जोडने|बचाने|जमा करने)(?: हैं| है)?', '(?:जोडने|बचाने) (?:बाकी|हैं)', '(?:अजून|आणखी) (?:हवे\\S*|लाग\\S*|साठव\\S*|जमव\\S*|जमा करा\\S*)') },
  { is: ['to_go'], at: /(?<=needs?\s+(?:about |only )?₹?[\d,.]+\s+)more(?![\p{L}\p{M}])/giu },
  { is: ['diff'], at: word('extra (?:went|gone|spent|kharch|gay[aei]|lag[aei])','(?:went|gone) (?:up|down) by', '(?:has|have) added', '(?:up|down) by', '(?:rose|fell|grew|dropped) by', '(?:more|less|higher|lower) by') },
  { is: ['keeps', 'diff'], at: word('extra bach\\w*', '(?:एक्स्ट्रा|अतिरिक्त) (?:बच|वाच)\\S*') },
  // "₹573 ने जास्त" is by how much, and "₹573 पेक्षा जास्त" is than what.
  { is: ['over', 'diff'], at: /(?<=\d )ने (?:जास्त|अधिक|वर|ओलांड\S*)(?![\p{L}\p{M}])/gu },
  { is: ['stays', 'free'], at: /(?<=(?:stays?|leaves|leaving|carry)\s+(?:you )?(?:with )?(?:about )?₹?[\d,.]+\s+)over(?![\p{L}\p{M}])/giu },
  { is: ['interest'], at: word('(?:extra |more )?(?<!(?:avoid|no|any|free of|without|zero)(?: the)? (?:extra |more )?)interest(?!-free)', 'byaa?j', 'ब्याज', 'व्याज'), near: 1 },
  { is: ['overdrawn'], at: word('(?:back )?(?:above|up to|back to) zero', 'zero se upar', 'शून्य से ऊपर', 'शून्याच्या वर') },
  { is: ['free'], at: word('free to (?:save|spend|use|move|put(?: aside)?)') },
  { is: ['free'], at: word('can (?:safely |easily |comfortably |still )?(?:spend|use)(?: safely)?', '(?:kharch|use) kar sak\\w*', '(?:kharch|use) karne ke liye', 'खर्च करने के लिए', 'खर्च करायला', 'खर्च कर सक\\S*', 'खर्च करू शक\\S*') },
  // "Can spend" in the later languages, before their word for spending is read alone.
  { is: ['free'], at: CAN_LATER },
  // "With this extra ₹323 a month it is reached sooner": what a change keeps, and not what is free.
  { is: ['keeps', 'suggested'], at: /(?<![\p{L}\p{M}])with (?:(?:this |that |the |an )(?:extra |additional )?(?=₹[\d,]+ (?:more |extra |saved )?(?:a|every|each|per) month)|(?=₹[\d,]+ (?:more|extra|saved) (?:a|every|each|per) month))/giu, near: 0 },
  // "Over the Groceries limit by ₹573" is how far over, and no limit.
  { is: ['over'], at: /(?<![\p{L}\p{M}])over (?:the |its |your |their )?(?:[\p{L}']+ ){0,2}(?:limits?|budgets?) by(?=\s+(?:about |only |just )?₹)/giu, near: 0 },
  { is: ['limit'], at: word('budget (?:stays|remains)(?: at)?'), noun: true },
  { is: ['left'], at: word('budgets? (?:still |only |now )+(?:has|have)(?! (?:the )?room)(?: got)?(?: only| about)?'), noun: true },
  { is: ['limit', 'keeps', 'stays'], at: word('you keep'), noun: true },
  { is: ['minimum'], at: word('minimum(?: due| amount)?', 'मिनिमम(?: ड्यू)?', 'न्यूनतम', 'किमान(?: रक्कम)?', 'the least(?! (?:left|at|with)(?![\\p{L}\\p{M}]))', 'kam se kam', 'कम से कम', 'कमीत कमी'), noun: true },
  { is: ['bill'], at: word('left to pay', 'still to come', '(?:leaves?|goes) by itself', 'apne aap', 'अपने आप', 'आपोआप', 'regular (?:payments?|charges?)', 'still to be paid', '(?:card )?bills?', 'due', 'emis?', 'you (?:already |now )?pay(?! (?:off|with|by|on|in|for))', 'bharn[aei]', 'bharaych\\w*', 'बिल\\S*', 'ड्यू', 'ईएमआई', 'ईएमआय', 'भरन[ाेी]', 'भराय\\S*'), noun: true },
  { is: ['bill', 'owed'], at: word('den[ae](?: baa?ki)? (?:hai|hain|honge)', 'देन[ाे](?: बाकी)? (?:है|हैं|होंगे)', 'द्याय\\S*') },
  { is: ['overdrawn'], at: word('overdrawn', 'overdraft', 'below zero', 'under zero', 'in the (?:red|minus)', 'minus(?= (?:mein|me|main)(?![\\p{L}]))', '(?<!\\d )minus(?! (?:the|your|what))', '(?:zero|shunya) se (?:neeche|niche)', 'माइनस\\S*', 'मायनस\\S*', 'शून्य(?: से)?', 'शून्याच्या', 'जीरो से', 'ओवरड्रा\\S*') },
  { is: ['keeps'], at: word('(?:can|could|would|will|you\'d|you\'ll) (?:still |also )?(?:save|keep|put (?:by|away|aside))', 'to (?:save|keep)', 'saves?', 'keeps?', 'kept', 'saving', 'bacha sak\\w*', 'bacha (?:loge|paoge|lenge|de\\w*|sakenge)', 'बचा (?:द|ल)\\S+', 'bachat', 'bachao\\w*', 'vachv\\w*', 'बचा सक\\S*', 'बचा पा\\S*', 'बचत', 'वाचव\\S*', 'वाच(?:तील|तो|तात|ेल|तील)') },
  { is: ['saved'], at: word('saved', 'set aside', 'put (?:by|aside|away)', 'in (?:the|your|its) (?:\\p{L}+ )?(?:virtual )?wallet', 'wallet (?:has|holds|mein|me|madhe)', 'jama', 'jud[ae] (?:hai|hain|gaye)', 'jod[ae] (?:hai|hain)', 'jaml\\w*', 'जमा', 'जमल\\S*', 'जुड\\S*', 'जोडे', 'वॉलेट(?: में|मध्ये)', 'साठल\\S*', 'साठवल\\S*') },
  { is: ['free'], at: word('free(?! up)', 'spare', 'extra', 'safe to (?:spend|save)', 'khali', 'फ्री', 'मोकळ\\S*', 'खाली', 'अतिरिक्त', 'जास्तीच\\S*', 'एक्स्ट्रा', 'faa?ltu', 'फालतू') },
  // "₹1,748 a month leaves the bank" goes out of it, and "₹1,748 leaves ₹900" is another word.
  { is: ['bill', 'monthly'], at: word('(?:leaves?|leaving|left) (?:the|your) (?:\\p{L}+ )?(?:bank|account)', '(?:bank|khat[ae]|account) se (?:nikal|kat|ja)\\w*', '(?:बैंक|खाते|अकाउंट) से (?:निकल|कट|जा)\\S*', '(?:बँके|खात्या)तून (?:जा|निघ|कट)\\S*') },
  // "It stays under 40% of your pay" says how high it is, and not what is there.
  { is: ['stays'], at: word('stays?(?: over)?(?! (?:well )?(?:under|below|within|inside|at|on|in)(?![\\p{L}]))', 'carry', 'carried', 'leaves', 'leaving') },
  { is: ['left', 'keeps', 'to_go', 'bill', 'owed'], at: word('baa?ki', 'बाकी') },
  { is: ['left', 'keeps'], at: word('can give') },
  { is: ['keeps'], at: word('not spent', 'kharch nahi hu\\w*', 'खर्च नहीं हु\\S*', 'खर्च झाल\\S* नाह\\S*') },
  { is: ['left'], at: word('left over', 'down to', 'left', 'remain(?:s|ing)?', 'still have', 'bach[aei](?: (?:hai|hain|hue|hua|gay[ae]))?', 'shillak', 'ur(?:le|la|li|lele|lela|leli)', 'reh gay[ae]', 'बच[ाेी](?: (?:हैं|है|हुए|हुआ|गए|गया))?', 'शिल्लक', 'उरल\\S*', 'रह ग\\S+', 'राहिल\\S*') },
  { is: ['left', 'keeps', 'stays'], at: word('bach(?:enge|ega|egi|te|ta)', 'ur(?:tat|to|til|el)', 'rah(?:enge|ega|til)', 'बच(?:ेंगे|ेगा|ेगी|ते|ता|ती)(?: (?:हैं|है))?', 'उर(?:तात|तो|ते|तील|ेल)', 'राह(?:तील|तात|ील|ते)', 'रह(?:ेंगे|ेगा| जाएंगे| जाएगा)') },
  { is: ['short'], at: word('short(?:fall|age)?', 'missing', '(?:not|n\'t) covered', 'kam pad\\w*', 'kami\\w*', 'कम पड\\S*', '[कच]ी कमी', 'कमी पड\\S*', 'अपुर\\S*') },
  // "Over ₹5,000" and "over 3 months" are other words.
  { is: ['over'], at: new RegExp(`${B}(?:overspent|past (?:its |the |your )?(?:budget|limit)|over (?:its |the |your |their |my )?(?:budget|limit)|over by|blown by|beyond (?:the |its |your )?(?:plan|budget|limit)|over(?= ?(?:$|[.,;:!?]|in |on |for |this |already|so far))|(?:(?:limit|budget) )?(?:se |ke )?(?:upar|paar)|cross\\w*|(?:limit|budget) se (?:zyada|jyada|jast)|(?:zyada|jyada) ho ga\\w+|(?:की |के )?(?:लिमिट|बजट) (?:से|के) (?:ऊपर|पार|ज्यादा)|(?:से )?ऊपर(?: (?:चला|चले) ग\\S+)?|ज्यादा (?:हो|चल[ाे]) ग\\S+|(?:के|से) पार|ओलांड\\S*|(?:(?:लिमिट|बजेट|मर्यादे)च्या )?वर गेल\\S*|(?:लिमिट|बजेट|मर्यादे)(?:च्या वर|पेक्षा जास्त)|पेक्षा जास्त)${E}`, 'giu') },
  { is: ['pay'], at: word('salary', '(?:your|monthly|usual) pay', 'take-?home(?: pay)?', 'income', 'kamai', 'कमाई', 'उत्पन्न', 'pagaa?r', 'tankhwah', 'सैलरी', 'तनख्वाह', 'पगार', 'वेतन'), noun: true, near: 0, weak: true },
  { is: ['pay'], at: /(?<=\d (?:ki )?)pay (?=(?:comes?|arrives?|lands?|reaches|is here|aa?te|aa?ye|aayeg\w*|aane)(?![\p{L}]))/giu, near: 0, weak: true },
  { is: ['left', 'keeps', 'stays'], at: word('bach ja\\w+', 'बच जा\\S+') },
  { is: ['spent'], at: word('spen[dt]\\w*', 'went', 'goes', 'gone', 'took', 'taken', 'takes?', 'paid', 'used(?: up)?', 'costs?', 'cost you', 'charged', 'kharch\\w*', 'gay[aei]', 'ja(?:t|a?t)[aei]', 'jaatat', 'gel[aei]', 'lag[aei]', 'diy[ae]', 'खर्च\\S*', 'गए', 'गये', 'गया', 'गई', 'जात[ाेी]', 'जातात', 'गेल\\S*', 'लग[ाेी]', 'दिए', 'दिये') },
  // "Weekend ne ₹12,850 liye" took it, and "ke liye" is for.
  { is: ['spent'], at: /(?<=\d )(?:liye|लि(?:ए|ये))(?![\p{L}\p{M}])/giu },
  { is: ['limit'], at: word('limits?(?: of| is)?', 'budget (?:is|of)', 'capped at', 'लिमिट\\S*', 'सीमा', 'मर्यादा'), noun: true },
  { is: ['bank'], at: word('in (?:the|your|my|their) (?:\\p{L}+ )?(?:bank|account)(?: account)?', 'in (?:the )?bank', 'banks? (?:has|have|holds|balance)', 'account (?:has|holds)', '(?:bank )?balance', 'bank (?:mein|me|main|madhe)', 'khat[ae] (?:mein|me)', 'khatyat', 'बैंक (?:में|बैलेंस)', 'बैंक खाते में', 'खाते में', 'बँकेत', 'बैंकेत', 'खात्यात\\S*', 'बैलेंस', 'बॅलन्स', 'बॅलेन्स'), noun: true },
  { is: ['owed'], at: word('on (?:the|your) (?:\\p{L}+ )?(?:credit )?cards?', 'कार्ड पर', 'कार्डवर'), noun: true, weak: true },
  { is: ['owed'], at: word('owed?', 'you owe', 'owes(?! you)', 'owing', 'udhaa?r', 'उधार', 'देणं', 'देणे'), noun: true },
  { is: ['target'], at: word('target', 'goal (?:is|of)', 'goal amount', 'टार्गेट', 'लक्ष्य', 'ध्येय'), noun: true, near: 0 },
  { is: ['limit'], at: word('(?<!in (?:the|your|its) )budget(?! (?:mein|me|se|left|(?:still |only |now )+(?:has|have)))', 'बजट(?! (?:में|से))', 'बजेट'), noun: true, near: 0, weak: true },
  { is: ['target'], at: /(?<=\d )goal/giu, weak: true },
  { is: ['to_go'], at: word('chahiye', 'चाहिए', 'हवे\\S*'), near: 0, weak: true },
  { is: ['each'], at: word('on average', 'an? average (?:day|order|payment)', 'austan', 'औसतन', 'सरासरी'), near: 1, weak: true },
  { is: ['monthly'], at: /(?<=\d )(?:(?:a|per|every|each) month|har mah?ine|हर महीने|दर महिन्याला)/giu, weak: true },
  { is: ['spent'], at: word('payments?', 'पेमेंट\\S*'), noun: true, weak: true },
  // What the phone suggests is nothing they have or owe.
  { is: ['suggested'], at: word('suits?(?: your| their)? month', 'presents?', 'gifts?', 'emergency fund', 'shagun', 'शगुन', 'गिफ्ट', 'आहेर', 'इमरजेंसी फंड', 'आपत्कालीन निधी'), noun: true, weak: true },
  // The eight later languages: only what stands right beside the one amount of a clause is read, in `claimsIn`.
  { is: ['left', 'keeps', 'to_go', 'bill', 'stays'], at: /বাকি|বেঁচে|মিতব্যয়|மீத[மி]\S*|மிச்ச\S*|మిగిలి\S*|మిగులు\S*|ಉಳಿದ\S*|ಉಳಿಯ\S*|ബാക്കി\S*|બાકી|બચ્\S*|ਬਾਕੀ|ਬਚ\S*|ବାକି|ବଳ\S*/gu },
  { is: ['keeps', 'free', 'stays'], at: /সাশ্রয়\S*|বাঁচ\S*|சேமி\S*|ఆదా\S*|ಉಳಿತಾಯ\S*|ലാഭ\S*|മിച്ച\S*|બચ\S*|ସଞ୍ଚୟ\S*|ବଞ୍ଚ\S*/gu },
  { is: ['spent'], at: /খরচ\S*|செலவ\S*|ఖర్చ\S*|ಖರ್ಚ\S*|ಖರ್ಚು\S*|ച[െി]ലവ\S*|ખર્ચ\S*|ਖਰਚ\S*|ਖ਼ਰਚ\S*|ଖର୍ଚ୍ଚ\S*/gu },
  { is: ['limit'], at: /লিমিট\S*|সীমা\S*|லிமிட்\S*|வரம்ப\S*|లిమిట్\S*|పరిమితి\S*|ಮಿತಿ\S*|ಲಿಮಿಟ್\S*|ലിമിറ്റ\S*|പരിധി\S*|લિમિટ\S*|મર્યાદા\S*|ਲਿਮਿਟ\S*|ਸੀਮਾ|ଲିମିଟ\S*|ସୀମା/gu, noun: true },
  { is: ['bank'], at: /ব্যাংকে|ব্যাঙ্কে|அக்கவுண்டில்|வங்கியில்|பேங்கில்|బ్యాంకులో|బ్యాంక్‌లో|ಬ್ಯಾಂಕಿನಲ್ಲಿ|ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ|ബാങ്കിൽ|બેંકમાં|બૅન્કમાં|ਬੈਂਕ ਵਿੱਚ|ବ୍ୟାଙ୍କରେ/gu, noun: true },
];
export const LATER = /[\u0980-\u0d7f]/;
/** A budget by that word in the later languages, so "left" beside it is left in the budgets and nothing that is kept. */
const BUDGET_LATER = /বাজেট|பட்ஜெட்|బడ్జెట్|బడ్జె|ಬಜೆಟ್|ബഡ്ജറ്റ|ബജറ്റ|બજેટ|ਬਜਟ|ବଜେଟ/u;
/** Words that say nothing about an amount, so they don't stand between it and the one that does. */
const EMPTY = new Set(`a an the is are was were be been it its it's that that's this these your you you're you've i i'd the of for in on at to by from still now only just already so far have has had got get total all together altogether about rupees rs with there will would
hai hain he ho hoga honge hue hua tha the ka ki ke mein me main se ko par pe aapke aapka aapki aap abhi bas sirf rupaye rupay kul tak aahe aahet ahe ahet che cha chi chya aata phakt madhe
है हैं हो होंगे होगा था थे का की के में से को पर आपके आपका आपकी आप अभी बस सिर्फ कुल तक रुपये रुपए रुपयांची रुपयांचा रुपयांचे आहे आहेत होते होता चे चा ची च्या तुमचे तुमचा तुमची तुमच्या तुम्ही तुम्हाला आता फक्त ने ला एकूण इतके इतका मध्ये साठी एवढे`.split(/\s+/));
/** "with" begins what an amount stands beside, and "pan" is Marathi for but. A colon stays: "Food: ₹840 left". */
const APART = /,(?!\d)|[;()–—]|:(?=\s*₹[\d,. ]+(?:is|are|है|हैं|hai|hain|आहे|आहेत)(?![\p{L}\p{M}]))|\s-\s|\.(?=\s)|(?<![\p{L}\p{M}])(?:and|but|while|because|though|although|whereas|against|than|compared|if|since|after|before|until|till|ke baad|jhalyavar|के बाद|झाल्यावर|और(?! (?:जोड|चाहि|बचा|लग))|लेकिन|मगर|जबकि|क्योंकि|आणि|पण|कारण|aur(?! (?:jod|chah|bach|lag))|lekin|magar|jabki|kyunki|aani|ani)(?![\p{L}\p{M}])/giu;
const ENDS = /(?<=[.!?।])\s+|\n+/;
const NOT = /(?<![\p{L}\p{M}])(?:not|no|never|nothing|cannot|without|neither|isn't|aren't|don't|doesn't|didn't|won't|can't|wasn't|haven't|hasn't|nahi|nahin|nahee|nako|bina|नहीं|नाही|नाहीत|नको|नका|बिना|शिवाय)(?![\p{L}\p{M}])/iu;
const DENIED = /\b(?:not|isn't|aren't|never|no longer) (?:\w+ )?(?:overdrawn|below zero|in the (?:red|minus)|short|over|left|free|missing|in the bank)\b|\b(?:minus|kam|upar|bach[aei]|baa?ki|free|bank mein \S+|short) (?:mein )?(?:nahi|nahin)\b|(?:माइनस में|मायनसमध्ये|शून्य से नीचे|कम|कमी|ऊपर|बचे|बचा|बाकी|शिल्लक|उरले|फ्री|मोकळे) (?:नहीं|नाही|नाहीत)/iu;
const SUPPOSED = /(?<![\p{L}\p{M}])(?:if|would|could|should|might|may|after|when|once|will|then|new|next|instead|unless|until|say|suppose|you'd|you'll|agar|jar|toh|(?:hai|hain|ho|kiya|karo|karein|liya|diya|liye|diye|rakho|rakhein|bachao) to|baad|agle|naya|nayi|pudhch\w*|hoga|honge|अगर|यदि|तो|बाद|जब|नया|नई|अगले|होगा|होंगे|जर|तर|नंतर|जेव्हा|नवीन|पुढच्या|होईल|होतील|\w+(?:enge|ega|egi|oge|unga|ungi)|[\u0900-\u097f]+(?:ेंगे|ेगा|ेगी|एंगे|एगा|एगी|ोगे|ऊंगा|ऊँगा))(?![\p{L}\p{M}])/iu;
const TOGETHER = /(?<![\p{L}\p{M}])(?:all (?:of |the |your )*(?:budgets|banks|accounts)|in all|in total|together|altogether|overall|sab(?:hi)?|saare|kul|sagl\w*|milakar|milun|सब|सभी|सारे|कुल|मिलाकर|सगळ\S*|सर्व|एकूण|मिळून)(?![\p{L}\p{M}])/iu;
const USUAL = /(?<![\p{L}\p{M}])(?:(?:usual|normal|typical|average) month|usually|aa?m mahin\w*|nehmichya mahin\w*|आम महीन\S*|आम तौर|आमतौर|नेहमीच्या महिन\S*|साधारण महिन\S*)/iu;
/** What stays of a month's pay is one figure, and what is free now another. */
const OF_PAY = /(?<![\p{L}\p{M}])(?:pay|salary|pagaa?r\w*|tankhwah|सैलरी|तनख्वाह|पगार\S*)(?![\p{L}\p{M}])/iu;
/** "₹830 more than in November", whatever else is said there. The clause ends before "than". */
const MORE = /^\s*(?:rupees |रुपये |रुपए )?(?:more|less|higher|lower|zyada|jyada|jast|kam|badh\w*|ज्यादा|जास्त|कम|कमी|बढ\S*|वाढ\S*)(?:\s+(?:now|so far|spent|kharch|hai|hain|hua|hue|ho|gay[aei]|lag[aei]|tha|the|खर्च|है|हैं|हुआ|हुए|था|थे|आहे|आहेत|झाल\S*))*\W*$/iu;
/** "You can spend ₹840 more" is not that. */
const MORE_OF = new Set<Is>(['free', 'left', 'to_go', 'keeps', 'over', 'short']);
const MOST = /(?<![\p{L}\p{M}])(?:biggest|largest|highest|smallest|lowest|most expensive|sabse(?! pehle)|सबसे(?! पहले)|सर्वात(?! आधी)|सगळ्यात(?! आधी))(?![\p{L}\p{M}])/iu;
const WHEN = /(?<![\p{L}\p{M}])(?:(?:this|last) month|is mah?ine|(?:इस|पिछले) महीने|(?:या|मागच्या) महिन्यात|today|yesterday|आज|कल|काल|aaj|kal|jan\p{L}*|feb\p{L}*|nov\p{L}*|dec\p{L}*|नवंबर|दिसंबर|जनवरी|डिसेंबर|नोव्हेंबर|जानेवारी|spending|payments?)(?![\p{L}\p{M}])/giu;
/** "Start with food orders: ₹2,731" is no amount that is there. */
const BEGIN_WITH = /\b(?:start|begin(?:n)?)(?:ing)? with\b/giu;
const HAS = /\b(?:has|have|holds?|holding|got|with)\b|(?:mein|me|paas|में|पास|[\u0900-\u097f]त|मध्ये|कडे) (?:\p{L}+ )?₹?[\d,.]+ (?:hain?|हैं|है|आहेत?)/iu;
const STAYS = new Set<Is>(['left', 'keeps', 'stays']);
const SINGLE = /(?<![\p{L}\p{M}])(?:orders?|payments?|meals?|once|yesterday|today|largest|biggest|highest|each|average|usually|ride|bill|on \d{1,2}|kal|aaj|sabse|ek|har|कल|आज|सबसे|हर|एक|औसत|काल|सर्वात|प्रत्येक|सरासरी)(?![\p{L}\p{M}])|\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|जन|फर|मार्च|अप्रै|एप्रि|मई|मे|जू|जु|अग|ऑग|सि|सप|अक्|ऑक्|नव|नोव्|दिस|डिस)/iu;
const EARLIER = /(?<![\p{L}\p{M}])(?:earlier|before|previously|(?:i|i'd|i had) (?:said|told|gave)|was wrong|out of date|no longer|mistake|sorry|changed|updated|pehle|pahle|galat|maine|aadhi|adhi|chuk(?:la|li|lo|un|ich\w*)|badal\w*|पहले|गलत|गलती|मैंने|बदल\S*|आधी|चुकल\S*|चुकीच\S*|चुकून|मघाशी|म्हटल\S*|म्हणाल\S*|সরি|আগে|ভুল|முன்பு|தவறு|ముందు|తప్పు|ಮೊದಲು|ತಪ್ಪು|നേരത്തെ|തെറ്റ്\S*|પહેલાં|ખોટ\S*|ਪਹਿਲਾਂ|ਗਲਤ|ଆଗରୁ|ଭୁଲ)(?![\p{L}\p{M}])/iu;
export const isUsual = (say: string) => USUAL.test(say);
export const speaksOfEarlier = (say: string) => EARLIER.test(bare(say));
/** "₹840 of ₹6,000": the second is the whole. "₹6,000 में से ₹840": the first is. */
const OF = /^\s*(?:\/|(?:is |was )?(?:out )?of(?: (?:the|your|a|its|total))*)\s*₹?\s*$/i;
const OUT_OF = /^\s*(?:में से|पैकी|मधून|mein se|me se|main se|paiki)\s*(?:\p{L}+\s)?\s*₹?\s*$/iu;
const WHOLES = new Set<Is>(['limit', 'target', 'pay', 'bank', 'owed', 'minimum']);
const MONTHLY = /\b(?:every|each|per|a) month\b|\bmonthly\b|\b(?:har|dar) mah?in\w*|हर महीने|हर माह|प्रति माह|दर महिन/iu;
const BESIDE_MONTHLY = /^\s*(?:(?:every|each|per|a) month\b|monthly\b|har mah?in\w*|हर महीने|दर महिन)/iu;
const AFTER_BILLS = /(?<![\p{L}\p{M}])after (?:\p{L}+ ){0,3}(?:bills?|cards?|budgets?|everything|dues)(?![\p{L}\p{M}])|के बाद|ke baad|नंतर|(?:सब|सारा|सगळ\S*) (?:कुछ )?दे ?(?:के|कर|ऊन)|\bsab ?(?:kuch )?de ?(?:ke|kar)\b/iu;
/** "In the bank after all that is due", and "in the bank, which is left after the bills": what is free, in the words for the bank. */
const ALL_PAID = /^\W*(?:\p{L}+ ){0,2}after (?:all|everything)(?: (?:that|which|what))?(?: (?:is|was))? ?(?:due|paid|set aside|taken out)?(?![\p{L}\p{M}])/iu;
const WHICH_IS_LEFT = /,\s*(?:which|जो|jo|जे|je)(?![\p{L}\p{M}])[^₹]*(?:left|remain\w*|बच[ाेी]|bach[aei]|उरल\S*|शिल्लक)/iu;
const WHICH = /^\s*,?\s*(?:which|jo|जो|जे|je)(?![\p{L}\p{M}])([^,;.!?।]*)/iu;
/** What a month is compared with isn't the month of the amount. */
const THAN = /(?<![\p{L}\p{M}])(?:from|than|against|versus|over) (?:in )?(?:last month|\p{L}+)/giu;
/** "₹830 more than by this day last month": that month is the other amount's. */
const COMPARED = /^\W*(?:than|against|compared)\W*$/iu;
/** How far they may go, which is what is left, free or suggested. */
const CEILING: Is[] = ['left', 'free', 'limit', 'suggested', 'stays', 'keeps', 'usual', 'each', 'need'];
/** A budget by what people call it in Hindi or Marathi in English letters. "Bahar ka khana" is a part of one. */
const BUDGET_WORDS: [string, RegExp][] = [['food', /(?<!bah?a?r (?:ka |ke |ki )?)(?<![\p{L}])(?:khaa?n[ae]|jevan\w*) (?:par|pe|ke|ka|mein|me|var|madhe)(?![\p{L}])/iu], ['groceries', /(?<![\p{L}])kir[ae]n[ae] (?:par|pe|ke|ka|mein|me|var|madhe)(?![\p{L}])/iu], ['travel', /(?<![\p{L}])(?:safar|aane jaane|pravas\w*) (?:par|pe|ke|ka|mein|me|var|madhe)(?![\p{L}])/iu]];
const AT_MOST = /^\s*(?:se|से|पेक्षा) (?:zyada|jyada|adhik|ज्यादा|अधिक|जास्त) (?:(?:kharch|खर्च) (?:(?:करू|karu) )?)?(?:mat|na|nako|naka|मत|न|ना|नको|नका)(?![\p{L}\p{M}])/iu;
const NO_MORE = /\b(?:don't|do not|never) (?:\w+ ){1,3}(?:more than|over|above) (?:about |the |your )*₹?\s*$/iu;
const MOST_OF = /\b(?:most|half|some|much|part|a lot) of (?:the |your |that |this )*₹?\s*$/iu;
const TO_REACH = /\b(?:to|and) (?:reach|get to|make up|complete) (?:the |your |a |all )*₹?\s*$/iu;
const WENT = /^\s*(?:\p{L}+ ){0,2}(?:went|goes|go|was spent|is spent)(?![\p{L}])/iu;
const WILL_STAY = /(?<![\p{L}\p{M}])(?:bach(?:enge|ega|egi)|बच(?:ेंगे|ेगा)|उर(?:तील|ेल)|will (?:stay|be left|remain))(?![\p{L}\p{M}])/iu;
const escaped = (n: string) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const THEY = /^\W*(?:they|both|these two|dono|donon|दोनों|दोन्ही)(?![\p{L}\p{M}])/iu;
const NEAR = 3;

const MONTHS = [['january', 'जनवरी', 'जानेवारी'], ['february', 'फरवरी', 'फेब्रुवारी'], ['march', 'मार्च'], ['april', 'अप्रैल', 'एप्रिल'], ['may', 'मई'], ['june', 'जून'], ['july', 'जुलाई', 'जुलै'], ['august', 'अगस्त', 'ऑगस्ट'], ['september', 'सितंबर', 'सप्टेंबर'], ['october', 'अक्टूबर', 'ऑक्टोबर'], ['november', 'नवंबर', 'नोव्हेंबर'], ['december', 'दिसंबर', 'डिसेंबर']];
const monthWords = MONTHS.map((all) => new RegExp(`${B}(?:${all.filter((x) => x !== 'may').join('|') || 'मई'})`, 'iu'));
/** The month a text begins with, from 1. */
export const monthAt = (text: string) => { const [first = ''] = /^\s*(?:st|nd|rd|th)?\s*[\p{L}\p{M}]+/u.exec(bare(text)) ?? []; const short = /^\s*(?:st|nd|rd|th)?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/i.exec(first)?.[1].toLowerCase(); return short ? ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(short) + 1 : monthWords.findIndex((is) => is.test(first)) + 1; };
const AGO: [RegExp, number][] = [
  [/\bthis month\b|\bso far\b|\b(?:is|iss) mah?ine\b|\bya mahin\w*|इस महीने|या महिन्य/i, 0],
  [/\blast month\b|\bpich\w* mah?ine\b|\b(?:magch\w*|gely\w*) mahin\w*|पिछले महीने|(?:मागच्या|गेल्या) महिन्य/i, 1],
  [/\bnext month\b|\bagle mah?ine\b|\bpudhch\w* mahin\w*|अगले महीने|पुढच्या महिन्य/i, -1],
];
const keyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const monthKey = (now: Date, ago = 0) => keyOf(new Date(now.getFullYear(), now.getMonth() - ago, 1));
/** Whether a text speaks of that month at all, by its name or as "last month". */
const SPANS = /\b(?:last|past|previous|pichh?l\w*|both|these|those|the) (?:two|three|2|3|do|teen) (?:whole )?(?:months?|mahin\w*)\b|\btogether\b|\b(?:dono|teeno)\b|\bin all\b|\btotal\b|(?:पिछले|मागच्या|गेल्या) (?:दो|तीन|दोन|2|3) (?:महीन|महिन)|दोनों|मिलाकर|मिळून/i;
/** Whether a text says when. More than one month together is kept as "the last 2 months". */
export const speaksOf = (text: string, month: string, now: Date) => (month.startsWith('the last') ? SPANS.test(bare(text)) : AGO.some(([is, ago]) => monthKey(now, ago) === month && is.test(bare(text))) || monthWords[Number(month.slice(5)) - 1].test(bare(text)));
const THIS_WEEK = /(?<![\p{L}\p{M}])(?:this week|is+ haf\w*|इस (?:हफ|सप्ताह)\S*|(?:या|ह्या) आठवड\S*)(?![\p{L}\p{M}])/iu;
const LAST_WEEK = /(?<![\p{L}\p{M}])(?:(?:the )?week before(?! (?:last|that))|(?:last|previous|past) week|pich\w* haf\w*|पिछले (?:हफ|सप्ताह)\S*|(?:मागच्या|गेल्या|आधीच्या) आठवड\S*)(?![\p{L}\p{M}])/iu;
const THAN_WEEK = /than (?:in |the |your )*(?:last week|previous week|week before)|(?:pich\w* haf\w*|पिछले हफ\S*) (?:se|ke|से|के)(?![\p{L}\p{M}])|(?:मागच्या|गेल्या) आठवड\S*पेक्षा/giu;
/** "And everywhere else ₹750" is not of the shop before it. */
const ELSEWHERE = /(?<![\p{L}\p{M}])(?:everywhere else|elsewhere|(?:all )?(?:the )?other (?:places|shops|payments)|baaki (?:sab|jagah\w*)|बाकी (?:सब|सभी|जगह\S*)|इतर (?:ठिकाण\S*|सगळ\S*))(?![\p{L}\p{M}])/iu;
/** Which week the words right after an amount give it, or else the ones before it. What it is compared with is another amount's. */
export function weekSaid(sentence: string, said: Said): 0 | 1 | undefined {
  const all = saidIn(sentence).filter((x) => x.money && x.at >= 0);
  const [next, last] = [all.find((x) => x.at >= said.end)?.at, all.filter((x) => x.end <= said.at).at(-1)?.end ?? 0];
  const week = (text: string) => { const x = text.replace(THAN_WEEK, ' '); const [a, b] = [THIS_WEEK.test(x), LAST_WEEK.test(x)]; return a === b ? undefined : a ? 0 : 1; };
  // "This week took ₹2,520, and last week took ₹3,490": what follows the comma is the other one's.
  const own = /,\s*$/.test(said.text) ? '' : sentence.slice(said.end, next).split(/,|;|(?<![\p{L}\p{M}])(?:and|aur|against|than|versus|और|आणि)(?![\p{L}\p{M}])/iu)[0];
  return week(own) ?? week(sentence.slice(last, said.at).split(/,|;|(?<![\p{L}\p{M}])(?:and|aur|against|versus|और|आणि)(?![\p{L}\p{M}])/iu).at(-1)!);
}
export const speaksOfLastWeek = (text: string) => LAST_WEEK.test(text);
/** Two months in one breath are compared, so neither is this amount's for sure. */
function monthIn(text: string, now: Date): string | undefined {
  const found = new Set([
    ...AGO.filter(([is]) => is.test(text)).map(([, ago]) => monthKey(now, ago)),
    // A month to come is only ever the next one. Every other name is the last one that was.
    ...monthWords.flatMap((is, m) => (is.test(text) ? [monthKey(now, m === (now.getMonth() + 1) % 12 ? -1 : (now.getMonth() - m + 12) % 12)] : [])),
  ]);
  return found.size === 1 ? [...found][0] : undefined;
}

/** "October ke ₹3,300 se ₹1,720 zyada": with two amounts in a clause, a month is only the one's that it stands right beside. */
function monthBeside(before: string, after: string, now: Date): string | undefined {
  const words = before.trim().split(/\s+/).filter((w) => /[\p{L}]/u.test(w));
  while (words.length && EMPTY.has(words.at(-1)!) && !monthIn(words.slice(-2).join(' '), now)) words.pop();
  return monthIn(words.slice(-2).join(' '), now) ?? monthIn(/^\s*(?:(?:in|of|for) \p{L}+|(?:last|this) month)/u.exec(after)?.[0] ?? '', now);
}

type Cue = { is: Is[]; from: number; to: number; noun: boolean; near: number; weak: boolean };
function cuesIn(clause: string): Cue[] {
  let rest = clause;
  const out: Cue[] = [];
  for (const { is, at, noun, near, weak } of CUES) rest = rest.replace(at, (all: string, ...more: unknown[]) => {
    const from = more.find((x) => typeof x === 'number') as number;
    out.push({ is, from, to: from + all.length, noun: !!noun, near: near ?? NEAR, weak: !!weak });
    return ' '.repeat(all.length);
  });
  return out;
}
export const nameHere = (name: string, text: string) => {
  for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) {
    const [a, b] = [text[i - 1] ?? ' ', text[i + name.length] ?? ' '];
    // Marathi joins its endings to a name: "प्रवासासाठी".
    if (!/[\p{L}\p{M}\d]/u.test(a) && (!/[\p{L}\p{M}\d]/u.test(b) || (/[\u0900-\u097f]$/.test(name) && name.length > 3))) return true;
  }
  return false;
};

const STILL = /(?<![\p{L}\p{M}])(?:more|room|spare|enough|aur|और|आणखी|अजून)(?![\p{L}\p{M}])/iu;
/** "₹960 on groceries", "किराने पर ₹960": where money went, with no verb for it. */
const spentOn = (name: string, clause: string) => [`on ${name}`, `at ${name}`, `${name} par`, `${name} पर`, `${name} वर`].some((x) => nameHere(x, clause)) || (name.endsWith('वर') && nameHere(name, clause));

/** A name that is also one of the words above, such as "बाकी" for the other budget, would be read as both. */
export const isName = (name: string) => name.length > 2 && !EMPTY.has(name) && !cuesIn(name).some((c) => c.to - c.from >= name.length);

/** Every amount of a text with what is said about it. `ours` is a text of the phone's own, where every word near an amount is meant. */
export function claimsIn(say: string, names: Names, now: Date, ours = false): Claim[] {
  let lead: Is[] = [];
  let before: string[] = [];
  return bare(say).split(ENDS).flatMap((sentence) => {
    const row = /^\s*(?:[-•]|\d+[.)])\s/.test(sentence);
    if (!row && sentence.trim()) lead = cuesIn(sentence).filter((c) => !c.weak).sort((a, b) => a.from - b.from).at(-1)?.is ?? [];
    const all = saidIn(sentence).filter((x) => x.money || isLoose(x, sentence));
    if (!all.length) { before = [...new Set([...names].flatMap(([name, of]) => (nameHere(name, sentence) ? [of] : [])))]; return []; }
    const cuts = [0, ...[...sentence.matchAll(APART)].filter((m) => !(/(?<![\p{L}\p{M}])the rest(?: of it)?$/iu.test(sentence.slice(0, m.index)) && /^,\s+(?:about )?\*{0,2}\s*₹[\d,]+[\s*]*,?[\s*]*(?:is (?:for|left|yours|free)|stays)(?![\p{L}\p{M}])/iu.test(sentence.slice(m.index)))).flatMap((m) => [m.index, m.index + m[0].length]), sentence.length];
    const [supposed, earlier] = [SUPPOSED.test(sentence), EARLIER.test(sentence)];
    const found = new Map<Said, Claim>(all.map((said) => [said, { said, is: [], of: [], all: false, usual: false, sentence: sentence.trim(), denied: false, loose: false, single: SINGLE.test(sentence), supposed, earlier, beside: false, here: false, group: [], monthly: false, clause: '', row, most: MOST.test(sentence), has: HAS.test(sentence.replace(BEGIN_WITH, (x) => ' '.repeat(x.length)).slice(Math.max(0, said.at - 24), said.end + 12)), ...(row && lead.length && { lead }) }]));
    let named: string[] = [];
    // "They took ₹2,731" speaks of whoever the sentence before named.
    let since: string[] = THEY.test(sentence) ? before : [];
    before = [...new Set([...names].flatMap(([name, of]) => (nameHere(name, sentence) ? [of] : [])))];
    // A month beside another amount is that one's.
    const quiet = cuts.flatMap((a, i) => (i % 2 || all.some((x) => x.at >= a && x.at < cuts[i + 1]) || (i > 0 && COMPARED.test(sentence.slice(cuts[i - 1], a))) ? [] : [sentence.slice(a, cuts[i + 1])])).join(' , ').replace(THAN, ' ');
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const [a, b] = [cuts[i], cuts[i + 1]];
      const clause = sentence.slice(a, b);
      const here = [...new Set([...names].flatMap(([name, of]) => (nameHere(name, clause) ? [of] : [])))];
      if (here.length) named = here;
      else if (ELSEWHERE.test(clause)) named = [];
      since = [...new Set([...since, ...here])];
      const mine = all.filter((x) => x.at >= a && x.at < b);
      if (!mine.length) continue;
      const group = since;
      since = [];
      const one = mine.length === 1;
      const monthOf = (x: Said, n: number) => (one ? monthIn(clause, now) ?? monthIn(quiet, now) : monthBeside(sentence.slice(n ? mine[n - 1].end : a, x.at), sentence.slice(x.end, mine[n + 1]?.at ?? b), now));
      for (const [n, x] of mine.entries()) { const month = monthOf(x, n); Object.assign(found.get(x)!, { group, clause, monthly: one ? MONTHLY.test(clause) : BESIDE_MONTHLY.test(sentence.slice(x.end, b)), of: !ours && mine.length > 1 && /^\s*[:：]/.test(sentence.slice(x.end)) ? [...new Set([...names].flatMap(([name, of]) => (nameHere(name, sentence.slice(a, x.at)) ? [of] : [])))] : here.length ? here : named, here: here.length > 0, beside: here.length > 0 && apart(clause.replace(/\d[\d,.]*/g, ' ').replace(WHEN, ' '), names) === 0, all: TOGETHER.test(clause), usual: USUAL.test(clause), ...(month && { month }) }); }
      const denied = !ours && NOT.test(clause);
      // "Not paid yet" and "no more than" deny something else. Only a plain no beside the word itself is one.
      if (denied && !DENIED.test(clause)) continue;
      // What the app suggests is only called that by the app. "In your emergency fund" is a place for money.
      const cues = cuesIn(clause).filter((c) => ours || c.is[0] !== 'suggested');
      const later = LATER.test(clause);
      // Nobody here reads those eight well enough to choose between two words.
      if (later && (all.length > 1 || cues.length !== 1)) continue;
      const definite = new Set(mine.filter((x, n) => n > 0 && /\b(?:of|out of) (?:the|your)\s*₹?\s*$/.test(sentence.slice(mine[n - 1].end, x.at)) && !/^\s*(?:is|are|was|were|pay|salary|income)\b/.test(sentence.slice(x.end))));
      const wholes = new Set(mine.flatMap((x, n) => { const next = mine[n + 1]; const between = next && sentence.slice(x.end, next.at); return !next ? [] : OF.test(between!) ? [next] : OUT_OF.test(between!) ? [x] : []; }));
      mine.forEach((x, n) => { const next = mine[n + 1]; if (next && (wholes.has(next) || wholes.has(x))) { found.get(x)!.pair = { value: next.value, whole: wholes.has(x) }; found.get(next)!.pair = { value: x.value, whole: wholes.has(next) }; } });
      if (!cues.length && here.length && !STILL.test(clause) && [...names.keys()].some((n) => spentOn(n, clause))) for (const x of mine) Object.assign(found.get(x)!, { is: ['spent'], loose: true });
      if (!cues.length && ELSEWHERE.test(clause) && found.size > mine.length) for (const x of mine) Object.assign(found.get(x)!, { is: ['spent'], loose: true });
      const best = new Map<Said, { gap: number; is: Is[]; loose: boolean }>();
      for (const cue of [...cues].sort((p, q) => Number(p.weak) - Number(q.weak))) {
        const gaps = mine.filter((x) => !wholes.has(x) || (definite.has(x) && cue.from + a >= x.end) || cue.is.some((is) => WHOLES.has(is))).map((x) => {
          const after = x.at - a < cue.from;
          const between = after ? clause.slice(x.end - a, cue.from) : clause.slice(cue.to, x.at - a);
          const gap = apart(between.replace(/\d[\d,.]*/g, ' '), names);
          // "₹350 of the ₹900 left": the nearer one has the word.
          const skips = mine.some((y) => definite.has(y) && y !== x && (after ? y.at > x.at && y.end - a <= cue.from : y.at < x.at && y.at - a >= cue.to));
          return { x, gap, order: gap * 2 + Number(after === cue.noun) + (skips ? 9 : 0), far: between.length };
          // "₹2,400 aapki ₹40,000 ki salary ka 6%": small words between don't count, so the nearer amount decides.
        }).sort((p, q) => p.order - q.order || (cue.is[0] === 'pay' ? p.far - q.far : 0));
        const [to] = gaps;
        if (!to || to.gap > (ours ? 99 : later ? 1 : cue.near)) continue;
        const had = best.get(to.x);
        if (had && cue.weak) continue;
        if (!had || to.gap < had.gap) best.set(to.x, { gap: to.gap, is: cue.is, loose: cue.weak });
        else if (to.gap === had.gap) had.is = [...had.is, ...cue.is];
      }
      for (const [x, { is, loose }] of best) {
        const c = found.get(x)!;
        Object.assign(c, { loose, denied });
        // The least of a bill is also something to pay.
        c.is = is.includes('interest') ? ['interest'] : is.includes('minimum') ? ['minimum'] : [...new Set(is)];
        // "₹13,731 is left in the bank after your bills" is about what is free, and never about the bank itself.
        const over = c.is.includes('bank') && one && cues.some((q) => q.is[0] === 'free' || (STAYS.has(q.is[0]) && AFTER_BILLS.test(sentence.slice(x.end))) || ALL_PAID.test(sentence.slice(x.end).replace(/^\s*(?:is |are )?in (?:the|your) bank/, '')) || (AFTER_BILLS.test(sentence.slice(x.end)) && WHICH_IS_LEFT.test(sentence.slice(x.end))));
        // "Bank mein ₹32,730 extra hai" calls it free by name, and all that is in the bank never is.
        if (over) { c.is = cues.some((q) => q.is[0] === 'free') ? ['free'] : ['free', 'stays']; continue; }
        // "Only ₹590 is left in the bank" is about the bank.
        if (c.is.includes('bank')) c.is = c.is.filter((k) => !['left', 'keeps', 'to_go', 'bill', 'owed'].includes(k));
        // "In the bank there is ₹13,731 extra" has two words for it in every language, and here only one is known.
        if (later && c.is.includes('bank')) c.is = ['bank', 'free', 'stays'];
        // "₹456 more was spent", than the budget has.
        if (later && c.is.includes('spent')) c.is = ['spent', 'over'];
        if (later && c.is.includes('left') && BUDGET_LATER.test(clause)) c.is = ['left'];
        if (OF_PAY.test(clause) && c.is.every((k) => STAYS.has(k))) Object.assign(c, { is: ['stays'], of: ['usual month'] });
        else if (c.usual && c.is.every((k) => k === 'spent') && !cues.some((q) => q.is[0] === 'bill')) c.is = ['usual'];
      }
    }
    for (let i = 0; i + 1 < cuts.length; i += 2) for (const x of all) if (x.at >= cuts[i] && x.end <= cuts[i + 1] && MORE.test(sentence.slice(x.end, cuts[i + 1])) && !found.get(x)!.is.some((is) => MORE_OF.has(is))) found.get(x)!.is = ['diff'];
    // "Under ₹840, which is all that is left in Food": whose it is and what it is stand after it.
    for (const x of found.values()) {
      const which = WHICH.exec(sentence.slice(x.said.end))?.[1];
      if (!which || x.here || saidIn(which).length) continue;
      const [of, is] = [[...new Set([...names].flatMap(([name, id]) => (nameHere(name, which) ? [id] : [])))], cuesIn(which).filter((q) => !q.weak && !q.is.includes('spent')).flatMap((q) => q.is)];
      if (of.length) Object.assign(x, { of, here: true });
      if (x.is.length > 5 && is.length) x.is = [...new Set(is)];
    }
    for (const x of found.values()) {
      const [head, tail] = [sentence.slice(0, x.said.at), sentence.slice(x.said.end)];
      if (AT_MOST.test(tail) || NO_MORE.test(head) || (x.is.length > 0 && x.is.every((is) => ['left', 'limit', 'over', 'diff'].includes(is)))) {
        const of = x.of.length ? [] : BUDGET_WORDS.flatMap(([id, at]) => ([...names.values()].includes(id) && at.test(head) ? [id] : []));
        if (of.length === 1) Object.assign(x, { of, here: true });
      }
      if (AT_MOST.test(tail) || NO_MORE.test(head)) Object.assign(x, { is: [...CEILING], denied: false });
      // "It would go ₹1,350 over" is no spending.
      if (/\b(?:go|goes|going|went)\s*(?:about |around )?₹?\s*$/iu.test(head) && /^\s*(?:over|above|past)\b/iu.test(tail)) x.is = ['over'];
      // "What is missing to reach ₹22,500" names the whole of it.
      if (TO_REACH.test(head)) Object.assign(x, { is: ['target'], loose: true });
      // "Most of your ₹14,260 went to Food" names a part, and the amount is all of it.
      if (MOST_OF.test(head) && WENT.test(tail) && !x.is.some((is) => STAYS.has(is))) Object.assign(x, { of: [], here: false, beside: false, all: true });
      // "DMart ₹1,360 आणि AJIO ₹951 वर गेले" went to them, and "₹951 वर गेले" is over.
      if (x.is[0] === 'over' && /^\s*वर गेल/u.test(tail) && [...names.keys()].some((n) => new RegExp(`${escaped(n)}\\s*₹?\\s*$`, 'iu').test(head))) x.is = ['spent'];
      // What a month to come leaves in the bank is not what is there now.
      if (x.is.includes('bank') && x.month === monthKey(now, -1) && WILL_STAY.test(sentence)) x.is = ['stays', 'left', 'keeps'];
    }
    for (const x of found.values()) if (!x.is.length && x.usual && !x.pair) x.is = ours && /^\s*(?:each|apiece)(?![\p{L}])/iu.test(sentence.slice(x.said.end)) ? ['each'] : ['usual', 'bill', 'stays', 'keeps', 'monthly'];
    // "₹2,400 on 7 Jan" in a row of bills says what it is only at the start of the row.
    if (ours) for (const x of found.values()) if (!x.is.length) x.is = /^ of the ₹[\d,]+ left/.test(sentence.slice(x.said.end)) ? ['keeps'] : [...new Set(cuesIn(sentence).flatMap((c) => c.is))];
    return [...found.values()];
  });
}
/** "You have 6000 left" is money too. A year, a share, a count and a long number that names something aren't. */
const isLoose = (x: Said, text: string) => x.at >= 0 && x.value >= 100 && !(x.value >= 1990 && x.value < 2100) && !/^\s*(?:%|per ?cent|days?|payments?|times|orders|people|months?|weeks|hours|minutes|km|g|kg|ml|दिन|दिवस|पेमेंट|बार|वेळा)/i.test(text.slice(x.end));
const apart = (between: string, names: Names) => {
  let text = between;
  for (const name of names.keys()) if (text.includes(name)) text = text.replace(name, ' ');
  return text.split(/[^\p{L}\p{M}']+/u).filter((w) => w && !EMPTY.has(w)).length;
};
/** Whether a sentence speaks of a bill, a minimum or a debt. */
export const hasToBePaid = (sentence: string) => cuesIn(bare(sentence)).some((c) => c.is.some((is) => is === 'bill' || is === 'minimum' || is === 'owed' || is === 'overdrawn'));
