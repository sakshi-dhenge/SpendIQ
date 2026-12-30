import { rupees } from '../../core/format.ts';
import { ALL, told, type Fact } from './meaning.ts';
import { saidIn } from './numbers.ts';
import type { Proof } from './proof.ts';
import { bare, claimsIn, monthKey } from './reader.ts';

/** What a sentence says of money in words: a half of it, the day a goal is reached, the day an amount is due, and what a minimum spares. */

const B = String.raw`(?<![\p{L}\p{M}])`;
const E = String.raw`(?![\p{L}\p{M}])`;
const word = (...all: string[]) => new RegExp(`${B}(?:${all.join('|')})${E}`, 'iu');
/** It speaks of what the sentence before it named. */
export const POINTS = /^\W*(?:that|this|it|they|together|yeh?|woh?|यह|ये|वह|हे|ते)(?![\p{L}\p{M}])/iu;

const PARTS: [RegExp, number][] = [
  [/three[- ]quarters?|teen chauthai|तीन (?:चौथाई|चतुर्थांश)|पाऊण/iu, 3 / 4], [/two[- ]thirds?|do tihai|दो तिहाई|दोन तृतीयांश/iu, 2 / 3],
  [/half|aadh[aei]|आध[ाेी]|अर्ध\p{M}*|निम्म\p{M}*/iu, 1 / 2], [/third|tihai|तिहाई|(?:एक )?तृतीयांश/iu, 1 / 3], [/quarter|chauthai|चौथाई|पाव/iu, 1 / 4],
];
const PART = String.raw`three[- ]quarters?|two[- ]thirds?|(?:a |one[- ])?(?:third|quarter)|half|teen chauthai|do tihai|(?:ek )?(?:tihai|chauthai)|aadh[aei]|तीन (?:चौथाई|चतुर्थांश)|दो तिहाई|दोन तृतीयांश|(?:एक )?(?:तिहाई|चौथाई|तृतीयांश)|आध[ाेी]|अर्ध\p{M}*|निम्म\p{M}*`;
const HOW = String.raw`(?:(more than|over|just over|less than|under|just under|at most|no more than|up to|at least|nearly|almost|about|around|roughly|lagbhag|kareeb|करीब|लगभग|जवळपास|सुमारे) )?(?:a |one )?`;
/** "Half of your spending", and never "half as many" or "half of your orders". */
const ENGLISH = new RegExp(`${B}${HOW}(${PART})${E}(?= (?:of (?:it|that|them|what|all|your|the|this|total|everything)|(?:your|the|all|this))${E})([^.;:]{0,60})`, 'iu');
const COUNTED = /^\s*(?:of )?(?:all |your |the |this |these |those |total )*(?:\p{L}+ )?(?:orders?|payments?|days?|meals?|rides?|visits?|times?|people|way)(?![\p{L}\p{M}])/iu;
/** Hindi and Marathi say the comparison after it. Without one, only "a half share" is one. */
const INDIAN = new RegExp(`${B}${HOW}(${PART})(?:हून|पेक्षा)? ?(?:(se zyada|se jyada|se kam|se upar|से ज्यादा|से अधिक|से कम|से ऊपर|हून जास्त|हून अधिक|हून कमी|पेक्षा जास्त|पेक्षा कमी|जास्त|कमी)|hiss[ae]|हिस्स[ाेी]|वाटा|भाग)${E}([^.;:।]{0,60})`, 'iu');
const MORE = /(?<!no )more|over|at least|zyada|jyada|upar|ज्यादा|अधिक|ऊपर|जास्त/iu;
const LESS = /less|under|at most|no more|up to|se kam|कम|कमी/iu;
const NEARLY = /nearly|almost/i;
const named = (text: string, p: Proof) => [...new Set([...p.names].flatMap(([name, of]) => (new RegExp(`${B}${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu').test(text) ? [of] : [])))];
const spentOn = (of: string, p: Proof) => p.facts.find((f) => f.is === 'spent' && f.of === of && (!f.month || f.month === monthKey(p.now)))?.amount;
const add = (all: (number | undefined)[]) => (all.length && all.every((n) => n !== undefined) ? [all.reduce((n: number, x) => n + x!, 0)] : []);

/** A half or a third has to fit the amounts, within a few points. When there is nothing to work it out from, nobody knows it. */
function partly(sentence: string, before: string, results: string, p: Proof): string | undefined {
  const text = bare(sentence);
  const en = ENGLISH.exec(text);
  const found = en && !COUNTED.test(en[3]) ? { how: en[1] ?? '', part: en[2], of: en[3], from: en.index } : undefined;
  const hi = found ? null : INDIAN.exec(text);
  const said = found ?? (hi ? { how: `${hi[1] ?? ''} ${hi[3] ?? ''}`, part: hi[2], of: hi[4], from: hi.index } : undefined);
  if (!said) return undefined;
  const [whole] = saidIn(said.of).filter((x) => x.money);
  // "At most half of the ₹18,398", or of "it", that a result says in so many words.
  const spoken = whole ? [whole] : /^\s*(?:of )?(?:it|that|this|them)(?![\p{L}\p{M}])/iu.test(said.of) ? saidIn(`${bare(before)} ${text.slice(0, said.from)}`).filter((x) => x.money) : [];
  if (spoken.some((x) => new RegExp(`(?:${PART})[^.;:]{0,16}₹?${x.value.toLocaleString('en-IN')}`, 'iu').test(results))) return undefined;
  // The 50/30/20 rule is told in shares of the pay, and nothing of theirs is said with them.
  if (!whole && /half of the pay for what is needed/.test(results) && /\b(?:pay|salary|income|earn\w*)\b|सैलरी|कमाई|पगार/iu.test(said.of)) return undefined;
  if (!whole && /half the price/.test(results) && /^\s*(?:of )?(?:the |its |that )?(?:price|cost)\b|कीमत|दाम|किंमत/iu.test(said.of)) return undefined;
  const share = PARTS.find(([at]) => at.test(said.part))![1];
  const head = `${POINTS.test(text) ? bare(before) : ''} ${text.slice(0, said.from)}`;
  const of = (is: Fact['is'], whose = named(said.of, p)) => p.facts.filter((f) => f.is === is && (whose.length ? whose.includes(f.of ?? '') : true)).map((f) => f.amount);
  const all = p.facts.filter((f) => f.is === 'spent' && f.of === ALL && f.month === monthKey(p.now)).map((f) => f.amount).sort((a, b) => b - a);
  const others = named(said.of, p).map((x) => spentOn(x, p));
  const wholes = whole && whole.at < 12 ? [whole.value] : /goal|target|trip|लक्ष्य|ट्रिप|ध्येय/iu.test(said.of) ? of('target') : /limit|budget|लिमिट|बजट|बजेट/iu.test(said.of) ? of('limit') : /\b(?:pay|salary|income)\b|सैलरी|पगार/iu.test(said.of) ? of('pay') : /\bbank\b|बैंक|बँक/iu.test(said.of) ? of('bank') : others.length ? add(others) : all;
  const amounts = saidIn(head).filter((x) => x.money).map((x) => x.value);
  const parts = [...amounts, ...(amounts.length > 1 ? add(amounts) : []), ...(amounts.length ? [] : [...add(named(head, p).map((x) => spentOn(x, p)))])];
  const fits = (n: number) => (MORE.test(said.how) ? n >= share - 0.02 : LESS.test(said.how) ? n <= share + 0.02 : NEARLY.test(said.how) ? n >= share - 0.1 && n <= share + 0.02 : Math.abs(n - share) <= 0.05);
  // "More than half" is not said of two thirds and more, where a larger word is the right one.
  if (parts.some((n) => wholes.some((w) => n < w && fits(n / w)))) return undefined;
  return parts.length && wholes.length ? `"${said.part}" does not fit the amounts: ${rupees(parts.at(-1)!)} of ${rupees(wholes[0])} is ${Math.round((parts.at(-1)! / wholes[0]) * 100)}%.` : `No result says "${said.part}". Leave that out.`;
}

const NUMBER: Record<string, number> = { one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, ek: 1, do: 2, teen: 3, chaar: 4, char: 4, paanch: 5, एक: 1, दो: 2, दोन: 2, तीन: 3, चार: 4, पांच: 5, पाच: 5 };
const LONG = /(?<![\p{L}\p{M}\d.,])(?:(sadhe|saadhe|साढे|साडे) )?(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|chaa?r|paanch|एक|दो|दोन|तीन|चार|पांच|पाच)( and a half)?[\s-]*(months?|mah?in\p{L}*|महीन\S*|महिन\S*|weeks?|haft\p{L}*|हफ्त\S*|आठवड\S*|days?|din|दिन|दिवस)(?![\p{L}\p{M}])/giu;
const daysOf = (n: number, unit: string) => n * (/^(?:mo|ma|म)/iu.test(unit) ? 30.4 : /^(?:w|haf|हफ|आठ)/iu.test(unit) ? 7 : 1);
const longsIn = (text: string) => [...bare(text).replace(/\u093c/g, '').matchAll(LONG)].map((m) => { const n = (NUMBER[m[2]] ?? Number(m[2])) + (m[1] || m[3] ? 0.5 : 0); return { said: m[0].trim(), days: daysOf(n, m[4]), slack: daysOf(1, m[4]) * 0.35 }; });
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const datesIn = (text: string) => [...text.toLowerCase().matchAll(/\b(\d{1,2})(?:st|nd|rd|th)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/g)].map((m) => ({ said: m[0], key: `${Number(m[1])} ${m[2]}`, day: Number(m[1]), month: MONTHS.indexOf(m[2]) }));
const REACHES = word('reach\\w*', 'gets? (?:you )?(?:there|to)', 'complet\\w+', 'finish\\w*', 'hit', 'pahunch\\w*', 'poor[aeio]', 'pur[ai]', 'पहुंच\\S*', 'पहुँच\\S*', 'पूर[ाेी]', 'पूर्ण', 'पोहोच\\S*');
const COMMON = /^(?:new|the|for|money|savings?|emergency|home|house|phone|car|bike|and)$/i;
/** The same as how far off it is, or how much sooner. What is sooner is no time from today. */
const COMES = word('(?:months?|weeks?|days?) away', '(?:is|are|leaves (?:it|the \\p{L}+)|comes?|arrives?|lands?) (?:\\p{L}+ )*(?:away|in|by|around|closer|nearer)', 'closer', 'nearer');
const SOONER = word('sooner', 'earlier', 'forward', 'ahead', 'closer', 'nearer', 'quicker', 'faster', '(?:jaldi|pehle|pahle) (?:pahunch|poor|pur|ho|mil)\\w*', '(?:जल्दी|पहले) (?:पहुंच|पहुँच|पूर|हो|मिल)\\S*', 'लवकर', '(?:आधी|अगोदर) (?:पोहोच|पूर्ण|हो|मिळ)\\S*');
const GOAL = word('goals?', 'target', 'trip', 'fund', 'ट्रिप\\S*', 'लक्ष्य', 'गोल', 'ध्येय\\S*', 'फंड');
/** "3 to 4 months": the shorter end of it is said too. */
const RANGE = /(?<![\p{L}\p{M}\d.,])(\d+|one|two|three|four|five|six|seven|eight|ek|do|teen|chaa?r|एक|दो|दोन|तीन|चार)\s*(?:to|or|se|ya|se lekar|से|या|ते|किंवा|-|–)\s*(?=(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|do|teen|chaa?r|paanch|दो|दोन|तीन|चार|पांच|पाच)[\s-]*(months?|mah?in\p{L}*|महीन\S*|महिन\S*|weeks?|haft\p{L}*|हफ्त\S*|आठवड\S*))/giu;
const spread = (text: string) => bare(text).replace(/\b(?:a|another|one) (?:full |whole )?(month|week)(?= (?:or \w+ )?(?:closer|sooner|earlier|away|forward|ahead))/giu, '1 $1').replace(RANGE, (all, n: string, unit: string) => `${n} ${unit} ${all}`);
/** A month without its day, "in April 2027". */
const monthsIn = (text: string) => [...bare(text).matchAll(/(?<!\d(?:st|nd|rd|th)? )(?<![\p{L}])(?:in|by|around|roughly|about|to|until|till) (january|february|march|april|may|june|july|august|september|october|november|december)(?: (\d{4}))?(?![\p{L}])/giu)].map((m) => ({ said: `${m[1]}${m[2] ? ` ${m[2]}` : ''}`, month: MONTHS.indexOf(m[1].slice(0, 3)) }));
/** When a goal is reached is worked out by the app, so a time or a day for it has to be there, or be how far off its day is. */
function reaching(sentence: string, before: string, results: string, p: Proof): string | undefined {
  const sooner = SOONER.test(sentence);
  // "Get to Goa" is the Goa trip.
  const places = p.facts.flatMap((f) => (f.is === 'target' ? f.names ?? [] : [])).flatMap((n) => bare(n).split(/\s+/)).filter((w) => w.length > 2 && !COMMON.test(w));
  const about = (x: string) => GOAL.test(x) || places.some((w) => word(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(bare(x))) || named(bare(x), p).some((of) => p.facts.some((f) => f.is === 'target' && f.of === of));
  if (!(REACHES.test(sentence) || COMES.test(sentence) || sooner) || !(about(sentence) || (POINTS.test(sentence) && about(before)))) return undefined;
  const dates = [...datesIn(results), ...(p.days ?? []).map((d) => { const [, m, day] = d.split('-').map(Number); return { said: d, key: `${day} ${MONTHS[m - 1]}`, day, month: m - 1 }; })];
  const far = dates.map((d) => { const on = new Date(p.now.getFullYear(), d.month, d.day); if (+on < +p.now) on.setFullYear(on.getFullYear() + 1); return (+on - +p.now) / 86_400_000; });
  const known = longsIn(results).map((x) => x.days);
  const off = [...longsIn(spread(sentence)).filter((x) => !known.some((n) => Math.abs(n - x.days) < 0.5) && !(!sooner && far.some((n) => Math.abs(n - x.days) <= x.slack + 1))), ...monthsIn(sentence).filter((x) => !dates.some((d) => d.month === x.month)), ...datesIn(sentence).filter((d) => !dates.some((x) => x.key === d.key))];
  return off.length ? `No result says ${off.map((x) => `"${x.said}"`).join(' or ')} for reaching the goal. Say only a time or a day that a result gives, or leave it out.` : undefined;
}

const DUE_ON = /\bdue (?:on|by|in)\b|\bby (?:the )?\d{1,2}(?:st|nd|rd|th)? \p{L}+|\d{1,2} \p{L}+ (?:tak|ko)(?![\p{L}\p{M}])|\d{1,2} [\p{L}\p{M}]+ (?:तक|को|पर्यंत)|\d{1,2} [\p{L}\p{M}]+(?:पर्यंत|ला)(?![\p{L}\p{M}])/iu;
/** All that is owed on a card holds what was bought after the bill, so it isn't what a day asks for. `last` is the amount the sentence before ended with. */
function dueThen(sentence: string, last: Fact[], factsOf: (x: string) => Fact[], p: Proof): string | undefined {
  const bill = p.facts.find((f) => f.is === 'bill' && f.of?.startsWith('cards'));
  // What stays open of the bill after its minimum is part of the bill, and not all of the card.
  const isAll = (f?: Fact) => !!bill && f?.is === 'owed' && f.of !== 'card:rest' && f.amount !== bill.amount;
  const claims = claimsIn(sentence, p.names, p.now);
  const here = claims.some((c) => DUE_ON.test(c.clause) && p.facts.some((f) => f.amount === c.said.value && isAll(f)) && !p.facts.some((f) => f.amount === c.said.value && f.of === 'card:rest'));
  const carried = POINTS.test(sentence) && DUE_ON.test(sentence.split(/[,;]/)[0]) && !claims.some((c) => DUE_ON.test(c.clause)) && last.length > 0 && last.every(isAll);
  const all = here ? factsOf(sentence).find(isAll) : last[0];
  return here || carried ? `${told(bill!)}, and that is what is due then.${all ? ` ${rupees(all.amount)} is all that is owed.` : ''}` : undefined;
}

/** "Paying the minimum, no interest comes", in each language. A whole bill named beside it is what spares the interest. */
const LEAST: [RegExp, RegExp][] = [
  [/\bminimum\b/i, /\b(?:no|avoid(?:s|ing)?|without|stops?|free of|saves? you from)(?: (?:any|the|extra|more|paying))* interest\b|\binterest[- ]free\b(?! (?:days?|din|period|time))|\b(?:won't|will not|don't|do not) (?:be charged|pay)(?: any)? interest\b|\b(?:interest|byaa?j) (?:nahi|nahin|na|se bach)/i],
  [/मिनिमम|न्यूनतम|कम से कम|किमान|कमीत कमी/u, /(?:ब्याज|व्याज)\s?(?:(?:भी |ही )?(?:नहीं|नही|न |नाही|वाच|से बच)|(?:लागत|लागणार|लागू|पडत|पडणार) ?(?:नाही|नये))/u],
  [/కనీస/u, /వడ్డీ (?:పడదు|ఉండదు|లేదు|రాదు|పడకుండా)/u], [/குறைந்தபட்ச/u, /வட்டி (?:இல்லை|இருக்காது|வராது|கிடையாது|இல்லாமல்)/u],
  [/ಕನಿಷ್ಠ/u, /ಬಡ್ಡಿ (?:ಇಲ್ಲ|ಇರುವುದಿಲ್ಲ|ಬೀಳುವುದಿಲ್ಲ|ಬರುವುದಿಲ್ಲ)/u], [/മിനിമം|കുറഞ്ഞ/u, /പലിശ (?:ഇല്ല|ഉണ്ടാകില്ല|വരില്ല)/u],
  [/ন্যূনতম|মিনিমাম/u, /সুদ (?:লাগবে না|লাগে না|নেই|হবে না)/u], [/લઘુત્તમ|ઓછામાં ઓછ|મિનિમમ/u, /વ્યાજ (?:નહીં|નહિ|નથી|લાગતું નથી|લાગશે નહીં)/u],
  [/ਘੱਟੋ|ਮਿਨੀਮਮ/u, /ਵਿਆਜ (?:ਨਹੀਂ|ਨਹੀ)/u], [/ସର୍ବନିମ୍ନ/u, /ସୁଧ (?:ଲାଗିବ ନାହିଁ|ନାହିଁ)/u],
];
const WHOLE_BILL = /\b(?:full|whole|entire|all of)\b|\b(?:poora|pura|poori)\b|पूर[ाेी]|पूर्ण|సంపూర్ణ|పూర్తి|முழு|ಪೂರ್ಣ|മുഴുവൻ|পুরো|সম্পূর্ণ|પૂર[ાોેું]|સંપૂર્ણ|ਪੂਰ[ਾੇੀ]|ସମ୍ପୂର୍ଣ୍ଣ|\b(?:not|never|n't) (?:avoid|stop)/iu;
const spared = (sentence: string) => (LEAST.some(([least, none]) => least.test(sentence) && none.test(sentence)) && !WHOLE_BILL.test(sentence) ? 'Paying only the minimum still costs interest on the rest. Only the whole bill, paid by its day, has none.' : undefined);

/** `before` is the sentence before it, and `last` what the last amount told was. */
const ELSE = /(?:everywhere|everything|anything) else|elsewhere|(?:all )?(?:the )?other (?:places|shops)|baaki (?:sab|jagah\w*)|बाकी (?:सब|सभी|जगह\S*)|इतर (?:ठिकाण\S*|सगळ\S*)/iu;
/** What all the other places took is worked out by the app, so it is that amount or none. */
function elsewhere(sentence: string, results: string): string | undefined {
  const at = ELSE.exec(sentence);
  const said = at && saidIn(sentence).find((x) => x.money && x.at >= at.index + at[0].length && !/[,;]|(?<![\p{L}])(?:and|but)(?![\p{L}])/iu.test(sentence.slice(at.index + at[0].length, x.at)));
  const known = said ? [...results.matchAll(new RegExp(`(?:${ELSE.source}) ₹([\\d,]+)`, 'giu'))].map((m) => Number(m[1].replace(/,/g, ''))) : [];
  return known.length && !known.some((n) => Math.abs(n - said!.value) <= Math.max(5, n * 0.02)) ? `${known.map(rupees).join(' or ')} is what everywhere else took, and not ${rupees(said!.value)}.` : undefined;
}
const COUNT_WORD = 'one|two|three|four|five|six|seven|eight|nine|ten|\\d{1,2}';
const SPAN = new RegExp(`\\b(?:${COUNT_WORD}) (?:to|or|-|–) (?:${COUNT_WORD}) (?:times|orders|payments|rides|meals)\\b`, 'iu');
const ADVICE = /\b(?:limit|try|aim|pick|choose|keep|only|at most|cut|plan|allow|just|down to|instead)\b/i;
/** "About six to eight times a month" is a guess: every count here is known. */
const guessesCount = (sentence: string, results: string): string | undefined => { const x = SPAN.exec(sentence)?.[0]; return x && !ADVICE.test(sentence) && !results.toLowerCase().includes(x.toLowerCase()) ? `"${x}" is a guess. Say the count that a result gives, or leave it out.` : undefined; };
const ONE_LARGEST = /\b(?:biggest|largest|highest|costliest)\b[^₹.;]{0,30}\b(?:expense|payment|purchase|order|buy|transaction)\b[^₹.;]{0,24}$|\bsabse bad\w* (?:kharch\w*|payment)\b[^₹.;]{0,20}$|सबसे बड़?[ाी] (?:खर्च|पेमेंट)[^₹।;]{0,20}$/iu;
/** "Your biggest expense is ₹14,260" names all of the month as one payment. */
function asOnePayment(sentence: string, p: Proof): string | undefined {
  const x = saidIn(sentence).find((m) => m.money);
  if (!x || !ONE_LARGEST.test(bare(sentence.slice(0, x.at)).replace(/₹\s*$/, ''))) return undefined;
  const all = Math.max(...p.facts.filter((f) => f.is === 'spent' && (!f.of || f.of === ALL) && f.month === monthKey(p.now)).map((f) => f.amount));
  const one = Math.max(...p.facts.filter((f) => f.is === 'spent' && !!f.of && f.of !== ALL).map((f) => f.amount));
  return Math.abs(all - x.value) < 1 && one > 0 && one < all ? `${rupees(all)} is everything together, and no single payment.` : undefined;
}
const DEPOSIT = /\b(?:fd|fixed deposits?|deposits?)\b|एफ ?डी/i;
const NO_COST = /\b(?:without (?:a |any )?(?:penalty|charge|cost|fee|loss)|no (?:penalty|charge)|penalty[- ]free)\b|\b(?:bina|koi) penalty\b|बिना (?:किसी )?(?:पेनल्टी|शुल्क)/i;
/** Most fixed deposits cost something when they are broken early. */
const freeToBreak = (sentence: string, before: string) => (DEPOSIT.test(`${before} ${sentence}`) && NO_COST.test(sentence) && !/\b(?:sweep|savings account|loan|card|emi)\b/i.test(sentence) ? 'Breaking a fixed deposit early costs a small penalty at most banks. Say that, or leave the penalty out.' : undefined);
const MONTH_NEEDS = /\b(?:usual|normal|typical|whole) month\b[^.₹]{0,18}\b(?:needs?|takes?|costs?|uses?|requires?)\b[^.₹]{0,14}₹([\d,]+)|\baam mah?in\w* (?:mein|me)\b[^.₹]{0,14}₹([\d,]+)[^.₹]{0,8}\b(?:kharch|lagte|lagta|chahiye)\b/i;
/** "A usual month needs ₹18,398", of what a usual month leaves. */
function monthNeeds(sentence: string, p: Proof): string | undefined {
  const n = Number(MONTH_NEEDS.exec(bare(sentence))?.slice(1).find(Boolean)?.replace(/,/g, ''));
  const as = (is: Fact['is'][]) => p.facts.some((f) => is.includes(f.is) && f.amount === n);
  return n && as(['stays', 'keeps', 'free', 'pay']) && !as(['usual', 'spent', 'limit', 'bill', 'monthly', 'suggested']) ? `${rupees(n)} is what a usual month leaves, and not what it takes.` : undefined;
}
const FUND = /\b(?:sips?|mutual funds?|index funds?)\b|एस ?आई ?पी|म्यूचुअल|म्युच्युअल/i;
const LOCKED = /\block(?:ed|s|[- ]?in)?\b|लॉक/i;
/** Money in an ordinary fund can be taken out on any day. */
const lockedIn = (sentence: string, heard: string) => (FUND.test(sentence) && LOCKED.test(sentence) && !/\b(?:elss|tax|no|not|isn['’]?t|without|nahi|nahin)\b|टैक्स|कर|नहीं|नाही|नसत/i.test(sentence) && !/\belss\b/i.test(heard) ? 'An ordinary SIP has no lock-in. Only a tax-saving ELSS fund has one, of three years. Leave the lock-in out.' : undefined);
const POLICY = /(?:repo rate|deposit facility rate|bank rate|MSF rate)[^.%]{0,12}?(\d+(?:\.\d+)?) ?%/gi;
const IN_A_HUNDRED = String.raw`(?:%|percent|per cent|pratishat|takke|टक्के|टक्का|प्रतिशत|फ़?ीसदी)`;
/** What RBI and the banks pay each other is what no deposit of theirs pays. */
function policyRate(sentence: string, results: string): string | undefined {
  if (!DEPOSIT.test(sentence) || /\brepo\b.{0,30}\d|\brepo rate is\b/i.test(sentence)) return undefined;
  // "6 ते 7 टक्के" is a rate as much as "7%" is.
  const said = [...sentence.matchAll(new RegExp(String.raw`(\d+(?:\.\d+)?)(?: ?(?:-|–|to|se|ते|से) ?(\d+(?:\.\d+)?))? ?${IN_A_HUNDRED}`, 'giu'))].flatMap((m) => [m[1], m[2]]).filter(Boolean).map(Number);
  const known = [...results.matchAll(/(\d+(?:\.\d+)?) ?%/g)].map((m) => Number(m[1]));
  if (/\p{Script=Devanagari}/u.test(sentence) && said.some((n) => !known.includes(n))) return 'No result gives a deposit\'s rate. Say that it differs by bank and by how long, and that the bank\'s own website has today\'s. Give no figure.';
  const policy = [...results.matchAll(POLICY)].map((m) => Number(m[1]));
  const own = [...results.matchAll(/(?:fixed deposit|\bFDs?\b)[^.%\n]{0,60}?(\d+(?:\.\d+)?) ?%/gi)].map((m) => Number(m[1]));
  return said.some((n) => policy.includes(n) && !own.includes(n)) ? 'That is a rate between RBI and the banks, and not what a fixed deposit pays. Say that it differs by bank and by how long, and that the bank\'s own website has today\'s. Give no figure.' : undefined;
}
const GOAL_FIRST = /\bafter\b[^.]{0,40}\bgoals?\b|\bgoals? (?:ke|se) baad\b|\blaksh?ya ke baad\b/i;
/** What a usual month leaves is what it leaves before their goals have had a part. */
function beforeGoals(sentence: string, p: Proof): string | undefined {
  if (!GOAL_FIRST.test(sentence)) return undefined;
  const over = p.facts.find((f) => f.is === 'stays' && f.of === 'usual month')?.amount;
  const said = [...bare(sentence).matchAll(/₹([\d,]+)/g)].map((m) => Number(m[1].replace(/,/g, '')));
  return over && said.includes(over) ? `${rupees(over)} is what a usual month leaves before anything goes to a goal. Say it without "after goals".` : undefined;
}
const INTO = /\b(?:put|move|add|set aside|keep) (?:about |another )?₹([\d,]+)[^.₹]{0,16}\b(?:in|into|to|for|towards)\b([^.₹]{0,60})/i;
/** The money in the wallets of their goals is not there for a budget. */
function intoBudget(sentence: string, p: Proof): string | undefined {
  const [, n, to] = INTO.exec(bare(sentence)) ?? [];
  const amount = n && Number(n.replace(/,/g, ''));
  if (!amount || !/\b(?:budgets?|food|groceries|shopping|travel)\b/i.test(to) || /\b(?:goal|goa|trip|wallet|reserve)\b/i.test(to)) return undefined;
  const about = p.facts.filter((f) => f.amount === amount);
  return about.length && about.every((f) => ['saved', 'to_go', 'bill'].includes(f.is)) && about.some((f) => f.is === 'saved') ? `${rupees(amount)} is already kept for their goals, and goes to no budget. Leave it out.` : undefined;
}
const NO_EMI = /\bno emis? (?:is |are )?(?:due|running|now|left|to pay)\b|\b(?:don['’]?t|do not) (?:have|pay) (?:any |an )emis?\b|\bkoi emi nahi\b/i;
/** "There is no EMI due", to somebody who pays one every month. */
function hasEmi(sentence: string, p: Proof): string | undefined {
  const emi = NO_EMI.test(sentence) ? p.facts.find((f) => f.of === 'loan' && (f.is === 'monthly' || f.is === 'bill')) : undefined;
  return emi && `They pay ${rupees(emi.amount)} a month of EMI.`;
}
const ONCE_IN = /₹([\d,]+) put in only once, now, with the monthly saving as it is: [^.\n]*?reached on (\d{1,2} \p{L}+)/u;
/** The day that goes with a small sum put in once, told of putting in everything. */
function otherDay(sentence: string, before: string, results: string): string | undefined {
  const [, sum, day] = ONCE_IN.exec(results) ?? [];
  return sum && bare(sentence).includes(day.toLowerCase()) && !`${before} ${sentence}`.includes(sum) ? `${day} is the day with ₹${sum} put in once, and with nothing else. Leave that day out.` : undefined;
}
const MORE_THEN = /With ₹([\d,]+) more a month it is reached on (\d{1,2} \p{L}+)/gu;
const WITH_MORE = /\bwith (?:this |that |the |an |about |your )*(?:extra |additional )?₹([\d,]+) (?:more |extra |saved )?(?:a|every|each|per) month/iu;
/** "With ₹645 more a month it is reached on 24 February", which is the day for another sum. */
function otherMore(sentence: string, results: string): string | undefined {
  const [, sum] = WITH_MORE.exec(sentence) ?? [];
  const told = sum ? [...results.matchAll(MORE_THEN)].filter((x) => bare(sentence).includes(x[2].toLowerCase())) : [];
  return told.length && !told.some((x) => x[1] === sum) ? `${told[0][2]} is the day with ₹${told[0][1]} more a month, and not with ₹${sum}.` : undefined;
}
const IS_ABOVE = /\b(?:already|now|still|currently) above (?:zero|0)\b|\bnot (?:overdrawn|below zero|in (?:the )?(?:minus|red|overdraft))\b|\b(?:pehle se|abhi) (?:hi )?zero (?:se|ke) (?:upar|oopar)\b|(?:पहले से|अभी) (?:ही )?(?:ज़ीरो|जीरो|शून्य) (?:से|के) ऊपर/i;
/** "The bank is already above zero", when it is below. */
function isAbove(sentence: string, p: Proof): string | undefined {
  const under = p.facts.find((f) => f.is === 'overdrawn');
  return under && IS_ABOVE.test(sentence) ? `The bank is ${rupees(under.amount)} below zero now. Say so.` : undefined;
}
const OUT_OF_IT = /\bout of (?:that|it|this|which)\b|(?<!\bbecause )\bof (?:that|which)\b|\bfrom (?:that|it|this)\b|\b(?:us|is)(?:me|mein| mein| me)(?: se)?\b|(?:उस|इस)में से|त्यातून|त्यातले|यातून/iu;
const amountsIn = (x: string) => [...bare(x).matchAll(/₹([\d,]+)/g)].map((m) => Number(m[1].replace(/,/g, '')));
/**
 * What is free, and what a usual month leaves, are what stays after the bills. So nothing of those comes off them once more:
 * "₹18,398 is left, and out of it ₹7,998 of bills", or "₹13,731 is free, so without the ₹6,320 bill ₹7,411 is".
 */
function offAgain(sentence: string, before: string, p: Proof): string | undefined {
  const free = p.facts.find((f) => f.is === 'free' && !f.of)?.amount;
  const month = p.facts.find((f) => f.is === 'stays' && f.of === 'usual month')?.amount;
  const goals = new Set(p.facts.flatMap((f) => (f.is === 'target' && f.of ? [f.of] : [])));
  const offOf = (kinds: string[]) => p.facts.filter((f) => kinds.includes(f.is) && !(f.of && goals.has(f.of)) && f.of !== 'coming' && !p.given.has(f.amount)).map((f) => f.amount);
  const off = (from: number) => (from === free ? offOf(['bill', 'owed', 'minimum']) : from === month ? offOf(['bill', 'usual']) : []);
  const why = (from: number, x: number) => `${rupees(from)} is what stays after ${rupees(x)} is paid already, so nothing of it comes off again.`;
  const s = bare(sentence);
  const at = OUT_OF_IT.exec(s);
  if (at) {
    const from = amountsIn(s.slice(0, at.index)).at(-1) ?? amountsIn(before).at(-1);
    const [next] = amountsIn(s.slice(at.index));
    if (from && next && off(from).includes(next)) return why(from, next);
  }
  const known = new Set(p.facts.map((f) => f.amount));
  const near = `${before.split(/(?<=[.!?।])\s+/).slice(-2).join(' ')} ${sentence}`;
  for (const from of [free, month]) {
    if (!from || !amountsIn(near).includes(from)) continue;
    for (const x of amountsIn(s)) { const less = off(from).find((n) => from - n === x && amountsIn(near).includes(n)); if (less && !known.has(x) && !p.given.has(x)) return `${why(from, less)} Leave ${rupees(x)} out.`; }
  }
  return undefined;
}
const OVER_IT = /\b(?:push\w*|tak\w*|go(?:es)?|put\w*|send\w*|be) [^.₹]{0,30}\bover (?:its |the |your )?(?:limit|budget)\b|\b(?:limit|budget) (?:se )?(?:ke )?(?:upar|paar)\b|(?:लिमिट|बजट) (?:से|के) (?:ऊपर|पार)/i;
/** "The pizza would push Food over its limit", when ₹400 of the ₹840 that is left would do. */
function overIt(sentence: string, p: Proof): string | undefined {
  if (!OVER_IT.test(sentence)) return undefined;
  const words = bare(sentence);
  const id = [...p.names].find(([name, of]) => words.includes(name) && p.facts.some((f) => f.is === 'left' && f.of === of))?.[1];
  const left = p.facts.find((f) => f.is === 'left' && f.of === id)?.amount;
  const price = [...p.given].filter((x) => x >= 20);
  return id && left !== undefined && price.length === 1 && price[0] <= left ? `${rupees(price[0])} fits in the ${rupees(left)} that is left there, so it doesn't go over. Give the real reason.` : undefined;
}
const IN_MONTHS = /\bin (?:about )?(\d+) months?\b/g;
const SAYS_MONTHS = /(?<![\d₹,.])(\d{1,2})(?:\s*(?:to|-|–|se)\s*(\d{1,2}))?\s*(?:months?|mahin\w*|paydays?)(?![\p{L}\p{M}])|(?<![\d₹,.])(\d{1,2})(?:\s*(?:से|ते|-)\s*(\d{1,2}))?\s*(?:महीन|महिन)/iu;
const GETS_THERE = /\b(?:reach\w*|there|pace|save up|buy it|get it|afford|works?|ready|possible|time|lagenge|lagega|pahunch\w*|ho jaa?y\w*)\b|लगेंगे|पहुँच|लागतील/i;
/** "In roughly 4 to 5 months", when the sum they were given says 6. */
function otherMonths(sentence: string, results: string): string | undefined {
  const known = new Set([...results.matchAll(IN_MONTHS)].map((x) => Number(x[1])));
  const m = known.size && GETS_THERE.test(sentence) ? SAYS_MONTHS.exec(sentence) : null;
  if (!m) return undefined;
  const from = Number(m[1] ?? m[3]);
  const to = Number(m[2] ?? m[4] ?? from);
  return [...known].some((n) => n >= from && n <= to) || new RegExp(`(?<!\\d)${from} (?:months?|paydays?)`).test(results) ? undefined : `That takes about ${[...known][0]} month${[...known][0] === 1 ? '' : 's'}, and not ${m[0].trim()}. Say it so, or leave it out.`;
}
const MOST = /\b(?:most|the bulk|a majority|the majority|more than half) of (?:your |the |all |this month['’]s )*(?:money|spending|expenses?)\b|\b(?:sabse zyada|zyadatar|zyada) (?:paisa|kharch)\b|(?:सबसे ज़्यादा|सबसे ज्यादा|ज़्यादातर|ज्यादातर) (?:पैसा|खर्च)/i;
const SMALLS = /\b(?:small|tiny|little|chhot[aei]) (?:payments?|things|spends?|amounts?|kharch\w*)\b|\b(?:under|below) ₹|छोट[ेीा] /i;
/** "Most of your money went to small payments", when they took 16% of it. */
function smallIsMost(sentence: string, results: string): string | undefined {
  if (!MOST.test(sentence) || !SMALLS.test(sentence)) return undefined;
  const share = Number(/payments this month were under ₹[^%\n]*? (\d+)% of all spending/.exec(results)?.[1]);
  return share < 50 ? `The small payments took ${share}% of the spending, which is not most of it. Say how many there were and what they took together.` : undefined;
}
export const stated = (sentence: string, before: string, last: Fact[], results: string, factsOf: (x: string) => Fact[], p: Proof): (string | undefined)[] => [isAbove(sentence, p), overIt(sentence, p), offAgain(sentence, before, p), otherDay(sentence, before, results), otherMore(sentence, results), otherMonths(sentence, results), hasEmi(sentence, p), beforeGoals(sentence, p), intoBudget(sentence, p), smallIsMost(sentence, results), freeToBreak(sentence, before), lockedIn(sentence, before), policyRate(sentence, results), monthNeeds(sentence, p), partly(sentence, before, results, p), reaching(sentence, before, results, p), dueThen(sentence, last, factsOf, p), spared(sentence), elsewhere(sentence, results), asOnePayment(sentence, p), guessesCount(sentence, results)];
