import { bookOf } from '../../core/book.ts';
import { longDate, rupees } from '../../core/format.ts';
import { categoryState, dayKey, hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { running } from '../../core/repeats.ts';
import { draw, leading, type Look, type Money, type Screen } from '../../core/screen.ts';
import { asksSplit, groupIn } from '../../core/sum.ts';
import { isThing, matching } from '../../core/things.ts';
import { dayIn, digits, pastIn, spelled, wordsOf } from '../../core/when.ts';
import { setsAside } from '../../services/paid.ts';
import { asksLast, lastOf } from './followUps.ts';
import { ASKS, isLimit, PASSES } from './payments.ts';
import { asksToPayBill } from './plainWords.ts';
import { lastLimit } from './payments.ts';
import { asksDayWhy, asksElse, asksStrict, asksTrouble, asksWhereItGoes, cookText, cutsFor, cutsForText, dayWhyText, elseText, quitsIn, quitsText, skipMattersText, stopsPlans, stopsPlansText, strictText, troubleText, twoWishes, twoWishesText } from './sudden.ts';
import { acts, onlyReads, phoneReads, type Read } from './phone.ts';
import { stopIn } from './tools/stop.ts';
import { workOutTool } from './tools/workOut.ts';
import { agentCopy } from '../../i18n/agent.ts';
import { formCopy } from '../../i18n/forms.ts';
import { categoryWords } from '../../i18n/words.ts';
import { askedCopy } from '../../i18n/asked.ts';
import type { Lang } from '../../core/types.ts';
import { look, type LookArgs } from './tools/look.ts';
import { status, type StatusArgs } from './tools/status.ts';
import { guessCategory, numberWord, saidPrices, tokens } from '../../services/parse.ts';
import { placeSaid } from './which.ts';
import type { World } from './context.ts';
import { brandIn } from '../../core/where.ts';
import { whatIfCopy } from '../../i18n/whatIf.ts';
import { agesIn, PLANS_YEAR, plansYearText, KEEPS_PLAN, keepsPlanText, keepsThatToo, CHALLENGE, challengeText, comesLess, comesOnce, HARDER, LASTS, lastsText, MISSES, missesText, NEW_CARD, newCardText, ON_LOAN, onceForGoal, onceText, owedOf, OTHERS, othersText, PASS, passText, plansWeekend, RENT_HIGH, rentMostText, rentText, RETIRES, retiresText, SAVINGS_RATE, savingsRateText, SCORE, scoreText, SMART_NOW, TEACHES_ME, teachText, spentTooMuch, TAX, taxText, tipsText, todayText, tooMuchText, twoShops, twoShopsText, vehicleIn, vehicleText, weekendPlan, WORTH, worthText } from './extra.ts';
import { asksRaise, HEALTH, healthText, NORMAL, normalText, raiseText, ROAST, roastText, RULE, ruleText, WEEKENDS, weekendText, WORRY } from './insight.ts';
import { asksAsset, asksHabit, asksSafeEmi, asksTillPay, assetText, beginsInvesting, bigThing, breaksHabit, everyMonth, everyMonthText, goneEveryMonth, habitText, investingText, safeEmi, safeEmiText, tillPayPlan } from './advice.ts';
import { ABOVE_ZERO, aboveZeroText, asksPayday, buysWithIt, endsFirstText, endsLoanFirst, getsLess, givesBack, givesBackText, givesHalf, onceForThing, paydayText, laidOffText, saysLaidOff, withoutPayRead, withoutPayText } from './owes.ts';
import { betterText, cantSave, cantSaveText, correctedText, correctsBank, GETS_BETTER, MONTH_GOES, monthGoesText, monthText, MY_MONTH, NAMES_PAY, NICE, niceText, personText, startText, WHERE_START, UNNOTICED, unnoticedText, WHEN_MOST, whenText } from './aware.ts';
import { goesOnAbout, towardsFacts, towardsText } from './coming.ts';
import { nextMonth } from '../../brain/nextMonth.ts';
import { cantCopy } from '../../i18n/cant.ts';
import { asksHowMuchOn, asksTooMuchOn, DEARER, dearerText, howMuchOnText, MEMBERSHIP, membershipText, PUSH, pushText, STRESSED, stressedText, tooMuchOnText, WASTES, wasteText } from './open.ts';
import { againstLastWeek, AM_I_GOOD, asksEasiest, asksPayWent, asksProof, asksRefusal, asksSaved, asksTreat, asksWorth, easiestText, isPriceOk, needsPlan, needsPlanText, payWentText, priceOkText, proofText, reachesThen, refusalText, risesBy, risesText, savedText, treatText, useCardText, usesCard, vehicleWhenText, wantsTips, whenVehicle, worthItText } from './onward.ts';
import { REASON_ONLY, asksFees, asksWhySo, payBillText, asksFromGoal, asksGoalMonth, goalMonthText, asksWait, waitText, asksNoApps, noAppsText, asksMyInterest, asksNextLooks, asksOneRule, asksRunsOut, feesText, fromGoalText, myInterestText, nextLooksText, oneRuleText, runsOutText, asksMeans, asksNextRisk, asksStopInterest, asksTodayRoom, meansText, nextRiskText, stopInterestText, thenChange, todayRoomText, saysPayCame, asksUnseen, asksWeekendRoom, FOR_GOAL, weekendRoomText, asksTerm, asksWhereGoal, termText, whereGoalText, asksCushionTime, asksEarns, asksFixWeekend, asksGoalEach, asksIfFollows, asksWhichBetter, earnsText, fixWeekendText, goalEachText, whichBetterText, againstText, agrees, asksAgainst, asksFdOrSip, asksGrow, asksHealthy, asksOwnFund, asksTopDay, asksTrip, asksUseIt, fdOrSipText, growText, healthyText, NOW_WHAT, ownFundText, spentBill, topDayText, tripText, useItText } from './further.ts';
import { cardRead } from './cardFacts.ts';
import { firstRupees } from './numbers.ts';
import { asksCardsDue, asksItsDay, asksLate, itsCard, itsDayText, lateText, asksFreeMoney, cardsDueText, freeMoneyText, asksBankAgain, asksInsteadOfShares, insteadOfSharesText, unevenPay, unevenText, asksComingBills, asksCovers, coversText, asksIfWaits, asksLargest, asksWhyHigh, comingBillsText, largestText, putsBy, putsByText, waitsText, whyHighText } from './dues.ts';
import { affordsOnEmi, aLotText, andThenText, anotherText, asksAndThen, asksAnother, asksIfALot, asksInstead, asksWhyThese, asksEmiHigh, emiHighText, budgetText, earlyText, emiVerdictText, GOOD_WAY, goodWayText, insteadText, loanOrGoal, loanOrGoalText, paysEarly, spendsMore, spendsMoreText, wantsBudget, WHERE_CUT, whereCutText } from './likely.ts';
import { asksIfReal, asksStricter, asksToBegin, FASTER, fasterText, FIRST_CHANGE, firstChangeText, stricterText, targetNext, whichPlanText } from './next.ts';
import { answersCost, anotherWayText, asksEnough, asksFun, asksItsCost, asksMeal, asksWhatThen, wontCook, asksTrust, asksWhyNot, brokeText, saysBroke, wantsOneStep, whyNotText, costFitsText, endsSip, endsSipText, enoughText, fromWhere, fromWhereText, funText, getsRich, getsRichText, itsCostText, mealText, saysNoToWay, skipsWeek, thenWhen, trustText, weekText, byWhenText, whoTheyPay } from './visit.ts';
import { asksItsInterest, halfOfIt, interestText, OWES, owesText, RESOLVES, resolvesText, smarterText } from './steps.ts';
import type { WhatIfArgs } from './tools/whatIf.ts';
import { AT_HOME_COST, changesOf, giftRange, giftText, orderText, stepFacts, STILL, withoutPay } from './facts.ts';
import { PART_OF_WEEK } from './tools/whatIf.ts';
import { factIn, factRead, reads, skippedAnswer } from './plainFacts.ts';
import type { Talk, ToolCtx } from './context.ts';
import type { Fact } from './meaning.ts';
import { scopeCopy } from '../../i18n/scope.ts';
import { monthlyCopy } from '../../i18n/monthly.ts';
import { halfHis } from './scope.ts';
import { savesOn, whatIfIn } from './whatIf.ts';

/** "Show me the sum", "how can it be that much?" */
const SHOWS_SUM = /\b(?:show|give|tell|walk)\b.{0,20}\b(?:sum|math|maths|calculation|working|breakup|break-?down)\b|\bhow (?:did|do|have) you (?:get|got|work|calculate|arrive|count)\w*|\bhow is (?:that|it|this) (?:made|worked|calculated)\b|\bhow can (?:it|that|this)(?: \w+)? be\b|\bhisaab (?:dikha|bata|samjha)\w*|\bkaise (?:nika\w*|aaya|ho sakta)\b|हिसाब (?:दिखा|बता|समझा)|कैसे (?:निकाल|निकल|आया|हो सकता)|हिशोब (?:दाखव|सांग|समजाव)|कसं (?:काढल|आलं)|कसा काय/i;
/** Rates, prices and offers of today, which nothing on the phone can answer. */
const PUBLIC = /\b(?:interest|fd|rd|repo|loans?|gold|silver|ppf|epf|nps|petrol|diesel|inflation|market)\b.*\b(?:rates?|prices?|returns?)\b|\brates? (?:of|on|for|now|today|right now)\b|\b(?:good|best|current|latest|today'?s) (?:\w+ ){0,2}(?:rates?|prices?|offers?)\b|\boffers? (?:on|for|at|from|now|today)\b|(?:ब्याज|व्याज)\s*दर|(?:सोने|गोल्ड|एफ ?डी)\S* .*(?:दर|भाव|रेट)|\b(?:rate|bhav|offer) (?:kya|kitna|kiti|kay)\b/i;
const OWN = /\b(?:my|mine|mera|meri|mere|majh\w*)\b|मेर[ाेी]|माझ/i;

/**
 * What the answer will probably rest on, looked up before the model is asked, so that most questions need it once. A hint only
 * saves a round: the model may look at anything else, and nothing is drawn because of a hint alone.
 */

const SAVE = /\bsav(?:e|ing|ings)\b|\btips?\b|\badvice\b|\bcut\b|\breduce\b|\bspend less\b|\bwast\w*|\bwrong\b|\bchange\b|\bhabits?\b|\bbacha\w*|\bkam (?:kaise )?(?:kar|ho)|\bvacha?v\w*|बचा|बचत|कम (?:कैसे )?(?:कर|हो)|वाचव|कमी|फ़?िजूल|सल्ला|सलाह|बदल/i;
const FREE = /\bsurplus\b|\bextra\b|\bcarry\b|\bleft ?over\b|\bspare\b|\blying\b|\benough\b|\bafford\b|\bbroke\b|\blast (?:me )?till?\b|\bpay ?day\b|\bsalary\b|\bbalance\b|\bin (?:the|my) bank\b|\bcan i (?:buy|get|spend|take)\b|\bshould i (?:buy|get)\b|\bshort\b|\bworr\w*|\b(?:kharid|khareed|le) (?:sakt[aei]|lu|loon|lun)\b|\bpagar\b|\binvest\w*|\bfd\b|\bsip\b|सैलरी|पगार|तनख्वाह|बैंक|बँक|खरीद|ख़रीद|ले सकत|घेऊ शक|परवड|पुरेल|पुरतील|चलेग|निवेश|गुंतव|एफ ?डी|एसआईपी/i;
const NEXT = /\bplan\b|\bmonth ?end\b|\bend of (?:the |every )?month\b|\bmahin\w* ke (?:aa?khir|end)\b|महीने के (?:आखिर|आख़िर|अंत|अन्त)|महिन्याच्या (?:शेवट|अखेर)|\balways\b|\bbroke\b|\bnext month\b|\bagl[ea] mahin\w*|\bpudh\w* mahin\w*|अगले महीन|पुढ(?:च्या|ील) महिन|प्लान|प्लॅन|नियोजन|\b(?:january|february|march|april|may|june|july|august|september|october|november|december) (?:plan|budget)\b/i;
/** They want the month laid out, and not only something to save on. */
const PLAN = /\bplan\b|\bmonth ?end\b|\bend of (?:the |every )?month\b|\bmahin\w* ke (?:aa?khir|end)\b|महीने के (?:आखिर|आख़िर|अंत|अन्त)|महिन्याच्या (?:शेवट|अखेर)|\balways\b|\bbroke\b|\bbudget\b|प्लान|प्लॅन|नियोजन|पुर[ेत]ल|पुरतील|चलेग/i;
/** A month laid out with its limits, which the app draws. */
/** "How much will I spend next month?" */
const AHEAD = /(?:\bnext month\b|\bagl[ae] mahin\w*|\bpudh\w+ mahin\w*|अगले महीन|पुढ(?:च्या|ील) महिन).*(?:\b(?:will|going to|expect|hoga|honge|hogi|hoil|lagenge|lagtil)\b|होगा|होंगे|होईल|लगेंगे|लागतील)|\b(?:will|going to)\b.*\bnext month\b/i;
/** "My music plan" is a subscription. */
const PAID_PLAN = /\b(?:music|phone|mobile|data|recharge|prepaid|postpaid|family|streaming|internet|wifi|netflix|spotify|hotstar|prime|youtube|subscription) plans?\b/gi;
/** What they owe and how to be rid of it. Taking a new loan is another question. */
const LOANS = /\b(?:loans?|debts?|emis?|karz\w*|karj\w*|udha\w*r)\b|लोन|कर्ज|क़र्ज़|उधार|ईएमआई|ईएमआय|हप्त/i;
const RID = /\b(?:get out|out of|get rid|rid of|clear\w*|pay(?:ing)? (?:off|back|down)|repay\w*|close|finish|free (?:of|from)|debt[- ]?free|plan|which .*first|chuk\w*|utar\w*|khatam|khatm|mukt\w*|fed\w*)\b|चुक|उतार|ख़?त्म|मुक्त|छुटकार|फेड|संपव|प्लान|प्लॅन/i;
const NEW_LOAN = /\b(?:take|taking|get|apply|need|buy|lena|le lu|ghy\w*) (?:an? |another |new |the )?(?:\w+ )?(?:loan|emi)\b|\bon emi\b/i;
export const asksLoans = (heard: string) => LOANS.test(heard) && RID.test(heard) && !NEW_LOAN.test(heard) && !saidPrices(heard).some((n) => n >= 100);
/** One thing with a price, "a trip next month, plan for 4,000", and not the month around it. */
const ONE_THING = /\b(?:trip|holiday|vacation|tour|picnic|wedding|shaadi|shadi|lagna|party|birthday|festival|diwali|function|concert|sahal|ghum\w*|ghoom\w*|fir\w* jaa?\w*)\b|ट्रिप|यात्रा|घूमने|शादी|लग्न|सहल|फिराय|पार्टी|जन्मदिन|वाढदिवस|दिवाळी|दिवाली/i;
const GUESS = /\bguess\b|\broughly\b|\bandaa?z\w*|अंदाज/i;
const PAYS = /\b(?:pay|cover|clear|bhar\w*|chuka\w*|chuk\w*)\b|भर|चुका|फेड/i;
const DUE = /\b(?:cards?|bills?|emis?|dues?)\b|कार्ड|बिल|ईएमआई|ईएमआय|किस्त|हप्त/i;
const HOW = /\bhow (?:do|can|will|should|to)\b|\bkais[ea]\b|\bkas[ae]\b|कैसे|कस[ंेा]/i;
const FIRST = /\bfirst\b|\bpehle\b|\baadhi\b|पहले|आधी/i;
const WAIT = /\bcan(?:['’]?t|not)? wait\b|\bruk (?:sak\w*|jaa?y\w*)\b|\b(?:nahi|nahin) ruk\w*|रुक सक|थांबू शक|थांबेल/i;
/** "How do I pay the card and the EMI?", "which one first?", "what can wait?" */
export const asksOrder = (heard: string) => (PAYS.test(heard) && ((DUE.test(heard) && HOW.test(heard)) || FIRST.test(heard))) || WAIT.test(heard);

/** "There is a wedding in February, it takes 15,000. How do I save for it?" A cost ahead, and not one that was paid. */
const TO_FIND = /\bsav(?:e|ing)\b|\bneed\w*|\btakes?\b|\bcosts?\b|\bset aside\b|\bcollect\b|\barrange\b|\bjod\w*|\bjuta\w*|\bbacha\w*|\blag(?:ega|enge|egi|ne|til|el)\b|\bchahiye\b|\bhave\b|जोड़|जोड|जुटा|बचा|लगेंगे|लगेगा|चाहिए|लागतील|लागेल|वाचव|जमव|साठव/i;
const HOW_TO = /\bhow\b|\bcan i\b|\bpossible\b|\bkais[ea]\b|\bkas[ae]\b|\bho (?:paa?y\w*|sak\w*)\b|कैसे|कस[ंेा]|हो पा|हो सक|जमेल|शक्य/i;
/** Money somebody wants from them. It is no purchase, and no loan of their own. */
const LENDS = /\b(?:should|can|could) i (?:lend|loan)\b|\b(?:friend|cousin|brother|sister|uncle|colleague|relative|neighbour|dost|bhai)\b.*\b(?:borrow|udha+r|lend)\b|(?:दोस्त|भाई|मित्र|भाऊ|रिश्तेदार|नातेवाईक).*(?:उधार|उसन)/i;
const lends = (price: number, { l, now }: ToolCtx) => {
  const free = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free;
  return `Say this first: ${free === undefined ? 'it depends on what is in the bank, which isn\'t known' : free >= price ? 'yes, the bank has it to spare' : free > 0 ? `not all of it, ${rupees(free)} at the most, because that is what is free now` : 'no, because nothing is free now'}.`;
};
/** What comes in next month, asked by somebody whose pay isn't the same every month. */
const WILL_COME = /\b(?:what|how much) (?:will|am) i (?:going to )?(?:earn|get paid|make|bring in)\b|\b(?:kitn[aei]|kya) (?:kama\w*|aa?y?eg[aei])\b|कितन[ाेी] (?:आएग|आयेग|कमाऊ|मिलेग)|किती (?:येईल|येतील|मिळेल|मिळतील|कमावेन)/i;
const SENDS_HOME = /(?=.*(?:\bghar\b|\bhome\b|\bparents?\b|\bfamily\b|\bmummy\b|\bpapa\b|\bmaa\b|घर|माँ|मां|पापा|परिवार|आई-?बाबा|कुटुंब))(?=.*(?:\bbhej\w*|\bsend\w*|भेज|पाठव))(?=.*(?:\bkam\b|\bless\b|\breduce\b|\bstop\b|\bcut\b|\bband\b|कम|कमी|बंद))/i;
/** "I need a laptop for 55,000 by March": a day still to come, and no purchase of today. */
const BY_THEN = /\bnext year\b|\bagle sa+l\b|अगले साल|पुढच्या वर्षी|\b(?:by|before|till|until|in)\b (?:the )?(?:end of |next |this )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|month|year|summer|diwali)\w*|\b(?:in|within) (?:\d+|two|three|four|five|six) months\b|\b(?:january|february|march|april|may|june|july|august|september|october|november|december|diwali|agle mahine) (?:tak|mein|me)\b|(?:जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर|जानेवारी|फेब्रुवारी|एप्रिल|जुलै|ऑगस्ट|सप्टेंबर|ऑक्टोबर|नोव्हेंबर|डिसेंबर)\S* ?(?:तक|में|पर्यंत)/i;
const NEEDS = /\bsave\b|\bneed\w*|\bwant (?:to buy|a|an|the|to get)\b|\bcosts?\b|\bplan\b|\bchahiye\b|\blena (?:hai|he)\b|\bkharid\w*|\bkhareed\w*|चाहिए|लेना है|ख़?रीद|हवा|हवं|घ्यायच/i;
export const pricedThing = (heard: string): number | undefined => { const said = saidPrices(heard).filter((n) => n >= 100); return said.length === 1 && (LENDS.test(heard) || (BY_THEN.test(heard) && NEEDS.test(heard) && !/\bemis?\b|\bloans?\b/i.test(heard)) || (ONE_THING.test(heard) && (NEXT.test(heard) || HELPS.test(heard) || (TO_FIND.test(heard) && HOW_TO.test(heard))))) ? said[0] : undefined; };
/** "Save first or cut first?" asks him to choose. A plan of the month would only add to it. */
const CHOOSES = /(?:\bsav\w*|\bbach\w*|बच|वाचव).*(?:\bor\b|\bya\b|\bki\b|(?<![\p{L}\p{M}])(?:या|की|किंवा)(?![\p{L}\p{M}])).*(?:\bcut|\bspend|\bkharch|खर्च)|(?:\bcut|\bspend|\bkharch|खर्च).*(?:\bor\b|\bya\b|(?<![\p{L}\p{M}])(?:या|की|किंवा)(?![\p{L}\p{M}])).*(?:\bsav|\bbach|बच|वाचव)/iu;
const CHOOSE_NOTE = 'They ask which comes first, so choose one in the first sentence. When something is free now: put that away first, today, because it is already there, then cut the one thing that keeps the most. When a month is short: cut first, because there is nothing to put away. No plan of the month.';
const GIFT = /\bgifts?\b|\bpresents?\b|\bshagun\b|\btohf\w*|\baaher\b|\bbhet\b|गिफ़?्ट|शगुन|तोहफ|आहेर|भेटवस्तू/i;
const HOW_MUCH = /\bhow much\b|\bwhat (?:amount|gift|should)\b|\bkitn\w*|\bkiti\b|\bkya d(?:u|oo|e)\w*|कितन|किती|क्या दे|काय दे/i;
const FEELS = /\b(?:i (?:feel|am feeling)|i['’]?m (?:feeling|so|very|really)) (?:\w+ )?(?:broke|poor|stress\w*|anxious|worried|scared|low|bad|lost|terrible|tense|guilty|ashamed|embarrassed|sorry|sad|upset|awful|angry)\b|\b(?:feel(?:ing)?|felt) (?:\w+ )?(?:guilt\w*|bad|ashamed|terrible|awful)\b|\bregret\w*|\b(?:guilt|pachh?tawa|bura lag)\w*|बुरा लग|पछता|वाईट वाट|पश्चात्ताप|\b(?:tension|stress(?:ed)?) (?:ho|hai|aa)\w*|टेंशन|चिंता|काळजी वाट|घबरा|परेशान/i;
/** Two things asked in one breath, one of them the goal. */
const AND = /\b(?:and|also|aur|ani|plus)\b|(?<![\p{L}\p{M}])(?:और|आणि|व|तथा)(?![\p{L}\p{M}])/iu;
export const asksBoth = (heard: string, l: World) => AND.test(heard) && (aimsAt(heard, heard, l) || (heard.match(/\b(?:how|when|what|which|where|who|kitn\w*|kab|kahan?|kiti|kadhi)\b|कितन|कब|कहा|किती|कधी|कुठ/gi) ?? []).length > 1);
/** The phone's own look at something, with a line for him that no card says. `own` leaves only the note, without the card, and may bring the phone's own words. */
const noted = (read: Read, note: (ctx: ToolCtx) => string, own?: true | ((ctx: ToolCtx) => string), means?: (ctx: ToolCtx) => Fact[]): Read => ({ ...read, run: async (ctx) => {
  const made = await read.run(ctx);
  if (made.failed) return made;
  if (own) { const text = note(ctx); return { text, say: own === true ? made.say : own(ctx), facts: [...(means?.(ctx) ?? []), ...stepFacts(ctx, text)] }; }
  return { ...made, text: `${made.text.split('\n').filter((x) => !x.startsWith('From now on, ')).join('\n')}\n${note(ctx)}`, ...(means && { facts: [...(made.facts ?? []), ...means(ctx)] }) };
} });
const WEEKDAYS = /\bweek ?days?\b|\bhaft\w* ke din\b|\bsomvaar se\b|वीकडे|हफ़?्ते के दिन|सोमवार से|कामाच्या दिवशी|सोमवार ते/i;

export const asksPlan = (whole: string, heard = whole.replace(PAID_PLAN, ' ')) => !asksLoans(whole) && !pricedThing(whole) && !CHOOSES.test(whole) && (AHEAD.test(heard) || (NEXT.test(heard) && /\bplan\b|\bbudgets?\b|प्लान|प्लॅन|नियोजन|बजट|बजेट/i.test(heard)));
const REPEATS = /\bsubscri\w*|\bcancel\b|\bauto ?pay\b|\bmandates?\b|\bevery month\b|सब्सक्रि|सबस्क्रि|\bband kar|बंद कर/i;
const BILLS = /\bbills?\b|\bdue\b|\bemis?\b|\bloans?\b|\bkist\b|ईएमआई|ईएमआय|किस्त|हप्त|लोन|कर्ज|बिल/i;
const CARD = /\bcard\b|\bminimum\b|\bcredit\b|कार्ड/i;
const WHICH = /\bwhich\b|\bkaun ?s[aei]\b|\bkons[aei]\b|\bkont[aei]\w*|\bbest\b|कौन ?स|कोणत/i;
const PUT = /\binvest\w*|\bfd\b|\bsip\b|\blying\b|निवेश|गुंतव|एफ ?डी|एसआईपी/i;
const GOAL = /\bgoals?\b|\btarget\b|लक्ष्य|ध्येय|(?<![\p{L}\p{M}])गोल(?![\p{L}\p{M}])/iu;
const BUDGET = /\bbudgets?\b|\bover ?spen\w*|\blimits?\b|\bon track\b|\bmonth\b.*\b(?:okay|ok|fine|going)\b|\bhow am i\b|बजट|बजेट|(?:महीना|महिना|खर्च).*(?:ठीक|कैस|कस)/i;
const WHY = /\bwhy\b|\bcostlier\b|\bmore than (?:last|usual|before)\b|\btoo much\b|\bcompar\w*|\bincreas\w*|\bvs\b|\bkyu+n?\b|\bky[ou]n\b|क्यों|तुलना|(?<!सब)से ज़?्यादा|(?<!सब)से ज्यादा|पेक्षा जास्त/i;
const SPENT = /\bspen[dt]\w*|\bkharch\w*|\bgay[aei]\b|खर्च|गय[ाे]|गेल[ेा]/i;
const DELIVERY = /\bdeliver\w*|\bfood (?:orders?|apps?)\b|\bordering\b|डिली?व्?ह?री|डिलिव्हरी|ऑर्डर/i;
const TIME = /\btime of (?:the )?day\b|\bwhat time\b|\bwhich hour\b|\bkis (?:samay|time|waqt)\b|किस (?:समय|वक़?्त)|कोणत्या वेळ/i;
/** "How much can I save": what is there already is part of it. */
const CAN_SAVE = /\bhow much (?:can|could) (?:i|we) save\b|\bkitn[aei] (?:\w+ ){0,2}bach|कितन.*बच|\bkiti\b.*\bvach|किती.*वाचव/i;
/** Looking for something to buy. The shops or a page answer it, and what is in the bank doesn't. */
const BUY = /\bcheap(?:est|er)\b|\bbest price\b|\blowest price\b|\bwhere (?:can|do|should|to) (?:i |we )?(?:get|buy|find)\b|\bsabse sast\w*|सबसे सस्त|सर्वात स्वस्त|कहाँ (?:से )?(?:मिल|ख़?रीद)|कुठे (?:मिळ|स्वस्त)/i;
/** "How could I spend less on this?": the phone has an answer of its own when nobody else can give one. */
export const spendsLess = (heard: string) => /\bspend less\b|\bsave more\b|\bkharch\w* .*\bkam\b|खर्च .*कम/i.test(heard);
const LOAN = /\bemis?\b|\bloans?\b|\binstal?lments?\b|ईएमआई|ईएमआय|लोन|कर्ज|किस्त|हप्त/i;
const CHANGES = ['log', 'move', 'quiet', 'shop', 'price', 'did'];
const LONGEST_PLAN = 16;
const SMALL = /\b(?:tiny|small|little|chh?ot[aeiy]\w*)\b.*\b(?:payments?|upi|spends?|kharch\w*|amounts?|things|purchases)\b|छोटे.*(?:पेमेंट|खर्च)|(?:छोट|लहान|किरकोळ).*(?:पेमेंट|खर्च)/i;
const ODD = /\bdouble\b|\btwice\b|\bduplicate\b|\bodd\b|\bstrange\b|\bunusual\b|\bsuspicious\b|\bdo baar\b|\bdon ?da\b|दो बार|डबल|दोनदा|गड़बड़|विचित्र|अजीब/i;
/** Money to keep for bad days is counted in months of their own spending. */
const CUSHION = /\bemergency\b|\brainy day\b|\bcushion\b|आपातकाल|आपत्काल|इमरजेंसी|इमर्जन्सी|मुश्किल वक़?्त/i;
/** Eating at home against ordering. */
const COOKS = /\bcook\w*|\b(?:make|eat) (?:at home|for dinner|for lunch)\b|\bdinner\b.*\bcheap\w*|\bghar (?:ka|pe|par) (?:khan\w*|ban\w*)|घर (?:का|पर|पे) (?:खान|बन)|घरच\S* (?:जेव|खा)|स्वयंपाक/i;
/** "Why does it never last?" asks where it goes. */
const RUNS_OUT = /\b(?:never|doesn['’]?t|does not|not) (?:\w+ )?lasts?\b|\bruns? out\b|\bnothing (?:is |ever )?(?:left|stays|remains)\b|\b(?:kuch|paisa|paise) (?:\w+ )?nahi\w* (?:bach|tik)\w*|(?:नहीं|नही) (?:बच|टिक)त|(?:उरत|टिकत|शिल्लक राहत) नाही/i;
const MOST = 4;

const matches = (name: string, brand: string) => name.toLowerCase().includes(brand.toLowerCase());
/** An amount to put by is no purchase. */
const KEEPS = /\bsav(?:e|ing)\b|\bbacha\w*|\bvacha?v\w*|बचा|बचत|वाचव/i;
/** "Help me plan a trip for 4,000" is a plan to make, and nothing they are about to buy. */
const HELPS = /\bhelp\b|\b(?:trip|holiday|vacation|wedding|shaadi)\b.*\bplan\b|\bmadad\b|मदद|मदत/i;
const planIn = ({ looks }: Screen, heard: string) => (!HELPS.test(heard) && looks.length === 1 && looks[0].as === 'route' && looks[0].route.kind === 'plan' && !LOAN.test(heard) && !KEEPS.test(heard) && !isLimit(heard) && !(CARD.test(heard) && WHICH.test(heard)) ? looks[0] : undefined);
/** "I want to spend 3000 on a concert on the 31st" asks for nothing but the plan, and the phone has all of it. */
/** "Can I get a new phone for 20,000?" is the same, asked. */
const MAY_GET = /^\s*(?:(?:so|ok(?:ay)?|and|then|hey)[\s,]+)*(?:can|could|may) (?:i|we) (?:please |just |also |really )?(?:buy|get|book|take)\b|\b(?:kharid|khareed|le) ?(?:lu|loon|lun|sakt[aei] (?:hu|hoon|hun|hain|hai))\b|(?:खरीद|ख़रीद|ले) ?(?:लूँ|लूं|सकत[ाेी])|(?:घेऊ|विकत घेऊ)(?: का| शकत[ोे])/iu;
export const plansOne = (screen: Screen, heard: string, now: Date): boolean =>
  !!planIn(screen, heard) && (!ASKS.test(heard) || (MAY_GET.test(heard) && !/\b(?:emi|loan|if|agar)\b|ईएमआ|लोन|कर्ज|अगर|जर /i.test(heard))) && heard.trim().split(/\s+/).length <= LONGEST_PLAN && saidPrices(dayIn(digits(heard), now).rest).length === 1;

export const readStatus = (of: StatusArgs['of'], place?: string): Read => { const args = { of, ...(place && { place }) }; return { name: 'status', args, run: (ctx) => status.run(args as never, ctx) }; };
/** Every budget, with the one that has the most left as the answer. */
export const mostLeft = (): Read => { const read = readStatus('left'); return { ...read, run: async (ctx) => {
  const made = await read.run(ctx);
  const [top] = ctx.l.categories.filter((c) => c.limit > 0).map((c) => ({ c, left: categoryState(c, ctx.l.spends, ctx.now).left })).sort((a, b) => b.left - a.left);
  return top && top.left > 0 ? { ...made, say: formCopy[ctx.lang].mostLeftSay(categoryWords(ctx.lang, top.c).name, rupees(top.left)) } : made;
} }; };
const readBudget = (budget: string): Read => { const args = { of: 'budget' as const, budget }; return { name: 'status', args, run: (ctx) => status.run(args as never, ctx) }; };
const seen = (args: LookArgs): Read => ({ name: 'look', args, run: (ctx) => look.run(args as never, ctx) });

/** Looks that name only what they have really paid or budgeted. "Over" is not a shop. */
export function trusted({ looks }: Screen, l: World): boolean {
  const known = (of?: Money) => [...(of?.names ?? []), ...(of?.without ?? [])].every((n) => !('near' in placeSaid(n, l)));
  return looks.every((x) => (x.as === 'route' ? !('names' in x.route && x.route.names) || known({ period: 'this_month', names: x.route.names }) : known('of' in x ? x.of : undefined) && (x.as !== 'versus' || x.than === 'last_month' || known(x.than))));
}
/** "Rapid" is Rapido to everybody, on the picture too. */
export function named({ looks }: Screen, l: World): Screen {
  const right = <T extends Money>(of: T): T => (of.names ? { ...of, names: of.names.map((n) => { const f = placeSaid(n, l); return 'name' in f ? f.name : n; }) } : of);
  return { looks: looks.map((x) => (x.as === 'versus' ? { ...x, of: right(x.of), ...(x.than !== 'last_month' && { than: right(x.than) }) } : 'of' in x && x.of ? { ...x, of: right(x.of) } : x) as Look) };
}
const BOTH = /\bboth\b|\ball together\b|\btogether\b|\bcombined\b|\bdono\b|\bdonhi\b|\bmila ?kar\b|दोनों|मिलाकर|दोन्ही|मिळून/i;
const WHICH_MORE = /\b(?:which|who|more|zyada|jyada|jast)\b|ज़?्यादा|ज्यादा|जास्त/i;
const APART = /\bdiffer\w*|\bf[ae]r[ak]k?\b|\bantar\b|अंतर|फ़?र्क|फरक/i;
const sameAbout = (a: Money, b: Money) => JSON.stringify({ ...a, period: 0, span: 0 }) === JSON.stringify({ ...b, period: 0, span: 0 });
/** "How much is that together?" is about the last two they asked for, and says neither. */
export function together(heard: string, before: Look[]): Read | undefined {
  if (!(BOTH.test(heard) || (APART.test(heard) && heard.trim().split(/\s+/).length <= 6)) || saidPrices(heard).length) return;
  // "Dono mein zyada kisko diya?" after the two were on one picture.
  const pair = before.flatMap((x) => (x.as === 'split' && x.by === 'place' && x.of.names?.length === 2 ? [x.of] : [])).at(-1);
  if (pair && WHICH_MORE.test(heard)) return seen({ as: 'versus', period: pair.period, names: [pair.names![0]], than_names: [pair.names![1]] } as LookArgs);
  const two = before.flatMap((x) => (x.as === 'total' ? [x.of] : [])).slice(-2);
  // "What's the difference?" after this week and the week before it.
  if (APART.test(heard) && two.length === 2 && sameAbout(two[0], two[1]) && JSON.stringify(two[0]) !== JSON.stringify(two[1])) return phoneReads({ looks: [{ as: 'versus', of: two[0], than: two[1] }] }, heard)[0];
  const asked = before.flatMap((x) => (x.as === 'total' && x.of.names?.length === 1 ? [x.of] : [])).slice(-2);
  const [a, b] = asked;
  return b && a.names![0] !== b.names![0] && a.period === b.period && !a.span && !b.span ? seen({ as: 'total', period: b.period, names: [a.names![0], b.names![0]] }) : undefined;
}
const spending = (x: Look) => x.as === 'total' || x.as === 'split' || x.as === 'versus' || x.as === 'list' || x.as === 'months';

/** "15% of 14,260", "12000 / 3": the phone can add up by itself. */
function calcIn(heard: string, lang: Lang): Read[] | undefined {
  const t = digits(heard).replace(/(\d),(?=\d)/g, '$1').replace(/^\s*(?:what(?:['’]?s| is)|how much is|calculate|kitna hai|kitna hota hai)\s+/i, '').replace(/\s*(?:=|\?|kitna\b.*|कितना.*|किती.*)\s*$/i, '').replace(/₹|\brs\.?\s?/gi, '').trim();
  const part = /^(\d+(?:\.\d+)?) ?(?:%|percent|per cent|टक्के|प्रतिशत) (?:of|ka|का|च[ेा]) (\d+(?:\.\d+)?)$/i.exec(t) ?? undefined;
  const sum = part ? `${part[2]}*${part[1]}/100` : /^\d+(?:\.\d+)?(?:\s*(?:[-+*/x×÷]|plus|minus|times|divided by|into)\s*\d+(?:\.\d+)?){1,5}$/i.test(t) ? t.replace(/plus/gi, '+').replace(/minus/gi, '-').replace(/times|into|[x×]/gi, '*').replace(/divided by|÷/gi, '/').replace(/\s+/g, '') : undefined;
  if (!sum || /^\d{1,2}[-/]\d{1,2}([-/]\d{2,4})?$/.test(t)) return undefined;
  const args = { what: 'sum' as const, sum, title: askedCopy[lang].sum, unit: 'rupees' as const };
  return [{ name: 'work_out', args, run: (ctx) => workOutTool.run(args as never, { ...ctx, known: new Set([...ctx.known, ...(sum.match(/\d+(?:\.\d+)?/g) ?? []).map(Number)]) }) }];
}
/** Which month cost the most, and how the months compare. */
const MONTHS = /\b(?:(?:most|least) (?:expensive|costly)|highest|lowest|cheapest|costliest|worst|best) (?:spending )?month\b|\bsabse \S+ mahina\b|\bmonth (?:by|on|after) month\b|\bmonth[- ]?wise\b|\b(?:last|past|previous) (?:few|\d|three|six|two) months\b(?=.*\b(?:compare|trend|spend\w*|chart)\b)|\b(?:which|kaun ?s[ae]|kis|kont\w*) (?:months?|mahin\w*)\b|\b(?:har|dar) mahin\w* ka kharch\w*|\btrends?\b|(?:कौन ?से|किस|कोणत्या) मह[ीि]न/i;

const COMPANY = /\bwith\b|\bfriends?\b|\bothers?\b|\b(?:room|flat|team|class)mates?\b|\bcolleagues?\b|\bcousins?\b|\bdosto?\w*|\bmitr\w*|\bsaa?th\b|\bsobat\b|दोस्त|मित्र|मैत्रिण|साथ|सोबत|बरोबर/i;
/** Three friends and me are four, and "between four" is four. */
function peopleIn(heard: string): number | undefined {
  const all = groupIn(heard);
  if (all) return all;
  const t = tokens(spelled(heard));
  const n = t.map((w) => (/^\d{1,2}$/.test(w) ? Number(w) : numberWord(w))).find((x) => x !== undefined && x > 1 && x <= 12);
  // "Split 6" is six in all. Only company makes it one more: "with 3 friends".
  return n && (!COMPANY.test(heard) || /\b(?:between|among|ways)\b|\bof us\b|\blogo?n\b|लोग|जण|हम |आम्ही |(?:दोस्तों|मित्रों) (?:में|के बीच)|मित्रांम|मैत्रिणींम|\bdosto?n? (?:me|mein)\b/i.test(heard) ? n : n + 1);
}
const MANY = /\b(?:all|total|every|rides|orders|trips|month|week|spends?|spending|payments|saar[aei]|mahin\w*)\b|सार[ाेी]|सभी|सगळ|सर्व|महीन|महिन|हफ़?्त|आठवड/i;
/** What is on the screen now, so all of it. */
const THAT = /\b(?:that|this|it|these|those|them|ise|isko|use|usko)\b|इसे|इसको|उसे|उसको|यह|(?:^|\s)(?:हे|ते|याचे|त्याचे)(?=\s|$)/i;
/** "My last cab ride" is a ride with whichever cab came last. */
function lastPlace(heard: string, l: World): string | undefined {
  const { rows } = bookOf(l.spends);
  const thing = wordsOf(heard).find((w) => isThing(w));
  const of = thing ? new Set(matching(thing, l.spends)) : undefined;
  const mine = rows.filter((e) => e.paid && (of ? of.has(e.s) : ORDERED.test(heard) && e.kind === 'food_app'));
  return mine.sort((a, b) => b.ts - a.ts)[0]?.name;
}
const ORDERED = /\border\b|ऑर्डर/i;
/** "Split Rapido with 3 friends" is about the last ride, because that is the one they shared. All of them go only by a word that says so. */
function splitIn(heard: string, { looks }: Screen, l: World, lang: Lang, now: Date): Read[] | undefined {
  const people = asksSplit(heard) ? peopleIn(heard) : undefined;
  if (!people) return undefined;
  const args = { what: 'sum' as const, sum: '', title: agentCopy[lang].each, unit: 'rupees' as const };
  // "1,260 plus 90 delivery, between three of us" has all it needs.
  // "From the 19th" is the day of the bill, and not its price.
  const { span, rest } = pastIn(heard, now);
  const said = saidPrices(span ? rest : heard).filter((n) => n > 12);
  if (said.length) {
    args.sum = said.length > 1 ? `(${said.join('+')})/${people}` : `${said[0]}/${people}`;
    return /\bminus\b|\bless\b|\boff\b|\bdiscount\b|कम|छूट|वजा/i.test(heard) ? undefined : [{ name: 'work_out', args, run: (ctx) => workOutTool.run(args as never, ctx) }];
  }
  const of = looks.flatMap((x) => (spending(x) && 'of' in x && x.of.names?.length ? [x.of] : []))[0];
  const brand = brandIn(heard) ?? lastPlace(heard, l) ?? of?.names?.[0];
  const place = brand && placeSaid(brand, l);
  if (!place || !('name' in place)) return undefined;
  const names = [place.name];
  return [
    MANY.test(heard) || (!brandIn(heard) && THAT.test(heard)) ? phoneReads({ looks: [{ as: 'total', of: { ...(of ?? { period: 'this_month' }), names } }] }, heard)[0] : seen({ as: 'list', ...(span ? { period: 'custom' as const, from: span.from, to: span.to } : { period: 'this_month' as const }), names, order: 'latest', top: 1 }),
    { name: 'work_out', args, run: (ctx) => { args.sum = `{${[...ctx.talk.values.keys()].at(-1)}}/${people}`; return workOutTool.run(args as never, ctx); } },
  ];
}
const monthsIn = (heard: string): number | undefined => { const m = spelled(heard).match(/(\d+)\s*(?:(years?|yrs?|saal|sal|varsh\w*|साल|वर्ष\S*)|(?:months?|mahin\w*|महीन\S*|महिन\S*))/i); return m ? Number(m[1]) * (m[2] ? 12 : 1) : undefined; };
const rateIn = (heard: string): number | undefined => Number(spelled(heard).match(/(\d+(?:\.\d+)?)\s*(?:%|percent|per ?cent|टक्के|प्रतिशत|फीसदी)/i)?.[1]) || undefined;
/** "₹2,000 every month for 3 years": what goes in, and what it could become only at a rate they said. */
function monthlyIn(heard: string, lang: Lang): Read[] | undefined {
  const t = spelled(heard);
  const months = monthsIn(t);
  if (!months || !/\bsip\b|\bsav\w*|\binvest\w*|\bput\b|\bbacha\w*|एसआईपी|एसआयपी|बचा|जमा|निवेश|गुंतव|वाचव/i.test(t) || !/\bevery month\b|\b(?:a|per|each) month\b|\bmonthly\b|\bhar mah\w*|\bdar mah\w*|हर मह|दर मह|महिन्याला|महीने के|\bsip\b/i.test(t)) return undefined;
  const said = saidPrices(heard).filter((n) => n >= 100);
  const rate = rateIn(t);
  if (said.length !== 1 || months > 600) return undefined;
  const args = { what: rate ? 'sip' as const : 'monthly_saving' as const, amount: said[0], months, ...(rate && { rate }), title: rate ? agentCopy[lang].grows : agentCopy[lang].puts, unit: 'rupees' as const };
  return [{ name: 'work_out', args, run: (ctx) => workOutTool.run(args as never, ctx) }];
}
const EMI = /\bemis?\b|ईएमआई|ईएमआय/i;
/** "EMI on ₹40,000?" has no rate and no term, so he asks for them. The next thing they say brings the amount along. */
export function emiIn(heard: string, previous: string, lang: Lang): Read[] | 'ask' | undefined {
  const all = EMI.test(heard) ? heard : EMI.test(previous) && rateIn(heard) ? `${previous} ${heard}` : '';
  if (!all) return undefined;
  const [rate, months] = [rateIn(all), monthsIn(all)];
  const said = [heard, ...(all === heard ? [] : [previous])].flatMap(saidPrices).filter((n) => n >= 1000);
  if (said.length !== 1) return undefined;
  if (!rate && !months) return /\bemis? (?:on|for)\b|\bkitn\w*|\bwhat\b|कितन|किती/i.test(all) ? 'ask' : undefined;
  if (!rate || !months || months > 600) return undefined;
  const args = { what: 'emi' as const, amount: said[0], rate, months, title: agentCopy[lang].emi.title, unit: 'rupees' as const };
  return [{ name: 'work_out', args, run: (ctx) => workOutTool.run(args as never, { ...ctx, known: new Set([...ctx.known, said[0], months]), given: new Set([...ctx.given, rate]) }) }];
}
/** Where this month will end, and not a plan for it. */
const LANDS = /\b(?:land|end up|forecast|predict\w*|on pace)\b|\bby (?:the )?(?:month ?end|end of (?:the |this )?month)\b|(?:महीने|महिन्या\S*) \S*(?:आखिर|अंत|शेवट|अखेर)\S* (?:तक|पर्यंत)/i;
/** "Teach me how tax saving works, old regime vs new": nothing they paid is an answer to it, whatever "saving" and "vs" could be read as. */
export const TEACHES = /\bteach me\b|\bexplain how\b|\bhow (?:does|do) (?!i\b|we\b|you\b|my\b)(?:\w+ ){1,4}works?\b|\b(?:old|new|tax) regimes?\b|सिखा(?:इए|ओ|एँ)|शिकव/i;
/** What a word or its meaning is, or which kind of investment is better: nothing of theirs answers it. */
export const MEANING = /\b(?:what (?:is|are|does)|explain|meaning|matlab|kya (?:hai|hota|hoti))\b.*\b(?:sip|fd|rd|ppf|epf|nps|emi|etf|gst|mutual funds?|index funds?|inflation|credit score|cibil|compound\w*|interest|insurance|repo)\b|\b(?:sip|fd|rd|ppf|nps|emi|cibil|mutual funds?)\b.*\b(?:matlab|kya (?:hai|hota|hoti)|mhanje|better|or|vs)\b|(?:मतलब|म्हणजे|क्या (?:है|होता|होती))/i;
/** "What if I order half as much?" is a sum of the phone's, whatever else the words could be read as. */
function whatIfRead(heard: string, l: World, lang: Lang, last = ''): Read[] | undefined {
  const change = whatIfIn(heard, l) ?? savesOn(heard, last, l);
  // Half of every order is no answer to "only on weekends".
  if (!change || (change.amount === undefined && PART_OF_WEEK.test(heard))) return undefined;
  // There is nothing to leave out of what was never paid, and saying so is the answer.
  if (change.names?.length && !change.names.some((n) => n === 'cabs' || matching(n, l.spends).length)) return phoneReads({ looks: [{ as: 'total', of: { period: 'this_month', names: change.names } }] }, heard);
  return [changeRead(change, lang)];
}
function changeRead(change: WhatIfArgs, lang: Lang): Read {
  const args = { what: 'what_if' as const, ...change, title: whatIfCopy[lang].title, unit: 'rupees' as const };
  return { name: 'work_out', args, run: (ctx) => workOutTool.run(args as never, ctx) };
}
/** "Did I pay the electricity bill?" is answered by the payment itself, or by there being none. */
const PAID_IT = /\b(?:did|have) (?:i|we) (?:already )?(?:pay|paid|cleared?)\b|\b(?:bhar[aei]|bhar (?:di|diy[ae]|chuk\w*)|de (?:di|diy[ae])|bharl[aei]|bharla)\b.*\b(?:kya|ka)\s*[?？]?\s*$|(?:भर[ाीे]?|दे|भरल[ंाी]?)(?: (?:दिय|दी|चुक)\S*)? ?(?:है |हैं |आहे )?(?:क्या|का)\s*[?？]?\s*$|\bkya\b.*\b(?:bhar|de) (?:di|diy[ae]|chuk\w*)\b/i;
const COUNTS = /\b(?:how|when|what|which|where|who|kitn\w*|kab|kiti|kadhi)\b|कितन|कब|किती|कधी/i;
const RENT = /^(?:rent|kiraya|bhad[ae]|किराय.*|किराए|भाड.*)$/i;
const RAISED = /\b(?:raise|hik(?:e|ed)|increment|appraisal|promot\w+)\b|(?:सैलरी|पगार)\S* .*(?:बढ़|बढ|वाढ)|\b(?:salary|pagaa?r) .*\b(?:badh|vadh|up|increas)\w*/i;
const BETTER_MONTH = /\b(?:which|what) month\b.*\b(?:better|best|good|cheaper|cheapest)\b|\bbest month\b|\bkaun ?s[ae] mahin\w* .*\b(?:accha|achha|behtar|better|best)\b|कौन सा महीना .*(?:अच्छा|बेहतर)|कोणता महिना .*(?:चांगला|बरा)/i;
const FIRST_OUT = /^\s*(?:(?:so|and|ok|then|to|toh)[\s,]+)*(?:what|which(?: one)?|kya|sabse pehle kya|pehle kya)\b.{0,16}\b(?:first|pehle|jaye\w*)\b[^a-z]*$|(?:सबसे )?पहले क्या|आधी काय/i;
const EVERY_WEEK = /\b(?:every|each|per|har) (?:week|haf?t\w*)\b|\balways\b|\bfrom now on\b|\bhamesha\b|हर (?:हफ़?्त|सप्ताह)|हमेशा|दर आठवड|नेहमी/i;
const TOO_MUCH = /\btoo much\b|\boverspen\w*|\b(?:bahut|zyada) (?:zyada )?kharch\b|बहुत (?:ज़्यादा |ज्यादा )?खर्च|ज़्यादा खर्च (?:कर|हो)|जास्त खर्च (?:कर|हो)/i;
const ASKED_OVER = /^\s*(?:is|are|has|have|did|kya)\b|\bkya\s*\??\s*$|क्या|का\s*[?？]?\s*$/i;
const IF_BOUGHT = /\b(?:what if|if) i\b.*\b(?:spen[dt]|buy|bought|order(?:ed)?|g[eo]t)\b|\bagar\b.*\b(?:kharch|kharid|khareed|lu|loon|le liya)\b|अगर.*(?:खर्च|खरीद|लूँ|लूं|ले लि)|जर.*(?:खर्च|घेत|विकत)/i;
const IN_BANK = /\b(?:bank|account|khat[ae])\b|बैंक|बँक|खात[ाेय]/i;
const MAY_SPEND = /\b(?:can|could|may) (?:i|we) (?:still )?(?:actually )?spend\b|\bkharch\w* kar sak\w*|खर्च कर सक|खर्च करू शक/i;
const ASKS_BUDGET = /\b(?:how much|what(?:['’]?s| is| was)?|show(?: me)?|kitn[aei]|kiti|batao|dikhao)\b.*\b(?:budget|limit)\b|\b(?:budget|limit)\b.*\b(?:kitn[aei]|kiti|kya)\b|(?:बजट|बजेट).*(?:कितन|किती|क्या|काय)|(?:कितन|किती).*(?:बजट|बजेट)/i;
const BY_ITSELF = /\bapne ?aap\b.*\bkat\w*|अपने[- ]?आप.*कट|आपोआप.*(?:कट|जात|काप)|\bauto ?-?(?:debit|pay)\w*|\bautomatic\w*/i;
const SKIPPING = /\b(?:sav\w*|kept|bach\w*)\b.*\bskip\w*|\bskip\w*.*\b(?:sav\w*|kept|bach\w*)\b|(?:छोड़|छोड़|न ख़?रीद).*बच|(?:सोडून|न घेऊन|न घेता).*वाच/i;
const WENT_ON = /\b(?:spen[dt]|went|gone|used|kharch\w*)\b|खर्च/i;
/** What a question plainly wants, whoever answers it. */
export function plainly(heard: string, screen: Screen, l: World, lang: Lang, now: Date, before = '', previous = ''): Read[] | undefined {
  const t = `${heard} ${spelled(heard)}`;
  const change = whatIfRead(heard, l, lang, previous);
  if (change) return change;
  const bill = PAID_IT.test(heard) && !COUNTS.test(heard) && !saidPrices(heard).length ? wordsOf(heard).find((w) => w.length > 2 && (isThing(w) || RENT.test(w)) && !/^(?:bills?|बिल.*)$/.test(w)) : undefined;
  if (bill) return phoneReads({ looks: [{ as: 'total', of: { period: pastIn(heard, now).period ?? 'this_month', names: [bill] } }] }, heard);
  const stop = stopIn(heard, l, now);
  if (stop) return [stop];
  if (MONTHS.test(heard) && !saidPrices(heard).length && !guessCategory(heard, l.categories) && !brandIn(heard)) return [seen({ as: 'months', period: 'this_month' })];
  const sums = calcIn(heard, lang) ?? splitIn(heard, screen, l, lang, now) ?? monthlyIn(heard, lang);
  if (sums) return sums;
  // "What if I spent 800 on shoes?" asks what it would leave, and the plan says so without changing anything.
  const [price, more] = saidPrices(heard);
  const budget = guessCategory(heard, l.categories);
  if (price && !more && budget && IF_BOUGHT.test(t) && !KEEPS.test(t)) return [acts({ what: 'plan', amount: price, budget })];
  if (LANDS.test(t) && !/\bplan\b|\blast\b|\bsave\b/i.test(t) && (!BUDGET.test(t) || /\bover\b|\bcross\b|\bexceed\b/i.test(t)) && !saidPrices(heard).length) return [seen({ as: 'forecast', period: 'this_month' })];
  // "How much is in the bank, and how much can I still spend?"
  if (IN_BANK.test(t) && MAY_SPEND.test(t) && !price && !budget) return [readStatus('bank'), readStatus('left')];
  // A budget asked about by that word is the budget, and not what went on it.
  if (budget && !price && ASKS_BUDGET.test(t) && !WENT_ON.test(t) && !brandIn(heard)) return [readBudget(budget)];
  // "How much did I save by skipping shopping?" is about those skips, and not all of them.
  if (budget && !price && SKIPPING.test(t)) return [reads('saved', (x) => skippedAnswer(budget, l, now, x), lang)];
  const fact = factRead(heard, l, now, lang);
  if (fact) return [fact];
  if (FASTER.test(t) && aimsAt(t, heard, l) && !price) return [readStatus('ways'), readStatus('goal')];
  if (TOO_MUCH.test(t) && budget && !brandIn(heard)) return [readBudget(budget), seen({ as: 'total', period: 'this_month', budget })];
  // "Is food over 9,000?" is about the budget, and the amount in it is nothing to buy.
  if (price && budget && ASKED_OVER.test(t) && PASSES.test(t)) return [readBudget(budget)];
  const card = (x: string) => CARD.test(x) && WHICH.test(x);
  if (card(t) || card(before)) return [readStatus('which_card', brandIn(heard))];
  // "Where did most of it go, and how much is left to spend?" is two questions.
  const went = /\bwhere\b|\bkaha\w*|कहाँ|कहां|कुठे/i.test(t) ? phoneReads({ looks: screen.looks.filter((x) => x.as === 'split').slice(0, 1) }, heard) : [];
  if (STILL.test(t) && (went.length || !NEXT.test(t)) && !brandIn(heard) && !price) return [...went, budget ? readBudget(budget) : readStatus('left')];
  const last = asksLast(heard) ? lastOf(heard, l) : undefined;
  if (last) {
    const [row] = phoneReads({ looks: [{ as: 'picked', title: last.name, ids: [last.s.id] }] }, heard);
    return [{ ...row, run: async (ctx) => ({ ...(await row.run(ctx)), say: agentCopy[lang].lastOne(last.name, last.s.amount, longDate(new Date(last.ts), lang)) }) }];
  }
  if (BY_ITSELF.test(t) && !brandIn(heard) && !price && !/\bcancel\b|\bstop\b|बंद/i.test(t)) return phoneReads({ looks: [{ as: 'repeats' }] }, heard);
  if (/\bsubscri\w*|सब्सक्रि|सबस्क्रि/i.test(t) && !brandIn(heard) && !SAVE.test(t)) return phoneReads({ looks: [{ as: 'repeats', only: 'plans' }] }, heard);
  return undefined;
}
/** With nobody to ask, what a word of the question points to is better than nothing, unless it asks what something means or has an amount of its own to work with. */
export const nearest = (heard: string, screen: Screen, l: World, now: Date, lang: Lang): Read[] =>
  (MEANING.test(heard) || TEACHES.test(heard) || saidPrices(heard).length ? [] : hintsFor(heard, screen, false, l, now, lang).filter(onlyReads).slice(0, 1).map(({ guess: _, ...x }) => x));

/** They speak of the goal, by the word or by its own name. */
export const aimsAt = (t: string, heard: string, l: World) => hasGoal(l.goal) && (GOAL.test(t) || l.goal.name.toLowerCase().split(/\s+/).some((w) => w.length > 2 && !/^(?:trip|the|for|new)$/.test(w) && heard.toLowerCase().includes(w)));

/**
 * Questions with an answer of their own, read before anything else can take them for the goal, a purchase or a plan of the month:
 * loans, a feeling, a present, a trip with a price, "save or cut first?" and cooking. With nobody to ask, the phone says its part.
 */
/** A read whose text for the model is worked out by `make`, with what each amount in it is. */
const worked = (read: Read, make: (ctx: ToolCtx) => { text: string; facts: Fact[]; /** The phone's own words for it, when the read's are of something wider. */ say?: string } | undefined): Read => ({ ...read, run: async (ctx) => {
  const made = await read.run(ctx);
  const own = made.failed ? undefined : make(ctx);
  // {c1} is the first amount of what he reads, so it changes with the words.
  return own ? { ...made, text: own.text, ...(own.say && { say: own.say }), value: firstRupees(own.text), facts: [...(made.facts ?? []), ...own.facts, ...stepFacts(ctx, own.text)] } : made;
} });
/** The same without a picture, for what is only said: a poem, a promise, a meal. */
const spoken = (read: Read, make: (ctx: ToolCtx) => { text: string; facts: Fact[]; say?: string } | undefined): Read => { const one = worked(read, make); return { ...one, run: async (ctx) => { const { card: _, ...made } = await one.run(ctx); return made; } }; };
/** "3 ways to spend less" wants the changes, and no picture of where it went. */
const TIPS = /\b(?:ways?|tips?|ideas?|tricks?|steps?|tari?k\w*|tareek\w*|upay|suggestions?)\b|तरीक|उपाय|टिप्स|मार्ग/i;
const PERSONALITY = /\b(?:spending|money|financial) (?:personality|style|type|character)\b|\bwhat (?:kind|type|sort) of (?:a )?(?:spender|person|shopper)\b|\bdescribe me\b/i;
const NOT_BUY = /\bwhat (?:should|can) i (?:not|avoid|skip)\b|\bwhat (?:not to|to avoid|shouldn['’]?t i) (?:buy|spend)\w*/i;
/** With nobody to ask, what January leaves is no answer to a question about tax or other people. */
const unsure = (ctx: ToolCtx) => monthlyCopy[ctx.lang].unsure;
const FITS = /\bfits?\b|\bbudget\b|\bafford\b|\benough\b|\bho jayega\b|बजट|बजेट/i;
const RESERVE = /\bemergency\b|\breserve\b|\brainy day\b|इमरजेंसी|इमर्जन्सी/i;
const KEEPS_THERE = /\bkeep\b|\bthere\b|\bput\b|\bhave\b|\bneed\b|\brakh\w*|\bin it\b|रख|ठेव/i;
const IF_ME = /\bif you (?:were|was) (?:me|in my (?:place|shoes|position))\b|\bin my (?:place|shoes)\b|\b(?:meri|mere) jagah\b|मेरी जगह|माझ्या जागी/i;
const SMARTER = /\bspend (?:\w+ )?(?:smarter|wiser|better|wisely|smartly)\b|\b(?:smarter|better|wiser) (?:way|with)\b.*\bspend\w*|\bsamajhdari se kharch\w*|समझदारी से खर्च/i;
/** "What did I skip?" is about what they left out, and "should I skip it?" isn't. */
const SKIPPED = /\bwhat (?:did|have) i (?:skip|avoid|resist)\w*|\bhow much (?:did|have) i (?:skip|avoid)\w*|\b(?:my|the) skip(?:s|ped)\b/i;
const WHICH_PLAN = /\bwhat (?:can|should|could) i (?:\w+ (?:or|and) )?(?:cancel|unsubscribe)\b|(?=.*(?:\bwhich\b|\bwhat\b|\bkaun ?s[ai]\w*|\bkons[aei]\b|कौन|कोणत))(?=.*(?:\bcancel\w*|\bstop\b|\bcut\b|\bband\b|\bdrop\b|बंद|रद्द))(?=.*(?:\bsubscri\w*|\bplans?\b|\bmemberships?\b|सब्सक्रि|सबस्क्रि|मेंबरशिप))/i;
/** What follows on an answer, or is asked in a few words of its own. */
function furtherIn(heard: string, l: World, now: Date, lang: Lang, last?: { heard: string; say: string }, talk?: Talk): Read[] | undefined {
  const term = talk ? asksTerm(heard, talk.turns) : undefined;
  if (term) return [spoken(readStatus('free'), (ctx) => termText(term, ctx))];
  const take = asksFromGoal(heard, last, l);
  if (take) return [spoken(readStatus('goal'), (ctx) => fromGoalText(take, ctx))];
  if (asksMyInterest(heard)) return [worked(readStatus('card'), myInterestText)];
  if (asksTodayRoom(heard)) return [worked(phoneReads({ looks: [{ as: 'route', route: { kind: 'today' } }] }, heard)[0], todayRoomText)];
  if (asksMeans(heard, last)) return [spoken(readStatus('left'), meansText)];
  if (thenChange(heard, last)) return [spoken(readStatus('ways'), firstChangeText)];
  if (asksNextRisk(heard, last, now)) return [spoken(readStatus('next_month'), nextRiskText)];
  if (asksStopInterest(heard, last)) return [spoken(readStatus('card'), stopInterestText)];
  if (asksUnseen(heard)) return [worked(seen({ as: 'split', period: 'this_month', by: 'weekday' }), unnoticedText)];
  if (asksWeekendRoom(heard)) return [spoken(readStatus('left'), weekendRoomText)];
  if (saysPayCame(heard, last)) return [worked(readStatus('free'), paydayText)];
  if (asksRunsOut(heard)) return [spoken(readStatus('next_month'), runsOutText)];
  if (asksOneRule(heard)) return [spoken(readStatus('free'), oneRuleText)];
  if (asksFees(heard)) return [spoken(readStatus('left'), feesText)];
  if (asksNextLooks(heard, now)) return [worked(readStatus('next_month'), nextLooksText)];
  // "And sooner, how?", right after the goal.
  if (last && FASTER.test(heard) && !saidPrices(heard).length && !brandIn(heard) && heard.trim().split(/\s+/).length <= 6 && hasGoal(l.goal) && (FOR_GOAL.test(last.heard) || aimsAt(`${last.heard} ${spelled(last.heard)}`, last.heard, l))) return [worked(readStatus('goal'), fasterText)];
  if (asksWhereGoal(heard, l)) return [spoken(readStatus('goal'), whereGoalText)];
  if (asksOwnFund(heard, last)) return [spoken(readStatus('next_month'), ownFundText)];
  if (asksGrow(heard, last)) return [spoken(readStatus('next_month'), growText)];
  const use = asksUseIt(heard, last);
  if (use) return [spoken(readStatus('free'), (ctx) => useItText(ctx, use))];
  if (last && FEELS.test(last.heard) && NOW_WHAT.test(heard)) return [spoken(readStatus('free'), todayText)];
  const against = asksAgainst(heard, last);
  if (against) return [spoken(readStatus('goal'), (ctx) => againstText(against.price, ctx))];
  const top = asksTopDay(heard, last);
  if (top) return [spoken(seen({ as: 'split', period: 'this_month', by: 'weekday' }), (ctx) => topDayText(ctx, top))];
  const healthy = asksHealthy(heard, last, l);
  if (healthy) return [worked(readBudget(healthy), (ctx) => healthyText(healthy, ctx))];
  const place = asksFdOrSip(heard, last);
  if (place) return [spoken(readStatus('free'), (ctx) => fdOrSipText(place, ctx))];
  const moved = asksGoalMonth(heard, last, l, now);
  if (moved !== undefined) return [spoken(readStatus('goal'), (ctx) => goalMonthText(moved, ctx))];
  if (asksNoApps(heard)) return [spoken(readStatus('ways'), noAppsText)];
  const trip = asksTrip(heard, last);
  if (trip) return [spoken(readStatus('next_month'), (ctx) => tripText(trip, ctx))];
  const billed = spentBill(heard, l);
  if (billed) return phoneReads({ looks: [{ as: 'total', of: { period: pastIn(heard, now).period ?? 'this_month', names: [billed] } }] }, heard);
  const each = asksGoalEach(heard, last, now);
  // Once it is one of their goals, its own plan is the answer.
  if (each && l.goal.name === each.item) return [noted(readStatus('goal'), () => `They ask what ${each.item} needs each month. Say that amount first, by when, and whether it fits what a usual month leaves.`)];
  if (each) return [spoken(readStatus('next_month'), (ctx) => goalEachText(each, ctx))];
  if (asksIfFollows(heard, last)) return [spoken(readStatus('next_month'), ruleText)];
  if (asksWhichBetter(heard, last, now)) return [worked(seen({ as: 'versus', period: 'this_month', than_period: 'last_month' }), whichBetterText)];
  const earns = asksEarns(heard, last);
  if (earns) return [spoken(readStatus('left'), (ctx) => earnsText(ctx, earns))];
  if (asksFixWeekend(heard, last)) return [spoken(readStatus('left'), fixWeekendText)];
  const cushion = last && asksCushionTime(heard, last) ? factRead(last.heard, l, now, lang) : undefined;
  if (cushion) return [{ ...cushion, run: async (ctx: ToolCtx) => {
    const made = await cushion.run(ctx);
    const first = Number(/The first ₹([\d,]+) is there/.exec(made.text)?.[1].replace(/,/g, ''));
    const each = Number(/so ₹([\d,]+) is left for this/.exec(made.text)?.[1].replace(/,/g, ''));
    return { ...made, text: `${made.text}\nThey ask only how long it takes, so say the months first, and then what goes in each month. Two sentences.`, facts: [...(made.facts ?? []), ...(first ? (['suggested', 'target', 'to_go', 'need', 'saved'] as const).map((is): Fact => ({ amount: first, is, of: 'fund', names: ['reserve', 'emergency fund'] })) : []), ...(each ? [{ amount: each, is: 'stays', of: 'every month' } as Fact, { amount: each, is: 'monthly' } as Fact, { amount: each, is: 'suggested' } as Fact] : [])] };
  } }];
  const agreed = last && agrees(heard) ? whatIfRead(last.heard, l, lang) : undefined;
  if (agreed) return agreed.map((x) => ({ ...x, run: async (ctx: ToolCtx) => {
    const made = await x.run(ctx);
    const [, name, next] = /a button that sets (.+?) to ₹[\d,]+ for (\p{L}+)/u.exec(made.text) ?? [];
    return { ...made, text: `${made.text}\nThey agree to do it. Say this first: good step. ${name ? `One tap on the button below sets the ${name} budget for it in ${next}. The button has the amount, so don't name it.` : 'It is theirs to do, and they can ask any time how it goes.'} Nothing is done yet, so don't say that it is, and ask nothing back. One or two sentences.` };
  } }));
  return undefined;
}
const KEPT_IN = /\b(?:sav\w*|keep\w*|bach\w*|kept)\b|बच|वाच/i;
const MATTERS = /\b(?:does|do|did|will) (?:it|that|this|they|any of (?:it|that))\b.{0,16}\b(?:matter|help|count|make (?:a|any) difference)\b|\bis (?:it|that) worth it\b|\b(?:isse|us ?se|is ?se) (?:kuch |koi )?(?:fa?rk|fayda)\w*\b|(?:इससे|उससे) .*(?:फ़र्क|फर्क|फ़ायदा|फायदा)|(?:याने|त्याने) .*फरक/i;
const SKIPPED_ANY = /\bskip\w*|\bdid(?:n['’]?t| not) (?:order|buy)\b|\bnot (?:ordering|buying)\b|छोड़|टाळ/i;
const TILL_THEN = /\b(?:till|until|by|before) then\b|\bwhat (?:should|do|can) i do\b|\b(?:tab tak|toh? kya kar\w*|kya kar\w*)\b|तब तक|क्या कर|तोपर्यंत|काय कर/i;
function onwardIn(heard: string, l: World, now: Date, lang: Lang, last?: { heard: string; say: string }, talk?: Talk): Read[] | undefined {
  if (asksProof(heard, last)) return [spoken(readStatus('left'), proofText)];
  const before = last ? saidPrices(last.heard).filter((n) => n >= 100) : [];
  // "Can I retire at 45?" has an age in it, and no price.
  if (RETIRES.test(heard)) return [noted(readStatus('next_month'), (ctx) => retiresText(ctx)?.text ?? 'No whole month is known yet, so say what it depends on and nothing more.', unsure, (ctx) => retiresText(ctx)?.facts ?? [])];
  // "What should I cut first?" after a job that may go is about what leaves by itself, and not about a habit.
  const goes = talk?.noPay && !saidPrices(heard).length ? withoutPayRead(heard) : undefined;
  if (goes) return [worked(readStatus('bills'), (ctx) => withoutPayText(ctx, goes))];
  // "My salary is 40,000, how much should I save?" The amount is their pay, and no price.
  if (SAVINGS_RATE.test(heard) && saidPrices(heard).length === 1 && NAMES_PAY.test(heard)) return [noted(readStatus('next_month'), (ctx) => savingsRateText(ctx)?.text ?? 'What comes in isn\'t known, so say the common aim of 20% of it.', unsure, (ctx) => savingsRateText(ctx)?.facts ?? [])];
  if (stopsPlans(heard)) return [worked(phoneReads({ looks: [{ as: 'repeats', only: 'plans' }] }, heard)[0], stopsPlansText)];
  if (asksTrouble(heard)) return [worked(readStatus('free'), troubleText)];
  const quits = quitsIn(heard);
  if (quits) return [spoken(readStatus('next_month'), (ctx) => quitsText(ctx, quits.months))];
  const leaves = last && !saidPrices(heard).length && TILL_THEN.test(heard) ? quitsIn(last.heard) : undefined;
  if (leaves) return [spoken(readStatus('next_month'), (ctx) => quitsText(ctx, leaves.months, true))];
  if (last && MATTERS.test(heard) && SKIPPED_ANY.test(last.heard)) return [spoken(readStatus('goal'), skipMattersText)];
  if (asksWhereItGoes(heard, last)) return [spoken(readStatus('free'), todayText)];
  const other = asksElse(heard, last);
  if (other) return [spoken(readStatus('goal'), (ctx) => elseText(ctx, other))];
  if (asksLate(heard)) return [worked(readStatus('bills'), lateText)];
  if (asksItsDay(heard, last)) return [itsCard(heard, last) ? worked(cardRead(heard, last ?? { heard: '', say: '' }, l, now, lang) ?? readStatus('card'), (ctx) => itsDayText(ctx, heard, last)) : spoken(readStatus('bills'), (ctx) => itsDayText(ctx, heard, last))];
  if (asksCardsDue(heard)) return [worked(readStatus('card'), cardsDueText)];
  if (asksFreeMoney(heard)) return [worked(readStatus('free'), freeMoneyText)];
  const wishes = twoWishes(heard, (x) => aimsAt(`${x} ${spelled(x)}`, x, l), last);
  if (wishes) return [spoken(readStatus('goal'), (ctx) => twoWishesText(ctx, wishes))];
  const cuts = cutsFor(heard, talk, l, now);
  if (cuts) return [spoken(readStatus('ways'), (ctx) => cutsForText(ctx, cuts))];
  if (last && COOKS.test(last.heard) && KEPT_IN.test(heard) && !saidPrices(heard).length) return [spoken(readStatus('ways'), (ctx) => cookText(ctx, true))];
  const strict = talk && asksStrict(heard) ? lastLimit(talk.turns.map((x) => x.heard), l.categories) : undefined;
  if (strict) return [spoken(readBudget(strict.budget), (ctx) => strictText(ctx, strict.budget, strict.amount))];
  const then = last && asksDayWhy(heard) && !before.length ? pastIn(last.heard, now) : undefined;
  const that = then?.span ? (then.span.from === then.span.to ? then.span.from : undefined) : then?.period === 'yesterday' ? dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)) : then?.period === 'today' ? dayKey(now) : undefined;
  if (that && SPENT.test(last!.heard)) return [spoken(seen({ as: 'list', period: 'custom', from: that, to: that }), (ctx) => dayWhyText(ctx, that))];
  if (asksToPayBill(heard)) return [spoken(readStatus('card'), payBillText)];
  const back = givesBack(heard, saidPrices(heard).filter((n) => n >= 100));
  if (back) return [spoken(readStatus('free'), (ctx) => givesBackText(back, ctx))];
  const half = last && !saidPrices(heard).length && givesHalf(heard) ? givesBack(last.heard, before) : undefined;
  if (half) return [spoken(readStatus('free'), (ctx) => givesBackText(half, ctx, true))];
  const further = furtherIn(heard, l, now, lang, last, talk);
  if (further) return further;
  if (asksComingBills(heard)) return [worked(readStatus('bills'), comingBillsText)];
  if (asksBankAgain(heard, last)) return [readStatus('bank')];
  if (talk && asksInsteadOfShares(heard, talk.turns)) return [spoken(readStatus('free'), insteadOfSharesText)];
  const uneven = unevenPay(heard);
  if (uneven) return [worked(readStatus('next_month'), (ctx) => unevenText(ctx, uneven))];
  if (asksCovers(heard, last)) return [worked(readStatus('free'), coversText)];
  const by = putsBy(heard);
  if (by) return [worked(readStatus('next_month'), (ctx) => putsByText(by, ctx))];
  if (asksLargest(heard)) return [worked(seen({ as: 'list', period: 'this_month' }), largestText)];
  const high = asksWhyHigh(heard, last, l);
  if (high) return [worked(seen({ as: 'versus', period: 'this_month', budget: high }), (ctx) => whyHighText(high, ctx))];
  const waits = asksIfWaits(heard, last);
  if (waits) return [spoken(readStatus('left'), (ctx) => waitsText(waits, last, ctx))];
  if (asksTreat(heard)) return [spoken(readStatus('left'), (ctx) => treatText(ctx, last && before.length === 1 ? comesOnce(last.heard, before) : undefined))];
  const rise = risesBy(heard);
  const risen = !rise && last && !saidPrices(heard).length && aimsAt(`${heard} ${spelled(heard)}`, heard, l) ? risesBy(last.heard) : undefined;
  if (rise) return [spoken(readStatus('next_month'), (ctx) => risesText(rise, ctx, aimsAt(`${heard} ${spelled(heard)}`, heard, l)))];
  if (risen) return [worked(readStatus('goal'), (ctx) => risesText(risen, ctx, true))];
  const saved = asksSaved(heard, last);
  if (saved) return [worked(readStatus('saved'), (ctx) => savedText(ctx, saved))];
  if (usesCard(heard, last)) return [worked(readStatus('card'), useCardText)];
  if (asksRefusal(heard, last)) return [spoken(readStatus('left'), refusalText)];
  const vehicle = last && before.length === 1 && whenVehicle(heard) ? vehicleIn(last.heard) : undefined;
  if (vehicle) return [spoken(readStatus('free'), (ctx) => { const emi = vehicleText(before[0], vehicle, ctx)?.facts.find((f) => f.of === 'loan:new' || f.is === 'monthly')?.amount; return emi ? vehicleWhenText(before[0], emi, ctx) : undefined; })];
  if (asksWorth(heard, last)) return [spoken(readStatus('left'), () => worthItText(last))];
  if (asksEasiest(heard, last)) return [spoken(readStatus('ways'), (ctx) => easiestText(ctx, last))];
  if (AM_I_GOOD.test(heard)) return [worked(readStatus('free'), (ctx) => healthText(ctx))];
  if (asksPayWent(heard)) return [worked(seen({ as: 'split', period: 'this_month', by: 'budget' }), payWentText)];
  if (wantsTips(heard)) return [worked(readStatus('ways'), tipsText)];
  const plan = needsPlan(heard);
  if (plan) return [worked(phoneReads({ looks: [{ as: 'repeats', only: 'plans' }] }, heard)[0], (ctx) => needsPlanText(plan, ctx))];
  if (againstLastWeek(heard)) return [noted(seen({ as: 'versus', period: 'this_week', than_period: 'last_week' }), () => 'Say first whether it is more or less, and by how much. This week isn\'t over yet, so say "so far".')];
  const change = last && reachesThen(heard) && aimsAt(`${heard} ${spelled(heard)}`, heard, l) ? whatIfRead(last.heard, l, lang) : undefined;
  if (change) return change.map((x) => noted(x, () => 'They ask only for the day now, with that change. Say that day first, and how many days sooner it is.'));
  const price = isPriceOk(heard);
  if (price) return [spoken(readStatus('left'), (ctx) => priceOkText(price, ctx))];
  // The other ways to ask when are answered above.
  const waited = talk ? asksWait(heard, talk.turns) : undefined;
  if (waited) return [spoken(readStatus('free'), (ctx) => waitText(waited, ctx))];
  return undefined;
}
/** After "how much did I spend?" it asks what made the month so, which is another look. */
export const tellsSpending = (heard: string) => SPENT.test(heard) && !/\b(?:should|can|could) i\b|\bsak\w*\b|सक|शक/i.test(heard);
/** What the answer before stood on, read again so that the reason has its figures. */
function whySo(before: string, reads: Read[] | undefined): Read[] | undefined {
  const stood = reads?.filter((x) => !x.guess);
  if (!stood?.length) return undefined;
  return stood.map((read, i) => ({ ...read, run: async (ctx) => {
    const { card: _, ...made } = await read.run({ ...ctx, heard: before });
    return made.failed || i ? made : { ...made, text: made.text.startsWith(REASON_ONLY) ? made.text : `${REASON_ONLY}\n${made.text.replace(/Say (?:this )?first:/, 'It was:')}` };
  } }));
}
export function needsIn(heard: string, l: World, now: Date, lang: Lang, talk?: Talk): Read[] | undefined {
  const t = `${heard} ${spelled(heard)}`;
  // "How do I stop ordering?" wants to know how, and not what it would keep.
  // A "why?" on the way is no other subject: "should I buy it?", "why?", "what can I do instead?"
  const at = talk?.turns.findLastIndex((x) => !asksWhySo(x.heard)) ?? -1;
  const last = talk?.turns.at(at);
  if (asksFun(heard, last)) return [spoken(readStatus('left'), funText)];
  if (MEMBERSHIP.test(heard) && /\bworth\b|\bshould i\b|\bget\b|\bbuy\b|\blu\b|\blena\b|लूँ|लेना|घ्याव/i.test(heard)) return [spoken(readStatus('ways'), membershipText)];
  const named = saidPrices(heard).length || brandIn(heard) ? undefined : guessCategory(heard, l.categories);
  if (named && asksTooMuchOn(heard) && !breaksHabit(heard)) return [worked(readBudget(named), (ctx) => tooMuchOnText(ctx, named))];
  if (named && asksHowMuchOn(heard)) return [worked(readBudget(named), (ctx) => howMuchOnText(ctx, named))];
  if (WASTES.test(heard) && !named && !brandIn(heard) && !saidPrices(heard).length) return [worked(readStatus('ways'), wasteText)];
  const onward = onwardIn(heard, l, now, lang, last, talk);
  if (onward) return onward;
  if (DEARER.test(heard)) return [spoken(readStatus('next_month'), dearerText)];
  if (STRESSED.test(heard) && !FEELS.test(heard) && !saidPrices(heard).length) return [worked(seen({ as: 'split', period: 'this_month', by: 'weekday' }), (ctx) => stressedText(whenText(ctx)))];
  if (PUSH.test(heard)) return [spoken(readStatus('goal'), (ctx) => pushText(niceText(ctx), changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps)[0]?.text))];
  if (saysBroke(heard)) return [spoken(readStatus('free'), brokeText)];
  if (wantsOneStep(heard, last)) return [spoken(readStatus('free'), todayText)];
  if (asksWhyNot(heard, last, cantCopy[lang].pays)) return [spoken(readStatus('left'), whyNotText)];
  const grew = last && asksWhySo(heard) && tellsSpending(last.heard) && !brandIn(last.heard) && !saidPrices(last.heard).length ? guessCategory(last.heard, l.categories) : undefined;
  if (grew) return [worked(seen({ as: 'versus', period: 'this_month', budget: grew }), (ctx) => whyHighText(grew, ctx))];
  const reasons = talk && last && asksWhySo(heard) && !tellsSpending(last.heard) ? whySo(last.heard, needsIn(last.heard, l, now, lang, { ...talk, turns: at < 0 ? [] : talk.turns.slice(0, at) })) : undefined;
  if (reasons) return reasons;
  if (BETTER_MONTH.test(heard) && !brandIn(heard) && !guessCategory(heard, l.categories)) return [noted(seen({ as: 'months', period: 'this_month' }), () => 'They ask which month was better, so choose, and say it first with its amount: the better one is the whole month that cost the least, and this month isn\'t over yet. Put the other whole month beside it, and give no reason that isn\'t above.')];
  const cost = answersCost(heard, last);
  if (cost) return [spoken(readStatus('free'), (ctx) => costFitsText(cost, ctx))];
  if (asksItsCost(heard)) return [spoken(readStatus('free'), itsCostText)];
  const wish = thenWhen(heard, last);
  if (wish) return [spoken(readStatus('free'), (ctx) => byWhenText(wish, ctx))];
  if (saysLaidOff(heard) || (talk?.noPay && asksWhatThen(heard))) return [worked(readStatus('bills'), laidOffText)];
  if (skipsWeek(heard)) return [spoken(readStatus('ways'), weekText)];
  if (endsSip(heard)) return [worked(readStatus('goal'), endsSipText)];
  if (FASTER.test(t) && aimsAt(t, heard, l) && !saidPrices(heard).length && !brandIn(heard) && heard.trim().split(/\s+/).length <= 12) return [worked(readStatus('goal'), fasterText)];
  const onEmi = affordsOnEmi(heard);
  const emi = onEmi ? factRead(heard, l, now, lang) ?? [emiIn(heard, '', lang)].flat()[0] : undefined;
  if (onEmi && emi && emi !== 'ask') return [worked(emi, (ctx) => emiVerdictText(onEmi, ctx))];
  const instead = asksInstead(heard, last);
  if (instead) return [spoken(readStatus('free'), (ctx) => insteadText(instead, ctx))];
  if (asksAnother(heard, last)) return [spoken(readStatus('left'), (ctx) => anotherText(ctx, last))];
  const lot = asksIfALot(heard, last, l);
  if (lot) return [worked(readBudget(lot), (ctx) => aLotText(lot, ctx))];
  if (GOOD_WAY.test(heard) && !saidPrices(heard).length) return [worked(readStatus('ways'), goodWayText)];
  const more = spendsMore(heard, l);
  if (more) return [spoken(readStatus('free'), (ctx) => spendsMoreText(more, ctx))];
  if (paysEarly(heard, last)) return [worked(readStatus('loans'), earlyText)];
  if (asksEmiHigh(heard)) return [worked(readStatus('loans'), emiHighText)];
  if (loanOrGoal(heard, last, l)) return [worked(readStatus('goal'), loanOrGoalText)];
  if (asksWhyThese(heard, last)) return [spoken(readStatus('next_month'), (ctx) => budgetText(ctx, true))];
  if (wantsBudget(heard, l)) return [worked(readStatus('next_month'), (ctx) => budgetText(ctx))];
  if (asksAndThen(heard, last)) return [spoken(readStatus('free'), (ctx) => andThenText(ctx, last))];
  if (WHERE_CUT.test(heard) && !saidPrices(heard).length) return [worked(readStatus('ways'), whereCutText)];
  if (asksStricter(heard, last)) return [spoken(readStatus('next_month'), stricterText)];
  if (talk && asksIfReal(heard, { talk })) return [worked(readStatus('goal'), (ctx) => targetNext(ctx, 'real'))];
  if (talk && asksToBegin(heard, { talk })) return [worked(readStatus('goal'), (ctx) => targetNext(ctx, 'begin'))];
  if (FIRST_CHANGE.test(heard) && !named && !brandIn(heard) && !saidPrices(heard).length) return [worked(readStatus('ways'), firstChangeText)];
  if (fromWhere(heard, last)) return [worked(readStatus('goal'), fromWhereText)];
  if (getsRich(heard, last)) return [spoken(readStatus('next_month'), getsRichText)];
  const trust = asksTrust(heard);
  if (trust) return [spoken(readStatus('bank'), (ctx) => trustText(ctx, trust))];
  if (asksMeal(heard)) return [spoken(readStatus('left'), (ctx) => mealText(ctx))];
  if (wontCook(heard, last)) return [spoken(readStatus('left'), (ctx) => mealText(ctx, last))];
  if (last && keepsThatToo(heard, last.heard)) return [worked(phoneReads({ looks: [{ as: 'repeats', only: 'plans' }] }, heard)[0], keepsPlanText)];
  if (last && skipsWeek(last.heard) && EVERY_WEEK.test(heard) && !saidPrices(heard).length) { const every = whatIfRead(`what if I stop ${brandIn(last.heard) ?? 'all food orders'}`, l, lang); if (every) return every; }
  if (asksEnough(heard, last)) return [spoken(readStatus('ways'), enoughText)];
  if (saysNoToWay(heard, last)) return [spoken(readStatus('ways'), (ctx) => anotherWayText(ctx, last))];
  if (whoTheyPay(heard)) return [noted(seen({ as: 'split', period: 'this_month', by: 'place' }), () => 'They ask whom they pay. Name the places and people above, the largest first, five at most, and say that the card has the rest.')];
  if (breaksHabit(heard, talk?.turns.at(-1)) && !asksHabit(heard) && !saidPrices(heard).length) return [worked(readStatus('ways'), (ctx) => habitText(ctx, true))];
  // "What if I skip the card bill?" is about what follows, and no change of a habit.
  if (MISSES.test(heard) && !saidPrices(heard).length) return [worked(readStatus('card'), missesText)];
  if (whatIfRead(heard, l, lang)) return undefined;
  const half = halfOfIt(heard, talk, l);
  if (half) return [changeRead(half, lang)];
  if (asksItsInterest(heard, talk?.turns.at(-1))) return [worked(readStatus('card'), interestText)];
  if (endsLoanFirst(heard, talk?.turns.at(-1)) && !saidPrices(heard).length) return [worked(readStatus('loans'), endsFirstText)];
  if (asksLoans(heard)) return [readStatus('loans')];
  // Nobody guesses what a bank holds, and a figure of something else would look like that guess.
  if (GUESS.test(heard) && heard.trim().split(/\s+/).length <= 7 && moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).accounts.inBank === undefined) return [noted(readStatus('bank'), () => 'They ask for a guess of what isn\'t known. Say in the first sentence that you can\'t guess it, because a wrong amount would mislead them, then how it gets known. No other amounts.')];
  if (asksOrder(heard) && !saidPrices(heard).length) return [noted(readStatus('card'), (ctx) => orderText(ctx)?.text ?? '')];
  const priced = saidPrices(heard).length > 0;
  // Somebody who feels bad about money needs one figure and one step, and not the month to come.
  const about = guessCategory(heard, l.categories);
  if (FEELS.test(heard) && !priced) return [noted(about ? readBudget(about) : readStatus('free'), () => `They feel bad about money. Begin with one kind sentence that takes the feeling seriously: one month doesn't decide anything, and looking at it is the hard part. Then one figure that helps${about ? ', what is still left of that budget' : ''}, then one small step for today. No other amounts, no plan and no lecture.`)];
  const what = priced ? undefined : withoutPayRead(heard) ?? (talk?.noPay && FIRST_OUT.test(heard) ? 'stop' as const : undefined);
  const lean = what === 'keep' || talk?.noPay || withoutPay(heard) ? what : undefined;
  if (lean) return [worked(readStatus('bills'), (ctx) => withoutPayText(ctx, lean))];
  if (getsLess(heard) && !priced) return [worked(readStatus('bills'), (ctx) => withoutPayText(ctx, 'less'))];
  if (ABOVE_ZERO.test(heard) && !priced) return [worked(readStatus('bank'), aboveZeroText)];
  if (about && !priced && SMARTER.test(heard)) return [worked(seen({ as: 'total', period: 'this_month', budget: about }), (ctx) => smarterText(ctx, about))];
  if (goneEveryMonth(heard) && !priced) return [worked(readStatus('ways'), cantSaveText)];
  if (asksTillPay(heard) && !priced) return [worked(readStatus('free'), tillPayPlan)];
  if (GIFT.test(t) && HOW_MUCH.test(t) && !priced && (!SPENT.test(t) || /\b(?:should|can|could) i\b/i.test(t))) return [noted(readStatus('free'), giftText, (ctx) => scopeCopy[ctx.lang].gift(giftRange(ctx)))];
  // "Goa and the wedding, are both possible?" goes on about a cost they told of just before.
  const on = !priced && talk && goesOnAbout(talk, heard) ? talk.coming?.price : undefined;
  const toward = on ?? pricedThing(heard);
  if (SHOWS_SUM.test(heard) && !priced && talk) {
    const free = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free;
    if (free !== undefined && talk.turns.at(-1)?.say.includes(rupees(Math.abs(free)))) return [noted(readStatus('free'), () => 'They want to see how that figure is made. Write out the sum after "How:", every part with its amount and what it is, up to the figure. Then say in one sentence why their own count can differ, and nothing about habits.')];
  }
  const amounts = saidPrices(heard).filter((n) => n >= 100);
  const before = talk?.turns.at(-1);
  if (correctsBank(heard, before, amounts)) return [noted(readStatus('bank'), (ctx) => correctedText(amounts[0], ctx), true)];
  const monthly = everyMonth(heard, amounts);
  if (monthly) return [noted(readStatus('free'), (ctx) => everyMonthText(monthly, ctx).text, true, (ctx) => everyMonthText(monthly, ctx).facts)];
  if (beginsInvesting(heard, before) && !amounts.length) return [noted(readStatus('free'), (ctx) => investingText(ctx, before).text, true, (ctx) => investingText(ctx, before).facts)];
  const said = before ? saidPrices(before.heard).filter((n) => n >= 100) : [];
  const came = before && !priced && comesOnce(before.heard, said);
  if (came && aimsAt(t, heard, l)) return [noted(readStatus('free'), (ctx) => onceForGoal(came, ctx)?.text ?? onceText(came, ctx).text, true, (ctx) => onceForGoal(came, ctx)?.facts ?? [])];
  if (came && buysWithIt(heard) && !vehicleIn(heard)) return [noted(readStatus('free'), (ctx) => onceForThing(came, owedOf(came, ctx).owed).text, true, (ctx) => onceForThing(came, owedOf(came, ctx).owed).facts)];
  if (!priced && asksPayday(heard, !!before && (SMART_NOW.test(before.heard) || asksTillPay(before.heard) || LASTS.test(before.heard)))) return [worked(readStatus('free'), paydayText)];
  // A price just said still counts when they go on about how to pay it.
  const vehicle = amounts.length === 1 ? vehicleIn(heard) : undefined;
  if (vehicle) return [noted(readStatus('next_month'), (ctx) => (vehicleText(amounts[0], vehicle, ctx, ON_LOAN.test(heard)) ?? safeEmiText(ctx, vehicle)).text, unsure, (ctx) => (vehicleText(amounts[0], vehicle, ctx) ?? safeEmiText(ctx, vehicle)).facts)];
  const wanted = before && said.length === 1 && !priced && ON_LOAN.test(heard) ? vehicleIn(before.heard) : undefined;
  if (wanted) return [noted(readStatus('next_month'), (ctx) => (vehicleText(said[0], wanted, ctx, true) ?? safeEmiText(ctx, wanted)).text, unsure, (ctx) => (vehicleText(said[0], wanted, ctx, true) ?? safeEmiText(ctx, wanted)).facts)];
  const planned = before && !priced && FITS.test(heard) ? plansWeekend(before.heard, said) : undefined;
  if (planned) return [noted(readStatus('left'), (ctx) => weekendPlan(planned, ctx, true).text, true, (ctx) => weekendPlan(planned, ctx, true).facts)];
  if (before && !amounts.length && RETIRES.test(before.heard) && agesIn(heard)) return [noted(readStatus('next_month'), (ctx) => retiresText(ctx)?.text ?? '', unsure, (ctx) => retiresText(ctx)?.facts ?? [])];
  if (before && !priced && CHALLENGE.test(before.heard) && HARDER.test(heard)) return [worked(readStatus('ways'), (ctx) => challengeText(ctx, true))];
  if (before && !priced && RESERVE.test(before.heard) && HOW_MUCH.test(heard) && KEEPS_THERE.test(heard)) { const fund = factRead(`How much emergency fund should I keep? ${heard}`, l, now, lang); if (fund) return [fund]; }
  const once = comesOnce(heard, amounts) ?? (before ? comesLess(heard, before.heard, amounts, said) : undefined);
  if (once) return [noted(readStatus('free'), (ctx) => onceText(once, ctx).text, true, (ctx) => onceText(once, ctx).facts)];
  const weekend = plansWeekend(heard, amounts);
  if (weekend) return [noted(readStatus('left'), (ctx) => weekendPlan(weekend, ctx).text, true, (ctx) => weekendPlan(weekend, ctx).facts)];
  const shops = priced ? undefined : twoShops(heard, l);
  if (shops) return [worked(seen({ as: 'split', period: 'this_month', by: 'place' }), (ctx) => twoShopsText(shops, ctx))];
  if (!priced) {
    if (NEW_CARD.test(heard)) return [noted(readStatus('card'), (ctx) => newCardText(ctx).text, true)];
    if (RETIRES.test(heard)) return [noted(readStatus('next_month'), (ctx) => retiresText(ctx)?.text ?? 'No whole month is known yet, so say what it depends on and nothing more.', unsure, (ctx) => retiresText(ctx)?.facts ?? [])];
    if (CHALLENGE.test(heard)) return [worked(readStatus('ways'), (ctx) => challengeText(ctx, HARDER.test(heard)))];
    if (PLANS_YEAR.test(heard) && !brandIn(heard)) return [worked(phoneReads({ looks: [{ as: 'repeats', only: 'plans' }] }, heard)[0], plansYearText)];
    if (KEEPS_PLAN.test(heard) && !WHICH_PLAN.test(heard)) return [worked(phoneReads({ looks: [{ as: 'repeats', only: 'plans' }] }, heard)[0], keepsPlanText)];
    if (PASS.test(heard)) return [worked(readStatus('left'), passText)];
    if (TEACHES_ME.test(heard)) return [worked(readStatus('free'), teachText)];
    if (SMART_NOW.test(heard)) return [worked(readStatus('free'), todayText)];
    if (spentTooMuch(heard) && !about) return [worked(readStatus('left'), tooMuchText)];
    if (LASTS.test(heard)) return [worked((factIn(heard, now) === 'lasts' ? factRead(heard, l, now, lang) : undefined) ?? readStatus('free'), lastsText)];
    if (IF_ME.test(heard)) return [worked(readStatus('ways'), (ctx) => betterText(ctx, true))];
    if (SKIPPED.test(heard)) return [readStatus('saved')];
    if (SCORE.test(heard)) return [noted(readStatus('card'), (ctx) => scoreText(ctx).text, true)];
    if (TAX.test(heard)) return [noted(readStatus('next_month'), (ctx) => taxText(ctx).text, unsure, (ctx) => taxText(ctx).facts)];
    if (OTHERS.test(heard)) return [noted(readStatus('next_month'), (ctx) => othersText(ctx).text, unsure, (ctx) => othersText(ctx).facts)];
    if (SAVINGS_RATE.test(heard)) return [noted(readStatus('next_month'), (ctx) => savingsRateText(ctx)?.text ?? 'What comes in isn\'t known, so say the common aim of 20% of it, and ask what comes in each month.', unsure, (ctx) => savingsRateText(ctx)?.facts ?? [])];
    if (OWES.test(heard)) return [worked(readStatus('card'), owesText)];
    if (RESOLVES.test(heard)) return [worked(readStatus('ways'), resolvesText)];
    if (WORTH.test(heard)) return [worked(readStatus('bank'), worthText)];
    if (RENT_HIGH.test(heard) && /\bhow much\b|\bafford\b|\bkitna\b|कितना|किती/i.test(heard)) return [spoken(readStatus('next_month'), (ctx) => rentMostText(ctx))];
    if (RENT_HIGH.test(heard)) return [noted(readStatus('next_month'), (ctx) => rentText(ctx)?.text ?? 'Their pay isn\'t known, so say that up to about 30% of the pay is comfortable, and ask for both.', unsure, (ctx) => rentText(ctx)?.facts ?? [])];
    if (TIPS.test(heard) && SAVE.test(t.replace(TIPS, ' ').replace(TIPS, ' '))) return [worked(readStatus('ways'), tipsText)];
    if (PERSONALITY.test(heard)) return [worked(seen({ as: 'split', period: 'this_month', by: 'weekday' }), personText)];
    if (NOT_BUY.test(heard)) return [worked(readStatus('left'), (ctx) => { const made = normalText(ctx); return made && { ...made, text: `They ask what to leave out this month. Choose, and say first where to hold back: the budget that is above its usual, with what is still left in it. Then what can wait for January.\n${made.text}` }; })];
  }
  if (cantSave(heard) && (!priced || NAMES_PAY.test(heard))) return [worked(readStatus('ways'), cantSaveText)];
  if (NICE.test(heard) && !priced) return [noted(readStatus('goal'), (ctx) => niceText(ctx)?.text ?? 'Say one kind thing: looking at their money is the hardest step, and they are doing it.', true)];
  if (ROAST.test(heard) && !priced) return [worked(seen({ as: 'split', period: 'this_month', by: 'place' }), roastText)];
  // The plan of next month is no picture of the rule.
  if (RULE.test(heard)) return [noted(readStatus('next_month'), (ctx) => ruleText(ctx)?.text ?? 'Their pay or a whole month isn\'t known, so the rule can\'t be held against it. Explain it in a sentence, and ask what comes in each month.', true, (ctx) => ruleText(ctx)?.facts ?? [])];
  // "I got a raise of 10%" is a tenth of their own pay.
  const [, share] = /(\d{1,2}(?:\.\d)?)\s*(?:%|per ?cent|percent|प्रतिशत|टक्के)/i.exec(heard) ?? [];
  const pays = share && RAISED.test(heard) ? nextMonth(l, now)?.pay : undefined;
  if (pays) return [worked(readStatus('goal'), (ctx) => raiseText(Math.round((pays * Number(share)) / 100), ctx))];
  if (asksRaise(heard) && amounts.length === 1) return [worked(readStatus('goal'), (ctx) => raiseText(amounts[0], ctx))];
  if (!priced && (asksHabit(heard) || breaksHabit(heard, talk?.turns.at(-1)))) return [worked(readStatus('ways'), (ctx) => habitText(ctx, !asksHabit(heard)))];
  const big = priced ? undefined : bigThing(heard);
  if (big || (asksSafeEmi(heard) && !amounts.length)) return [noted(readStatus('next_month'), (ctx) => safeEmiText(ctx, big).text, (ctx) => scopeCopy[ctx.lang].safeEmi(safeEmi(ctx)?.most), (ctx) => safeEmiText(ctx, big).facts)];
  if (asksAsset(heard) && !amounts.length) return [worked(readStatus('free'), assetText)];
  if (!priced && !about) {
    if (UNNOTICED.test(heard)) return [worked(seen({ as: 'split', period: 'this_month', by: 'weekday' }), unnoticedText)];
    if (WHEN_MOST.test(heard) && !brandIn(heard)) return [worked(seen({ as: 'split', period: 'this_month', by: 'weekday' }), whenText)];
    if (MONTH_GOES.test(heard)) return [worked(readStatus('left'), monthGoesText)];
    if (MY_MONTH.test(heard)) return [worked(seen({ as: 'split', period: 'this_month', by: 'budget' }), monthText)];
    // With money free, moving it is the first step. Without it, the first of what helps them.
    if (WHERE_START.test(heard)) return [worked(readStatus('ways'), (ctx) => { const now = todayText(ctx); return now && / that is free away /.test(now.text) ? { ...now, text: `They don't know where to begin, so be warm, and give one thing only.\n${now.text}` } : startText(ctx); })];
    if (GETS_BETTER.test(heard)) return [worked(readStatus('ways'), betterText)];
    if (HEALTH.test(heard)) return [worked(readStatus('free'), healthText)];
    if (WORRY.test(heard)) return [worked(readStatus('free'), (ctx) => healthText(ctx, true))];
    if (NORMAL.test(heard) && heard.trim().split(/\s+/).length <= 8) return [worked(readStatus('left'), normalText)];
  }
  if (WEEKENDS.test(heard) && !priced) return [worked(seen({ as: 'split', period: 'this_month', by: 'weekday' }), weekendText)];
  if (WHICH_PLAN.test(heard)) return [worked(seen({ as: 'repeats', period: 'this_month' }), whichPlanText)];
  if (WILL_COME.test(heard) && !priced) return [noted(readStatus('next_month'), () => 'They ask what will come in. Nobody can see that, so say first that you can\'t know it yet. Then what a usual month takes, as the least a good month has to cover, and that they plan on their leanest month.')];
  // Money for home is no leak. It is only looked at when the rest doesn't reach.
  if (SENDS_HOME.test(heard) && !priced) return [noted(readStatus('free'), () => { const free = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free; return `They ask whether to send less home. ${free === undefined ? 'What is free isn\'t known, so say that it depends on that.' : free >= 0 ? 'Nothing is short now, so say first that there is no need to, with what is free. Then the one change of their own that keeps the most, if they want more room.' : 'The month is short, so say first that something they choose themselves goes before it, and only then a little less for home, agreed with them.'}`; }), { ...readStatus('ways'), guess: true }];
  const goal = hasGoal(l.goal) && l.goal.name.toLowerCase().split(/\s+/).some((w) => w.length > 2 && !/^(?:trip|the|for|new)$/.test(w) && heard.toLowerCase().includes(w));
  if (toward && (!goal || on)) return [noted(readStatus('free'), (ctx) => `${LENDS.test(heard) ? `${lends(toward, ctx)} It is money to lend, and it may not come back, so one tip: lend only what they can do without, and agree on a day in a message.\n` : ''}${towardsText(toward, ctx, LENDS.test(heard))}`, true, (ctx) => towardsFacts(toward, ctx))];
  if (CHOOSES.test(heard)) return [noted(readStatus('free'), () => CHOOSE_NOTE), { ...readStatus('ways'), guess: true }];
  // Cooking has no price in their payments, so what the orders take is theirs, and the plate is a public figure.
  const orders = [...new Set(bookOf(l.spends).rows.flatMap((e) => (e.kind === 'food_app' && e.paid ? [e.name] : [])))].slice(0, 4);
  if (!COOKS.test(t) || !orders.length || priced) return undefined;
  const days = WEEKDAYS.test(t) ? 'weekdays' as const : undefined;
  return [noted(seen({ as: 'total', period: 'this_month', names: orders, ...(days && { days }) }), (ctx) => {
    const kept = days && draw({ as: 'total', of: { period: 'this_month', names: orders, days } }, ctx.l, ctx.now);
    return `${kept ? `Say first what it would have changed: about ${rupees(leading(kept))} kept so far this month, all of the weekday orders and never half, before what the cooking costs. ` : /\bcheap\w*|\bsast\w*|सस्त|स्वस्त/i.test(heard) ? 'Say this first: cooking is cheaper. ' : ''}${AT_HOME_COST}${days ? '' : ` ${cookText(ctx)?.text ?? ''}`}`;
  }, undefined, (ctx) => [...(cookText(ctx)?.facts ?? []), ...(['each', 'usual', 'spent'] as const).flatMap((is): Fact[] => [30, 60].map((amount) => ({ amount, is, of: 'a plate at home' })))])];
}

/** A place read by its sound isn't in their words, so the model is told which one they mean. */
const meant = (read: Read, heard: string): Read => {
  const [name, ...more] = (read.name === 'look' && 'names' in read.args && Array.isArray(read.args.names) ? read.args.names : []) as string[];
  return !name || more.length || !brandIn(name) || !heard.toLowerCase().includes(name.toLowerCase()) ? read : noted(read, (ctx) => (/^[\x00-\x7f₹]*$/.test(ctx.heard) && !ctx.heard.toLowerCase().includes(name.toLowerCase()) ? `They mean ${name}, so name it first, and speak of no other place.` : ''));
};
export function hintsFor(heard: string, screen: Screen, sure: boolean, l: World, now: Date, lang: Lang, before = ''): Read[] {
  return hintsIn(heard, screen, sure, l, now, lang, before).map((x) => meant(x, heard));
}
function hintsIn(heard: string, screen: Screen, sure: boolean, l: World, now: Date, lang: Lang, before = ''): Read[] {
  const t = `${heard} ${spelled(heard)}`;
  const change = whatIfRead(heard, l, lang);
  if (change) return change;
  if (halfHis(heard) && !sure && !guessCategory(heard, l.categories)) return [seen({ as: 'total', period: 'this_month' })];
  if (RUNS_OUT.test(t)) return [seen({ as: 'split', period: 'this_month', by: 'budget' }), noted({ ...readStatus('free'), guess: true }, () => 'If money does stay over, say so first. If it doesn’t, the largest thing they choose themselves is where to begin.')];
  if (PUBLIC.test(t) && !OWN.test(t) && !saidPrices(heard).some((n) => n >= 100)) return [];
  if (BUY.test(t) && !sure) return [];
  // Something to do that wasn't read for sure is the model's to do, and looking around first only slows it.
  if (!sure && screen.looks.some((x) => x.as === 'route' && CHANGES.includes(x.route.kind))) return [];
  const plain = plainly(heard, screen, l, lang, now, before);
  if (stopIn(heard, l, now)) return plain!;
  if (before && plain?.some((x) => 'of' in x.args && x.args.of === 'which_card')) return plain;
  if (plain && (STILL.test(t) || plain.some((x) => 'as' in x.args && x.args.as === 'forecast'))) return plain;
  if (plain?.some((x) => x.name === 'work_out')) return aimsAt(t, heard, l) && plain.some((x) => 'months' in x.args) ? [...plain, { ...readStatus('goal'), guess: true }] : plain;
  const plan = !setsAside(heard) && planIn(screen, heard);
  const goal = aimsAt(t, heard, l) || (hasGoal(l.goal) && PUT.test(t));
  const delivery = [...new Set(bookOf(l.spends).rows.flatMap((e) => (e.kind === 'food_app' && e.paid ? [e.name] : [])))].slice(0, 4);
  const time = TIME.test(t);
  const looks = trusted(screen, l) && !time ? screen.looks.filter(spending) : [];
  // Of an unsure reading, what is only read can still help.
  const about = screen.looks.filter((x) => x.as === 'route' && ['money', 'goal', 'next_debit'].includes(x.route.kind));
  const mine = sure ? phoneReads(screen, heard) : phoneReads({ looks: [...looks.slice(0, 2), ...about] }, heard).filter(onlyReads);
  const of = looks.flatMap((x) => ('of' in x && x.of ? [x.of] : []))[0];
  const budget = of?.budget ?? (of?.names ? undefined : guessCategory(heard, l.categories) ?? (/किरा[नण]/.test(heard) ? l.categories.find((c) => c.id === 'groceries')?.id : undefined));
  const brand = looks.length || time ? undefined : brandIn(heard);
  const shop = brand && bookOf(l.spends).rows.some((e) => e.paid && matches(e.name, brand)) ? brand : undefined;
  // Both say what could change, each with sums of its own, so only one of them is read.
  const month = NEXT.test(t) && (PLAN.test(t) || !SAVE.test(t));
  const compares = WHY.test(t) && !month && !screen.looks.some((x) => x.as === 'versus');
  const all: (Read | false)[] = [
    ...(plan ? phoneReads({ looks: [plan] }, heard) : []), ...(plain ?? mine),
    DELIVERY.test(t) && !of?.names && delivery.length > 0 && seen({ as: 'total', period: 'this_month', names: delivery }),
    time && seen({ as: 'split', period: 'this_month', by: 'hour' }),
    !!shop && !(CARD.test(t) && WHICH.test(t)) && seen({ as: 'total', period: 'this_month', names: [shop] }),
    !looks.length && !shop && !time && !!budget && seen({ as: 'total', period: 'this_month', budget }),
    !looks.length && !shop && !time && !budget && !compares && SPENT.test(t) && seen({ as: 'split', period: 'this_month', by: 'budget' }),
    SMALL.test(t) && readStatus('small'),
    ODD.test(t) && seen({ as: 'odd', period: 'this_month' }),
    CUSHION.test(t) && seen({ as: 'months', period: 'this_month' }),
    (FREE.test(t) || CAN_SAVE.test(t)) && readStatus('free'),
    month && readStatus('next_month'),
    BUDGET.test(t) && readStatus('left'),
    REPEATS.test(t) && (!shop || running(l.spends, now, l.choices).some((u) => matches(u.merchant, shop))) && seen({ as: 'repeats', period: 'this_month' }),
    goal && readStatus('goal'),
    compares && seen({ as: 'versus', period: 'this_month', ...(budget && { budget }), ...(of?.names && { names: of.names }) }),
    CARD.test(t) && (WHICH.test(t) ? readStatus('which_card', brandIn(heard)) : readStatus('card')),
    SAVE.test(t) && !month && readStatus('ways'),
    BILLS.test(t) && !CARD.test(t) && readStatus('bills'),
  ];
  const own = new Set(plain ?? mine);
  const both = goal && asksBoth(heard, l);
  const out = all.filter((x) => !!x).map((x) => (own.has(x) || x.name === 'do' || (both && 'of' in x.args && x.args.of === 'goal') ? x : { ...x, guess: true as const }));
  return out.filter((x, i) => out.findIndex((y) => JSON.stringify([y.name, y.args]) === JSON.stringify([x.name, x.args])) === i).slice(0, MOST);
}
