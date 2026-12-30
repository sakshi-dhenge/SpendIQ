import { plainOf } from './words.ts';
import { isScam } from './scope.ts';

/**
 * What an answer could do better though nothing in it is wrong. It is worth asking once more, and never worth losing the answer:
 * when the second one is no better, the first is said.
 */

const AGAIN = /\b(?:again|repeat|once more|say that|phir se|dobara|fir se|wapas bata\w*|punha|parat)\b|फिर से|दोबारा|दुबारा|पुन्हा|परत सांग/i;
const same = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{Nd}]+/gu, ' ').trim();
const sentences = (say: string) => plainOf(say).split(/(?<=[.!?।])\s+|\n+/).map(same).filter((x) => x.split(' ').length >= 4);

/** What isn't known yet is still not known when they ask again, and another go at it only invents something. */
const NOT_YET = /\b(?:still|being) (?:being )?read\b|\b(?:padh|read)\w* (?:ja|ho|kar) rah\w*|पढ़ा जा|पढ़े जा|पढ़ रह|वाचल[ाीे] जात|वाचत आह|\bnot known yet\b/i;
/** Most of it was said in the turn before, to another question. */
export function repeats(say: string, last: { heard: string; say: string } | undefined, heard: string): boolean {
  if (!last?.say || NOT_YET.test(say) || AGAIN.test(heard) || same(last.heard) === same(heard)) return false;
  const now = sentences(say);
  const was = new Set(sentences(last.say));
  return now.length > 0 && now.filter((x) => was.has(x)).length * 2 > now.length;
}

/** "Show me the sum", "how can it be that much?" */
export const SHOWS_SUM = /\b(?:show|give|tell|walk)\b.{0,20}\b(?:sum|math|maths|calculation|working|breakup|break-?down)\b|\bhow (?:did|do|have) you (?:get|got|work|calculate|arrive|count)\w*|\bhow is (?:that|it|this) (?:made|worked|calculated)\b|\bhow can (?:it|that|this)(?: \w+)? be\b|\bhisaab (?:dikha|bata|samjha)\w*|\bkaise (?:nika\w*|aaya|ho sakta)\b|हिसाब (?:दिखा|बता|समझा)|कैसे (?:निकाल|निकल|आया|हो सकता)|हिशोब (?:दाखव|सांग|समजाव)|कसं (?:काढल|आलं)|कसा काय/i;
/** "What do I do about it?", "kya karun?" */
const WHAT_DO = /\bwhat (?:do|should|can|must) i (?:do|change|fix)\b|\bwhere do i (?:even )?(?:start|begin)\b|\bkya kar(?:u|un|oon?|na chahiye)\b|\bkahan se shuru\b|क्या करूँ|क्या करूं|क्या करना चाहिए|कहाँ से शुरू|काय करू|कुठून सुरू/i;
/** "₹22,500 goes to your reserve", or a row "₹22,500: into a reserve": where the money is to go is a thing to do. */
const TO_WHERE = String.raw`(?:reserve|fund|savings|goal|trip|card|bill|loan|deposit|fd|you|something|yourself)`;
const GOES = new RegExp(String.raw`₹[\d,]+\*{0,2} (?:goes?|should go|can go) (?:in)?to(?:wards?)? (?:[\p{L}-]+ ){0,3}${TO_WHERE}(?![\p{L}])|^\s*[-•]\s*\**₹[\d,]+\**\s*[:–-]\**\s*(?:(?:in)?to|for|towards)\s|₹[\d,]+\*{0,2} (?:[\p{L}\p{M}]+ ){0,3}(?:mein|me|में) (?:jaye|jaay|jaa?en|जाए|जाएं|जाएँ|जाये)[\p{L}\p{M}]*|₹[\d,]+\*{0,2} (?:[\p{L}\p{M}]+ ){0,3}[\p{L}\p{M}]*(?:मध्ये|त) (?:जातील|टाका)`, 'imu');
/** "The main thing to change is …", "one fewer order a week keeps ₹1,040": what to change is a thing to do. */
const CHANGE = /\b(?:(?:main|first|one|biggest|best|easiest) )?thing to (?:change|stop|cut) (?:first )?is\b|\b(?:one|two) (?:fewer|less)\b|\b(?:ek|do) (?:\w+ )?(?:order|meal|ride|baar) kam\b/i;
/** Something to do, in any of the words he uses for it. */
const STEP = /\b(?:pay|keep|set|move|put|start|begin|stop|pause|skip|call|ask|check|cut|cook|cancel|plan|use|save|wait|choose|pick|leave|write|add|limit|clear|avoid|call|tell|report|don['’]?t)\b|\b(?:kijiye|kijie|dijiye|dijie|lijiye|lijie|rakh(?:iye|en|ein|ie)|kar(?:iye|en|ein|ie)|bhar(?:iye|en|ein|ie|na)|rok(?:iye|en|ein|ie)|bataiye|poochh?iye|chhod(?:iye|en|ein)|kam kar(?:ne|ke|o)|(?:move|put|stop|skip|pay|start|cook) kar\w*)\b|कम कर(?:ने|के|ो)|कमी के(?:लं|ल्या)|(?:की|दी|ली)जि(?:ए|ये)|(?:कर|रख|भर|रोक|छोड़|छोड|बना|बता|पूछ|घटा|हटा)(?:िए|िये|इए|इये|ें|एँ|एं)(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])(?:[\p{L}\p{M}]+ (?:नका|नको)|करा|ठेवा|भरा|थांबवा|टाळा|घ्या|द्या|वाचवा|सांगा|विचारा|बघा)(?![\p{L}\p{M}])/iu;
/** Rates, prices and offers of today, which nothing on the phone can answer. */
export const PUBLIC = /\b(?:interest|fd|rd|repo|loans?|gold|silver|ppf|epf|nps|petrol|diesel|inflation|market)\b.*\b(?:rates?|prices?|returns?)\b|\brates? (?:of|on|for|now|today|right now)\b|\b(?:good|best|current|latest|today'?s) (?:\w+ ){0,2}(?:rates?|prices?|offers?)\b|\boffers? (?:on|for|at|from|now|today)\b|(?:ब्याज|व्याज)\s*दर|(?:सोने|गोल्ड|एफ ?डी)\S* .*(?:दर|भाव|रेट)|\b(?:rate|bhav|offer) (?:kya|kitna|kiti|kay)\b/i;
export const OWN = /\b(?:my|mine|mera|meri|mere|majh\w*)\b|मेर[ाेी]|माझ/i;
/** The month's own budgets and goals, in an answer about what the market does. */
const OF_THE_MONTH = /₹[^.!?।]{0,40}\b(?:left|remaining|bach\w*|saved)\b|\b(?:left|saved) (?:in|for)\b|₹[^.!?।]{0,40}(?:बच|बाकी|उरल|शिल्लक)/i;
/** The result has the yes or the no, and it is what they asked. */
const VERDICT = /\bSay (?:this )?first: (?:yes|no|not)\b/;
const SAYS_SO = /(?<![\p{L}\p{M}])(?:yes|no|not|\w+n['’]?t|cannot|on time|depends on (?:the|its) price|haa?n|ji|nahi\w*|mat|time (?:pe|par)|हाँ|हां|जी|नहीं|मत|समय पर|टाइम पर|हो|होय|नाही|नको|वेळेत|वेळेवर)(?![\p{L}\p{M}])/iu;
/** "Yes, more at weekends": the words after the yes say as much as it does. */
const IN_WORDS = /\bSay (?:this )?first: yes, ([^.:;,₹]{4,40})\./;
const ALSO: Record<string, string> = { more: 'zyada|jyada|adhik|ज्यादा|अधिक|जास्त', weekends: 'weekend|वीकेंड|वीकेण्ड|विकेंड' };
const OTHER_WAY = /(?<![\p{L}\p{M}])(?:less|than|fewer|weekdays?|kam|कम|कमी)(?![\p{L}\p{M}])/iu;
function saysTheSame(opening: string, told: string): boolean {
  const words = IN_WORDS.exec(told)?.[1].toLowerCase().split(/\s+/).filter((w) => w.length > 2) ?? [];
  const said = opening.replace(/\u093c/g, '');
  return words.length > 1 && !OTHER_WAY.test(said) && words.every((w) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${w}${ALSO[w] ? `|${ALSO[w]}` : ''})`, 'iu').test(said));
}
const READ_HERE = /^[\p{Script=Latin}\p{Script=Devanagari}\P{L}]*$/u;
/** "One thing keeps ₹1,040": what that thing is was left out. */
const UNNAMED = /(?:एक|दूसरे|एक और|एका|दुसऱ्या|आणखी एका|इस|या) (?:\S+ )?(?:काम|बदलाव|तरीक|बदल|गोष्ट|कदम|आदत|सवयी)\S* (?:से |ने |मुळे )?[^।.]{0,16}₹|\b(?:ek|dusre|ek aur|is) (?:\w+ )?(?:kaam|badla?a?v|change|tareek\w*|kadam|step|aadat) se\b|\b(?:one|another|a single|this) (?:\w+ )?(?:change|thing|step) (?:keeps|saves|can (?:keep|save))\b/i;
const amounts = (say: string) => (plainOf(say).match(/₹\s?[\d,]+/g) ?? []).length;

const ROWS = /Write these \d rows out/;
const OPENING = 160;
/** `told` is what the results of this question say. */
export function couldBeBetter(say: string, heard: string, last?: { heard: string; say: string }, told = ''): string[] {
  return [
    ...(repeats(say, last, heard) ? ['They heard this in your last answer and asked something else. Answer that, with what is new: the reason, how it is made, the next step, or what would change it.'] : []),
    ...(SHOWS_SUM.test(heard) && amounts(say) < 3 && amounts(say) > 0 ? ['They asked how the figure is made. Write the sum out: each part with its amount and what it is, up to the figure. Every part stands in a result.'] : []),
    ...(WHAT_DO.test(heard) && !STEP.test(say) && !GOES.test(say) && !CHANGE.test(say) ? ['They asked what to do. Begin with one thing to do this week that a result gives, such as a change that keeps money or a bill to pay, with its own figure.'] : []),
    ...(VERDICT.test(told) && READ_HERE.test(say) && !SAYS_SO.test(plainOf(say).slice(0, OPENING)) && !saysTheSame(plainOf(say).slice(0, OPENING), told) ? ['They asked yes or no, and the result says which. Begin with it, and then the reason with its figure.'] : []),
    ...(ROWS.test(told) && READ_HERE.test(say) && amounts(say) < 2 ? ['The rows in the result are the answer, and they are missing. Write each of them with its amount.'] : []),
    ...(PUBLIC.test(heard) && !OWN.test(heard) && OF_THE_MONTH.test(plainOf(say)) ? ['They asked what the market does. Answer that, or say where today\'s figure stands, and leave their own budgets and goals out of it.'] : []),
    ...(UNNAMED.test(plainOf(say)) ? ['It gives an amount for a change without saying which change. Name each one as the result does, such as one fewer food order a week.'] : []),
    ...(isScam(heard) && !/1930/.test(say) ? ['It is a fraud. Say so first, and that 1930 is the number to call at once if a code was given or money has gone.'] : []),
  ];
}
