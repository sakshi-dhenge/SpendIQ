import { rupees } from '../../core/format.ts';
import { EVERYDAY, told, type Fact } from './meaning.ts';
import { isKnown, saidIn, type Said } from './numbers.ts';
import type { Proof } from './proof.ts';
import { bare, claimsIn, nameHere, weekSaid } from './reader.ts';

/** What a sentence says of an amount by setting it beside another one, by pointing back at it, or by saying that it will be gone. */

const B = String.raw`(?<![\p{L}\p{M}])`;
const E = String.raw`(?![\p{L}\p{M}])`;
const word = (...all: string[]) => new RegExp(`${B}(?:${all.join('|')})${E}`, 'iu');
const moneyIn = (text: string): Said[] => saidIn(text).filter((x) => x.money && x.at >= 0);

const ABOVE = 'above|over|more than|higher than|greater than|exceeds|past|beyond';
const BELOW = 'below|under|less than|lower than|fewer than|short of';
const ENGLISH = new RegExp(`${B}(?:(${ABOVE})|${BELOW})\\s+(?:(?!by${E})[\\p{L}'-]+\\s+){0,6}(?:₹\\s*)?$`, 'iu');
const MORE = String.raw`zyada|jyada|adhik|upar|jast|ज्यादा|अधिक|ऊपर|जास्त|ఎక్కువ\S*|அதிக\S*|ಹೆಚ್ಚ\S*|കൂടുത\S*|বেশি|વધ[ુાા]\S*|વધારે|ਵੱਧ\S*|ਜ਼ਿਆਦਾ|ਜ਼ਿਆਦਾ|ଅଧିକ`;
const FEWER = String.raw`kam|kami|neeche|कम|कमी|नीचे|తక్కువ\S*|குறை\S*|ಕಡಿಮೆ\S*|കുറ\S*|কম|ઓછ\S*|ਘੱਟ\S*|କମ`;
/** The later half of India's languages says "than" after the amount: "₹15,779 से ज्यादा". */
const INDIAN = new RegExp(String.raw`^\s*(?:[\p{L}\p{M}]+\s+)?(?:se|से|पेक्षा|हून|కంటే|விட|ಗಿಂತ\S*|\S*ക്കാൾ|চেয়ে|থেকে|કરતાં|ਨਾਲੋਂ|ਤੋਂ|ଠାରୁ|ଅପେକ୍ଷା)\s+(?:(?:bhi|kaafi|kahin|pehle hi|already|भी|काफी|कहीं|पहले ही|आधीच|खूप)\s+)?(?:(${MORE})|(?:${FEWER}))${E}`, 'iu');
/** Between an amount and what it is compared with only this may stand, or the comparison is of something else that was named. */
const LINK = new Set(`in on at for of so far this month week till until by now today and but which that it it's its is are was were has have gone went goes spent used already still even actually well much slightly only just a an the little bit days payments orders
jo yeh ye woh wo hai hain ho hue hua gaye gaya gayi kharch lagbhag ke ka ki mein aur lekin ab tak pichhle pichle mahine aam is us
जो यह ये वह वे है हैं हो हुए हुआ गए गया गई खर्च के का की में और लेकिन अब तक पिछले महीने आम इस उस जे हे ते हा ही झाले झाला गेले आहे आहेत आणि पण मागच्या महिन्याच्या नेहमीच्या महिन्यापेक्षा एकूण कुल`.split(/\s+/));
const LINKS = word('it', "it's", 'which', 'that', 'this', 'is', 'are', 'was', 'were', 'jo', 'yeh?', 'woh?', 'hain?', 'जो', 'यह', 'ये', 'वह', 'है', 'हैं', 'जे', 'हे', 'ते', 'आहेत?');
const MONTHS = /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|जन|फर|मार्च|अप्रै|मई|जून|जुल|अग|सित|अक्|नव|दिस|जाने|फेब्रु|एप्रि|ऑग|सप्|ऑक्|नोव्|डिस)/iu;
const isLink = (text: string, names: string[]) => {
  let rest = ` ${text} `;
  for (const n of names) rest = rest.replace(new RegExp(`${B}(?:(?:on|at|for|in) )?${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${E}`, 'giu'), ' ');
  return LINKS.test(text) && rest.split(/[^\p{L}\p{M}']+/u).every((w) => !w || LINK.has(w) || MONTHS.test(w));
};
const POINTS = /^\W*(?:that|this|it|yeh?|woh?|यह|ये|वह|हे|ते)(?![\p{L}\p{M}])/iu;
/** "₹14,260, already above the usual ₹15,779" is the wrong way round, whatever the two are. "₹1,000 more than ₹4,160" is a difference. */
function wrongWay(sentence: string, before: string, p: Proof): string | undefined {
  const all = moneyIn(sentence);
  const names = [...p.names.keys()];
  const earlier = moneyIn(before);
  for (const [i, b] of all.entries()) {
    const from = i ? all[i - 1].end : 0;
    const a = i ? all[i - 1] : POINTS.test(sentence) && earlier.length === 1 ? earlier[0] : undefined;
    if (!a) continue;
    const between = sentence.slice(from, b.at);
    const en = ENGLISH.exec(between);
    const hi = en ? null : INDIAN.exec(sentence.slice(b.end));
    if (!en && !hi) continue;
    // Without a letter between them it is how much more, and not what is more.
    const link = en ? between.slice(0, en.index) : between.replace(/₹\s*$/, '');
    if (!isLink(link, names)) continue;
    const above = !!(en ? en[1] : hi![1]);
    if (above ? a.value < b.value * 0.995 : a.value > b.value * 1.005) return `${rupees(a.value)} is ${a.value < b.value ? 'less' : 'more'} than ${rupees(b.value)}, and you said it the other way round.`;
  }
  return undefined;
}

const GONE = word('(?:will|is going to|would) (?:all |soon |then )*(?:be (?:all )?(?:gone|over|used up|finished|spent)|run out|disappear|finish)', "(?:it|that)'ll (?:be gone|run out)", 'runs out', '(?:khatam|khatm|khalaas) ho ?ja\\w+', '(?:खत्म|समाप्त) हो ?जा\\S+', 'संप(?:ेल|तील|णार|ून जा\\S+)', 'খরচ হয়ে যাবে|শেষ হয়ে যাবে', 'தீர்ந்து\\s?(?:விடும்|போகும்)|தீர்ந்துவிடும்', 'అయిపోతుంది|అయిపోతాయి', 'ಮುಗಿದು ಹೋಗುತ್ತದೆ|ಖಾಲಿಯಾಗುತ್ತದೆ|ಮುಗಿಯುತ್ತದೆ', 'തീരും|തീർന്നുപോകും', '(?:ખતમ|પૂરા|પૂરું) થઈ જશે', '(?:ਖਤਮ|ਖ਼ਤਮ) ਹੋ ਜਾ\\S+', '(?:ସରି|ଶେଷ ହୋଇ) ଯିବ');
const NOT = word('not', "won't", 'never', 'nahi', 'nahin', 'नहीं', 'नाही');
const IF = word('if', 'unless', 'agar', 'अगर', 'जर', 'before (?:it|that|they)');
/** What is free is there once and stays until it is spent, and only a result knows when money ends. */
function gone(sentence: string, last: Fact[], factsOf: (x: string) => Fact[], results: string): string | undefined {
  if (!GONE.test(sentence) || NOT.test(sentence) || IF.test(sentence)) return undefined;
  const here = factsOf(sentence);
  const of = [...here, ...(here.length || !POINTS.test(sentence) ? [] : last)].find((f) => ['free', 'bank'].includes(f.is));
  return of && !/\b(?:runs? out|be gone|lasts? without pay)\b/i.test(results) ? `${told(of)}, and no result says that it will be gone. Leave that out.` : undefined;
}

/** "That is what a usual month leaves": said of the amount before it, without one of its own. */
const THAT_IS = /^\W*(?:and )?(?:that|this|it)(?:'s| is| was) (?:also |just |only |exactly |about )*(?:what|the amount|how much|all that)(?![\p{L}])/iu;
const THAT_SUM = word('(?:yeh?|itni|utni|यह|ये|इतनी|उतनी|ही|एवढी|इतकी) (?:hi |ही )?(?:rakam|raqam|रकम|रक्कम|राशि)', '(?:this|that|the same) (?:same )?(?:amount|sum)', 'itna hi', 'इतना ही', 'एवढेच', 'इतकेच');
const COMPARES = word('more', 'less', 'than', 'under', 'over', 'above', 'below', 'within', 'half', 'part', 'from', 'out of', 'se', 'zyada', 'kam', 'से', 'में से', 'ज्यादा', 'कम', 'पेक्षा', 'पैकी', 'जास्त', 'कमी');
const USUAL_MONTH = word('(?:usual|normal|typical|average|every|each) month', 'aa?m mah?in\\w*', 'har mah?ine', 'आम महीन\\S*', 'हर महीने', 'नेहमीच्या महिन\\S*', 'दर महिन\\S*');
const LEAVES = word('leaves?', 'left', 'stays?', 'over', 'free', 'spare', 'bach\\w*', 'बच\\S*', 'उर\\S*', 'वाच\\S*');
function pointed(sentence: string, before: string, last: Fact[], p: Proof): string | undefined {
  if (saidIn(sentence).some((x) => x.money) || /\?\s*$/.test(sentence) || !(THAT_IS.test(sentence) || THAT_SUM.test(sentence)) || COMPARES.test(sentence)) return undefined;
  if (!USUAL_MONTH.test(sentence) || !LEAVES.test(sentence)) return undefined;
  const said = moneyIn(before);
  // The amount may stand a sentence further back.
  const all = said.length ? said : last.map((f) => ({ value: f.amount, about: false, slack: 0.5 }));
  const stays = p.facts.find((f) => f.is === 'stays' && f.of === 'usual month');
  if (!all.length || all.some((x) => p.facts.some((f) => ['stays', 'keeps'].includes(f.is) && isKnown(x, new Set([f.amount]))))) return undefined;
  return `${rupees(all.at(-1)!.value)} is not what a usual month leaves${stays ? `: that is ${rupees(stays.amount)}` : ''}.`;
}

/** "₹3,229 a month, which is extra in the bank": what changes would keep isn't there yet. */
const WHICH = /^[^₹.!?।]*?,?\s(?:which|that|jo|जो|जे|je)(?![\p{L}\p{M}])([^₹.;!?।]*)/iu;
const IN_BANK = word('in (?:the|your) (?:bank|account)', 'bank (?:mein|me)', 'बैंक में', 'खाते में', 'बँकेत', 'खात्यात');
function notThere(sentence: string, p: Proof): string | undefined {
  for (const x of moneyIn(sentence)) {
    const which = WHICH.exec(sentence.slice(x.end))?.[1];
    const mine = p.facts.filter((f) => isKnown(x, new Set([f.amount])));
    if (which && IN_BANK.test(which) && !NOT.test(which) && mine.length && mine.every((f) => ['keeps', 'diff', 'each'].includes(f.is))) return `${told(mine[0])}, and it is not in the bank now.`;
  }
  return undefined;
}
/** "Most of your pay goes to ₹13,731": money that is still there went nowhere. */
const GOES = /(?<![\p{L}])(?:goes|go|went|going) (?:in)?to (?:the |your |about )*₹?\s*$/iu;
function wentTo(sentence: string, p: Proof): string | undefined {
  const x = moneyIn(sentence).find((m) => GOES.test(sentence.slice(0, m.at)) && p.facts.some((f) => isKnown(m, new Set([f.amount]))) && p.facts.every((f) => !isKnown(m, new Set([f.amount])) || ['free', 'bank'].includes(f.is)));
  return x && `${told(p.facts.find((f) => isKnown(x, new Set([f.amount])))!)}, and nothing that money goes to.`;
}
/** "₹32,730 minus ₹8,460 minus ₹6,050", said to be an amount that it isn't. */
const TAKES = /^\s*(?:-|−|–|minus|less)\s*(?:the |your )?₹?\s*$/iu;
function chained(sentence: string, before: string, last: Fact[]): string | undefined {
  const all = moneyIn(sentence);
  const from = all.findIndex((x, i) => i + 1 < all.length && TAKES.test(sentence.slice(x.end, all[i + 1].at)));
  if (from < 0) return undefined;
  let [to, sum] = [from, all[from].value];
  while (to + 1 < all.length && TAKES.test(sentence.slice(all[to].end, all[to + 1].at))) sum -= all[++to].value;
  const said = [...all.slice(0, from), ...all.slice(to + 1)].map((x) => x.value);
  const meant = said.length ? said : POINTS.test(sentence) ? [...moneyIn(before).map((x) => x.value), ...last.map((f) => f.amount)] : [];
  return meant.length && !meant.some((n) => Math.abs(n - Math.abs(sum)) <= 1) ? `Those come to ${rupees(Math.abs(sum))}, and you said ${rupees(meant.at(-1)!)}. Leave the sum out.` : undefined;
}
/** What is free is there once. An amount that so many months of something else add up to never grows out of it. */
const GROWS = word('(?:grows?|adds? up|builds? up|turns?) (?:up )?(?:in)?to', 'becomes?', '(?:badhkar|badh ke) \\S+', 'ban (?:jayega|jayenge|jaega)', '(?:बढ़कर|बढकर)', 'बन जा\\S+', 'होतील');
const YEARS = /(\d+)[\s-]*(?:years?|saal|साल|वर्ष\S*)/iu;
function grown(sentence: string, last: Fact[], factsOf: (x: string) => Fact[], p: Proof): string | undefined {
  const years = Number(YEARS.exec(sentence)?.[1] ?? 0);
  const all = moneyIn(sentence);
  if (!years || !all.length || !GROWS.test(sentence)) return undefined;
  const from = all.length > 1 ? factsOf(sentence) : last;
  const source = from.find((f) => ['free', 'bank'].includes(f.is));
  const monthly = source && p.facts.find((f) => ['stays', 'monthly', 'keeps', 'suggested'].includes(f.is) && f.amount !== source.amount && Math.abs(all.at(-1)!.value / (f.amount * 12 * years) - 1) < 0.02);
  return monthly && !from.some((f) => f.amount === monthly.amount) ? `${told(source)} once. ${rupees(all.at(-1)!.value)} is what ${rupees(monthly.amount)} put by every month comes to in ${years} years.` : undefined;
}

/** To put by, to move or to pay an amount, as a thing to do. "You pay ₹2,400 a month" isn't one. */
const HAND_OVER = /(?<![\p{L}])(?<!(?:you|they|we|i) )(?:put|set|keep|mov(?:e|ing)|pay|clear|settle|transfer|send|save)(?![\p{L}])[^₹]*₹?\s*$/iu;
const HAND_OVER_AFTER = /^[^₹]*?(?<![\p{L}\p{M}])(?:(?:alag |jama |side mein )?(?:rakh|kar|bhar|chuka|daal|bhej|de)(?:iye|o|ein|en| ?(?:lijiye|dijiye|lein|dein|lo|do))|(?:di|ki|li)jiye|(?:अलग |जमा )?(?:रख|कर|भर|चुका|डाल|भेज)(?:िए|िये|ें|ो| ?(?:लीजिए|दीजिए|लें|दें|लो|दो))|(?:दी|की|ली)जिए|(?:बाजूला |वेगळे )?(?:ठेवा|भरा|टाका|पाठवा|वळवा))(?![\p{L}\p{M}])/iu;
const TODAY = word('today', 'now', 'right away', 'aaj', 'abhi', 'आज', 'अभी', 'आत्ता', 'आताच');
const PAYDAY = word('(?:pay|salary) (?:comes|arrives|lands|day)', 'payday', '(?:when|once|after|with) (?:your |the )?(?:next )?(?:pay|salary)', '(?:salary|pagaa?r\\w*|pay) (?:\\w+ )?(?:aa?t\\w*|aane|aayeg\\w*|aaye|milt\\w*|milne|par|ke baad)', '(?:सैलरी|तनख्वाह|पगार)\\S*(?: \\S+)? (?:आत\\S*|आने|आएग\\S*|आए|मिल\\S*|पर|के बाद|झाल\\S*|आल\\S*|नंतर)');
const LATER_DAY = /\d{1,2}(?:st|nd|rd|th)? \p{L}{3,}|(?<![\p{L}])(?:later|next|every|each|per|har|then|हर|दर|अगले|agle|phir|फिर|मग)(?![\p{L}])/iu;
const most = (all: number[]) => (all.length ? Math.max(...all) : undefined);
const MANY_MONTHS = /\b(?:every|each|har) (?:payday|month|mahin\w*)\b.*\bin (?:about |around )?(?:\d+|two|three|four|five|six|seven|eight|nine|ten) months\b|हर (?:महीन|सैलरी).*महीन\S* में|दर महिन.*महिन/iu;
/** Nobody can put by or pay more today than the bank has, nor more out of a bonus than it is. What comes on payday counts then. */
function tooMuch(sentence: string, p: Proof): string | undefined {
  const bank = p.facts.find((f) => ['bank', 'overdrawn'].includes(f.is));
  const [once, pay] = [most(p.facts.filter((f) => f.is === 'pay' && f.of === 'once').map((f) => f.amount)), most(p.facts.filter((f) => f.is === 'pay' && !f.of).map((f) => f.amount))];
  const has = bank && (bank.is === 'overdrawn' ? -bank.amount : bank.amount) + (once ?? 0);
  for (const c of claimsIn(sentence, p.names, p.now)) {
    if (!c.said.money || c.monthly || NOT.test(c.clause) || /n['’]t(?![\p{L}])|\bcannot\b/iu.test(c.clause)) continue;
    const [at, text] = [c.clause.indexOf(c.said.text), c.sentence];
    const [before, after] = at < 0 ? [text.slice(0, c.said.at), text.slice(c.said.end)] : [c.clause.slice(0, at), c.clause.slice(at + c.said.text.length)];
    if (!HAND_OVER.test(before) && !HAND_OVER_AFTER.test(after)) continue;
    if (once !== undefined && c.said.value > once && INTO.test(c.clause) && !IN_TIME.test(text)) return `${rupees(c.said.value)} is more than the ${rupees(once)} this is about. Say an amount out of that.`;
    const onPayday = PAYDAY.test(text);
    // "₹9,100 on every payday has ₹90,000 there in 10 months" pays nothing at once.
    if (onPayday && MANY_MONTHS.test(text)) continue;
    if (has === undefined || (onPayday && pay === undefined) || !(onPayday || TODAY.test(c.clause) || (TODAY.test(text.slice(0, c.said.at).split(/[,:;]/)[0]) && !LATER_DAY.test(c.clause)))) continue;
    if (c.said.value > Math.max(0, has) + (onPayday ? pay! : 0) + 1) return `The bank ${bank!.is === 'overdrawn' ? `is ${rupees(bank!.amount)} below zero` : `has only ${rupees(bank!.amount)}`}, so nobody can put aside or pay ${rupees(c.said.value)} ${onPayday ? 'even then' : 'today'}. Say what can be paid now, such as the minimum, and the rest on payday.`;
  }
  return undefined;
}
const INTO = word('(?:in)?to', 'aside', 'mein', 'me', 'alag', 'में', 'अलग', 'बाजूला', '\\S+(?:त|मध्ये)');
/** A reserve is built over months, and may be more than one bonus. */
const IN_TIME = word('until', 'till', 'over time', 'over (?:the|a|\\d+)', 'months?', 'build\\w*', 'reach\\w*', 'aim', 'slowly', 'jab tak', 'dheere', 'mah?in\\w*', 'जब तक', 'धीरे', 'महीन\\S*', 'महिन\\S*', 'हळूहळू');

const PAY = String.raw`(?:pay|salary|pay ?day|pagaa?r\w*|tankhwah|वेतन|सैलरी|तनख्वाह|पगार\S*)`;
const ITS = String.raw`(?:us|is|उस|इस)(?:se|के|से) (?:pehle|पहले)|त्याआधी|त्यापूर्वी`;
const BEFORE_PAY = new RegExp(String.raw`${B}(?:before (?:your |the )?(?:next )?${PAY}|${PAY} (?:\S+ )?(?:se |से )(?:pehle|पहले)|${PAY}(?:च्या)? ?(?:आधी|पूर्वी)|${PAY}(?:[^.;]{0,40}[,;] ?|[^.;]{0,30} (?:and |aur |और )?)(?:before (?:that|then)|${ITS}))${E}`, 'iu');
const AFTER_PAY = new RegExp(String.raw`${B}(?:after (?:your |the )?(?:next )?${PAY}|${PAY} (?:\S+ )?(?:ke |के )(?:baad|बाद)|${PAY}(?:ा?नंतर)|${PAY}[^.;]{0,40}[,;]? (?:after (?:that|then)|(?:uske|iske) baad|(?:उस|इस)के बाद|त्यानंतर))${E}`, 'iu');
const HAS_TO_GO = word('due', 'owed?', '(?:has|have|need|needs) to be paid', '(?:must|to) (?:be paid|pay)', 'goes? out', 'leaves?', 'den[aei]', 'bharn[aei]', 'chukan[aei]', 'nikal\\w*', 'katega', 'देन[ाेी]', 'भरन[ाेी]', 'चुकान[ाेी]', 'निकल\\S*', 'कट\\S*', 'द्याय\\S*', 'भराय\\S*', 'जाणार');
const dayIn = (text: string) => /(?<![\d,])(\d{1,2})(?:st|nd|rd|th)? (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|जन|फर|मार्च|अप्रै|एप्रि|मई|मे|जू|जु|अग|ऑग|सि|सप|अक्|ऑक्|नव|नोव्|दिस|डिस|जाने|फेब्रु)/iu.exec(text)?.[1];
/** A bill whose day is after the pay isn't due before it, and the other way round. */
function wrongSide(sentence: string, p: Proof): string | undefined {
  const [early, late] = [BEFORE_PAY.test(sentence), AFTER_PAY.test(sentence)];
  if (!p.payOn || early === late || !HAS_TO_GO.test(sentence) || NOT.test(sentence) || IF.test(sentence)) return undefined;
  const all = moneyIn(sentence);
  for (const [i, x] of all.entries()) {
    const on = (p.dues ?? []).filter((d) => isKnown(x, new Set([d.amount]))).map((d) => d.on);
    if (!on.length || !on.every((d) => (early ? d > p.payOn! : d < p.payOn!))) continue;
    // With its own day beside it, everybody sees when it is.
    if (on.some((d) => Number(d.slice(8)) === Number(dayIn(sentence.slice(x.end, all[i + 1]?.at))))) continue;
    return `${rupees(x.value)} has to be paid on ${on[0]}, which is ${early ? 'after' : 'before'} their pay on ${p.payOn}. Say it that way round.`;
  }
  return undefined;
}

const PAY_WORD = new RegExp(String.raw`${B}${PAY}${E}`, 'iu');
/** "The card bill is due on 1 January", which is the day the pay comes. Only the part of a sentence that has no word for pay in it. */
function wrongDay(sentence: string, p: Proof): string | undefined {
  if (!p.dues?.length || !HAS_TO_GO.test(sentence) || NOT.test(sentence) || IF.test(sentence) || /\?\s*$/.test(sentence)) return undefined;
  const money = moneyIn(sentence);
  const said = (text: string) => text.split(PARTS).flatMap((x) => (PAY_WORD.test(x) || BEFORE_PAY.test(x) || AFTER_PAY.test(x) ? [] : [dayIn(x)])).filter((x) => x !== undefined).map(Number);
  const off = (text: string, mine: { on: string; amount: number }[]) => {
    const days = said(text);
    return days.length > 0 && mine.length > 0 && !mine.some((d) => days.includes(Number(d.on.slice(8)))) ? `${rupees(mine[0].amount)} has to be paid by ${mine[0].on}, and not on another day.` : undefined;
  };
  if (!money.length) {
    const named = [...p.names].flatMap(([name, of]) => (nameHere(name, sentence) ? [of] : []));
    const mine = p.dues.filter((d) => d.of && named.some((of) => d.of === of || d.of!.startsWith(`${of}:`)));
    return new Set(mine.map((d) => d.of)).size === 1 ? off(sentence, mine) : undefined;
  }
  for (const [i, x] of money.entries()) {
    const wrong = off(sentence.slice(x.end, money[i + 1]?.at), p.dues.filter((d) => x.value === d.amount));
    if (wrong) return wrong;
  }
  return undefined;
}

const FOR_A_MONTH = new RegExp(String.raw`${B}(?:(?:enough|sufficient|covers?|lasts|last(?= (?:you|for|a|the))) (?:(?:for|to|cover|last|you|all|of|a|an|the|one|full|whole|usual|normal|entire) )*months?(?! (?:and|or) )|(?:mah?in[ae]|महीन[ाे]|महिन\S*) (?:bhar )?(?:(?:ke|के) (?:liye|लिए) |साठी )?(?:(?:kaa?fi|काफी|पर्याप्त) (?:hai|hain|hoga|honge|nahi\w*|है|हैं|होगा|होंगे|नहीं|आहेत?|नाही)|पुरेस\S*|पुरतील|chal\w*|चल\S*))${E}`, 'iu');
const EVERYDAY_WORD = word('everyday', 'day[- ]to[- ]day', 'daily', 'roz(?:ana|marra)? k[aei]', 'रोज\\S* क[ाेी]', 'रोजच\\S*');
/** "₹24,010 is not enough for a month", when a month takes less than that, or the other way round. */
function monthEnough(sentence: string, before: string, p: Proof): string | undefined {
  if (!FOR_A_MONTH.test(sentence) || /\?\s*$/.test(sentence) || IF.test(sentence)) return undefined;
  const here = moneyIn(sentence);
  const x = here.length === 1 ? here[0] : !here.length && POINTS.test(sentence) ? moneyIn(before).at(-1) : undefined;
  const month = p.facts.find((f) => f.is === 'usual' && f.of === (EVERYDAY_WORD.test(`${before} ${sentence}`) ? EVERYDAY : 'usual month'));
  if (!x || !month || p.facts.some((f) => f.is === 'usual' && isKnown(x, new Set([f.amount])))) return undefined;
  const no = NOT.test(sentence) || /n['’]t(?![\p{L}])/iu.test(sentence);
  return no === x.value >= month.amount ? `${told(month)}, so ${rupees(x.value)} is ${no ? '' : 'not '}enough for one.` : undefined;
}

/** What a whole month takes is not what is still to be paid until the pay, when that is days away. */
const PARTS = /[,;]|(?<![\p{L}\p{M}])(?:and|but|aur|lekin|और|लेकिन|आणि|पण)(?![\p{L}\p{M}])/iu;
function dueBefore(sentence: string, p: Proof): string | undefined {
  if (!p.payOn || !BEFORE_PAY.test(sentence) || IF.test(sentence.replace(BEFORE_PAY, ' ')) || new Date(`${p.payOn}T00:00:00`).getTime() - p.now.getTime() > 25 * 86_400_000) return undefined;
  const all = moneyIn(sentence);
  for (const [i, x] of all.entries()) {
    const [head, tail] = [sentence.slice(i ? all[i - 1].end : 0, x.at), sentence.slice(x.end, all[i + 1]?.at)];
    const cut = i ? PARTS.exec(head) : undefined;
    if (!BEFORE_PAY.test(i ? (cut ? head.slice(cut.index + cut[0].length) : '') : head) && !BEFORE_PAY.test(tail.split(PARTS)[0])) continue;
    const mine = p.facts.filter((f) => isKnown(x, new Set([f.amount])));
    const month = mine.find((f) => (f.is === 'usual' && ['usual month', EVERYDAY].includes(f.of ?? '')) || (f.is === 'bill' && ['usual month', 'regular'].includes(f.of ?? '')));
    if (month && !mine.some((f) => f.is === 'need' || f.is === 'minimum' || f.of === 'due') && !p.dues?.some((d) => isKnown(x, new Set([d.amount])))) return `${rupees(x.value)} is what a whole usual month takes${month.is === 'bill' ? ' in regular payments' : ''}, and not what is still to be paid before their next pay.`;
  }
  return undefined;
}

const UNIT = String.raw`(?:rides?|orders?|trips?|visits?|meals?|deliver(?:y|ies)|राइड\S*|राईड\S*|ऑर्डर\S*)`;
const ONE_AFTER = new RegExp(String.raw`^\s*(?:(?:for |ki |ka |की |का |में |mein )?(?:an?|per|each|every|one|ek|har|एक|हर|प्रति) (?:\p{L}+ )?${UNIT}|each|apiece|प्रत्येकी)${E}`, 'iu');
const ONE_BEFORE = new RegExp(String.raw`${B}(?:an?|per|each|every|one|ek|har|एक|हर|प्रति|प्रत्येक|एका) (?:(?!fewer|less|kam)\p{L}+ )?${UNIT}(?: (?:costs?|is|was|takes?|comes? to|at|for|of|you|now|there|usually|about|around|roughly|only|almost|nearly|mein|ka|ki|ke|kareeb|lagbhag|की|का|के|में|पर|करीब|लगभग|साधारण|सुमारे))*\s*(?:₹\s*)?$`, 'iu');
/** "One food order usually costs", or "a ride" after the amount: the price of one. */
export const ofOne = (before: string, after: string) => ONE_AFTER.test(after) || ONE_BEFORE.test(before);
const OR = word('or', 'and', 'instead of', 'versus', 'vs', 'against', 'than', 'while', 'ya', 'aur', 'या', 'और', 'किंवा', 'आणि');
/** Says itself that it is all of them. */
const IN_ALL = /^\s*(?:(?:in|for|over|from|mein|में) (?:all|total|\d+)|together)|^[^₹,;.]*(?<![\p{L}\p{M}])(?:took|spent|went|this month|last month|so far|is mah\w*|इस मह\S*|या महि\S*)(?![\p{L}\p{M}])/iu;
/** "Rapido at ₹121 a ride or Uber at ₹599", which is all of their Uber rides: what a place got in all, told as the price of one. */
function totalAsOne(sentence: string, p: Proof): string | undefined {
  if (!p.paid) return undefined;
  const all = moneyIn(sentence);
  let carries = false;
  for (const [i, x] of all.entries()) {
    const [head, tail] = [sentence.slice(i ? all[i - 1].end : 0, x.at), sentence.slice(x.end, all[i + 1]?.at)];
    const one = ONE_AFTER.test(tail) || ONE_BEFORE.test(head);
    const also: boolean = carries && OR.test(head) && !IN_ALL.test(tail) && !/\b(?:took|spent|went|total|in all|gaye|kharch)\b|खर्च|कुल|एकूण/iu.test(head);
    carries = one || also;
    if (!carries || p.given.has(x.value)) continue;
    const mine = p.facts.filter((f) => isKnown(x, new Set([f.amount])));
    if (!mine.some((f) => f.is === 'spent' && f.of) || mine.some((f) => ['each', 'suggested', 'target'].includes(f.is))) continue;
    const near = [...p.names].filter(([name, of]) => of.startsWith('at ') && head.includes(name)).map(([, of]) => of);
    const places = near.length ? near : [...p.names].filter(([name, of]) => of.startsWith('at ') && sentence.includes(name)).map(([, of]) => of);
    if ((places.length ? places : ['all']).some((of) => [...(p.paid!.get(of) ?? [])].some((n) => isKnown(x, new Set([n]))))) continue;
    return `${told(mine.find((f) => f.is === 'spent' && f.of)!)} in all, for several payments, and that is not the price of one.`;
  }
  return undefined;
}

const HOW_MUCH = /^\s*(?:rupees )?(?:(more|higher|zyada|jyada|adhik|ज्यादा|अधिक|जास्त)|less|lower|fewer|kam|कम|कमी)(?![\p{L}\p{M}])/iu;
/** Nothing but the difference is said, so it is of the two amounts before it. */
const ONLY_THAT = /^\s*(?:more|less|zyada|jyada|kam|ज्यादा|कम|जास्त|कमी)(?: (?:in all|overall|in total|altogether|now|hai|hua|है|आहे))*[^\p{L}]*$/iu;
/** "Quick delivery took ₹150 more" is of something else than the two amounts. */
const OF_THEM = /^(?:[^\p{L}]|(?:that|this|it|so|and|which|is|are|was|were|about|around|only|just|by|you|you['’]ve|spent|have|has|also|the|difference|day|week|month|yaani|yani|yeh?|toh?|matlab|यह|ये|तो|यानी|मतलब|आप|आपने|हे|ते|म्हणजे|तुम्ही)(?![\p{L}\p{M}]))*$/iu;
const BESIDE = word('against', 'than', 'versus', 'vs', 'compared (?:to|with)');
/** "₹2,520 against ₹2,650. That is ₹130 more": the difference is right, and its direction isn't. */
function otherWay(sentence: string, before: string): string | undefined {
  const x = moneyIn(sentence).find((m) => HOW_MUCH.test(sentence.slice(m.end)));
  if (!x || weekSaid(sentence, x) === 1) return undefined;
  const text = `${before} ${sentence}`;
  const [one, two, ...more] = moneyIn(before);
  if (one && two && !more.length && moneyIn(sentence).length === 1 && OF_THEM.test(sentence.slice(0, x.at)) && ONLY_THAT.test(sentence.slice(x.end)) && (BESIDE.test(before.slice(one.end, two.at)) || (weekSaid(before, one) ?? 2) + (weekSaid(before, two) ?? 2) === 1) && !isKnown(x, new Set([Math.abs(one.value - two.value)]))) return `${rupees(one.value)} and ${rupees(two.value)} are ${rupees(Math.abs(one.value - two.value))} apart, and not ${rupees(x.value)}.`;
  const all = moneyIn(text).filter((m) => m.value !== x.value);
  for (const [i, b] of all.entries()) {
    const a = all[i - 1];
    if (!a || !isKnown(x, new Set([Math.abs(a.value - b.value)]))) continue;
    const [first, second] = [weekSaid(text, a), weekSaid(text, b)];
    const now = first === 0 || second === 1 ? a : first === 1 || second === 0 ? b : BESIDE.test(text.slice(a.end, b.at)) ? a : undefined;
    if (!now) continue;
    const more = !!HOW_MUCH.exec(sentence.slice(x.end))![1];
    if (more !== now.value > (now === a ? b : a).value) return `${rupees(now.value)} is ${more ? 'less' : 'more'} than ${rupees((now === a ? b : a).value)}, and you said it the other way round.`;
  }
  return undefined;
}

const SPARE = 'extra|spare|surplus|free';
const NONE_FREE = new RegExp(String.raw`${B}(?:(?:no|(?:do|does|is|are|has|have)n['’]t (?:have |got )?any|not any) (?:${SPARE})(?: (?:money|cash|amount|funds?|balance|left|there|shown|showing|now|today|right|in|at|the|your|bank|account))*(?=\W*$| (?:to|for|and|so|but|because)${E}|[,;.])|(?:nothing|not (?:a rupee|anything|much)) (?:is |left |that is )*(?:${SPARE})(?=\W*$|[,;.]| (?:is (?:left|there|free|in)|left|in|there|shown|now|right|today|at the moment|to|for|and|so|but)${E})|no money (?:is |left )?(?:${SPARE})|(?:kuch(?: bhi)?|koi) (?:extra|free|faa?ltu|khali)(?: (?:paisa|paise|rakam))? (?:nahi|nahin|nhi)|(?:extra|faa?ltu|khali) (?:paisa|paise|rakam) (?:nahi|nahin|nhi)|(?:कुछ(?: भी)?|कोई) (?:एक्स्ट्रा|फ्री|अतिरिक्त|खाली|फालतू)(?: (?:पैसा|पैसे|रकम))? (?:नहीं|नही)|(?:एक्स्ट्रा|अतिरिक्त|फालतू) (?:पैसा|पैसे|रकम) (?:नहीं|नही)|काही(?:ही|च)? (?:मोकळ\S*|अतिरिक्त|जास्तीच\S*|एक्स्ट्रा|फ्री)(?: (?:पैसे|रक्कम))?(?: \S+)? ?(?:नाही\S*)|(?:मोकळ\S*|अतिरिक्त|जास्तीच\S*) (?:पैसे|रक्कम) (?:नाही\S*))${E}`, 'iu');
/** After something that hasn't happened, or in a month to come. */
const COSTS = /(?:cost|pay|paid|charg|add|tak|ow|need|go|spen[dt])(?:s|es|ing|ed)? (?:you |up )?(?:nothing|no|not)(?![\p{L}])|(?:nahi|nahin|नहीं|नाही) (?:lag|den|de|kat|pad|bhar|लग|दे|कट|पड|लाग|भर)/iu;
const NOT_NOW = word('then', 'after', 'will', 'would', 'could', 'leav(?:es?|ing)', 'both', 'once', 'when', 'until', 'next', 'usual', 'budgets?', 'cards?', 'without', 'toh?', 'baad', 'phir', 'agl\\w*', 'तो', 'तब', 'बाद', 'फिर', 'अगल\\S*', 'बजट', 'मग', 'तर', 'नंतर', 'पुढ\\S*', 'बजेट\\S*');
/** Nothing extra in the bank, while something is free now. */
function nothingFree(sentence: string, before: string, p: Proof): string | undefined {
  if (!NONE_FREE.test(sentence) || COSTS.test(sentence) || moneyIn(sentence).length || /\?\s*$/.test(sentence) || [sentence, before].some((x) => IF.test(x)) || NOT_NOW.test(sentence) || word('would', 'then', 'will', 'toh', 'तो', 'तर').test(before)) return undefined;
  const free = p.facts.find((f) => f.is === 'free' && !f.of);
  return free && free.amount >= 100 && !p.unknown.some((u) => u.is.includes('free')) && !p.noPay ? `${told(free)}, so never say that nothing is.` : undefined;
}

const AFTER_THAT = word('after (?:all )?(?:of )?(?:that|this|it)', '(?:is|us)ke baad', '(?:इस|उस)के बाद', '(?:त्या|या)नंतर', '(?:त्या|या)च्यानंतर');
const LEAVES_THEN = /^\W*(?:and )?(?:that|this|it|which) (?:still )?(?:leaves|would leave|will leave)(?![\p{L}])/iu;
/** "₹250, ₹150 and ₹100. That leaves ₹3,040 free": what is free now, told as what is free once they have spent some of it. Bills are out of it already. */
function stillThere(sentence: string, before: string, last: Fact[], factsOf: (x: string) => Fact[], p: Proof): string | undefined {
  const x = moneyIn(sentence).at(-1);
  if (!x || !(AFTER_THAT.test(sentence) || LEAVES_THEN.test(sentence))) return undefined;
  const mine = p.facts.filter((f) => isKnown(x, new Set([f.amount])));
  const now = mine.find((f) => ['free', 'bank'].includes(f.is) && !['weekend', 'payday', 'once'].includes(f.of ?? ''));
  if (!now || mine.some((f) => ['free', 'stays'].includes(f.is) && ['weekend', 'payday', 'once'].includes(f.of ?? ''))) return undefined;
  const said = moneyIn(before);
  const spent = said.length ? factsOf(before) : last;
  return (said.length || last.length) && spent.every((f) => f.is === 'suggested' || f.is === 'free') && !DUE.test(before) ? `${rupees(now.amount)} is there before that, and less is after it. Say what a result gives for after it, or leave it out.` : undefined;
}
const DUE = word('bills?', 'due', 'cards?', 'emis?', 'budgets?', 'owed?', 'बिल\\S*', 'कार्ड\\S*', 'बजट', 'बजेट\\S*', 'ईएमआ[ईय]');

/** `before` is the sentence before it, and `last` what the last amount told was. */
export const compared = (sentence: string, before: string, last: Fact[], results: string, factsOf: (x: string) => Fact[], p: Proof): (string | undefined)[] => [wrongDay(bare(sentence), p), wrongWay(bare(sentence), bare(before), p), gone(sentence, last, factsOf, results), pointed(sentence, before, last, p), notThere(bare(sentence), p), wentTo(bare(sentence), p), grown(bare(sentence), last, factsOf, p), chained(bare(sentence), bare(before), last), tooMuch(bare(sentence), p), stillThere(bare(sentence), bare(before), last, factsOf, p), wrongSide(bare(sentence), p), dueBefore(bare(sentence), p), totalAsOne(bare(sentence), p), otherWay(bare(sentence), bare(before)), nothingFree(bare(sentence), bare(before), p), monthEnough(bare(sentence), bare(before), p)];
