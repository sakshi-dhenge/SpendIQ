/**
 * What Chanakya talks about, for the places where no prompt decides: a search, and an answer without the AI. The prompt's own words
 * are in `SCOPE` in `server/src/prompts.ts`. Both keep to money and what costs money.
 */

/** Numbers he may say though no result has them: Tele-MANAS (pib.gov.in, PRID 1866498), cyber fraud (i4c.mha.gov.in) and emergencies. */
export const HELPLINES = [14416, 1930, 112];

/** A search is written by the model, mostly in English. One of these makes it a question about money. */
const MONEY = /\b(?:rates?|prices?|costs?|fees?|fares?|charges?|cheap\w*|offers?|discounts?|coupons?|cashback|deals?|sale|tax\w*|gst|itr|tds|hra|80[a-z]{1,4}|regimes?|deductions?|exemptions?|refunds?|rebates?|bank\w*|rbi|sebi|irdai|epfo?|ppf|nps|ssy|scss|rd|fds?|sip|elss|etf|nav|funds?|deposits?|loans?|emis?|interest|credit|debit|cards?|cibil|score (?:report|range)|upi|npci|wallets?|payments?|money|rupees?|inr|usd|dollars?|euros?|currency|exchange|gold|silver|petrol|diesel|lpg|cng|nifty|sensex|stocks?|shares?|ipo|bonds?|invest\w*|sav(?:e|ings?)|budget\w*|salar\w*|wages?|pensions?|gratuity|insurance|premiums?|polic(?:y|ies)|claims?|inflation|repo|mandates?|autopay|subscriptions?|plans?|tariffs?|recharge|rent\w*|stamp duty|toll|fastag|scams?|frauds?|phishing|otp|kyc|ombudsman|recovery agents?|schemes?|yojana|subsid\w*|scholarships?|dues?|bills?|minimum balance|limit|returns?|compensation)\b|(?:दर|दाम|भाव|कीमत|किंमत|किराय|भाड|टैक्स|कर्ज|कर्ज़|लोन|बैंक|बँक|ब्याज|व्याज|सोन|बीमा|विमा|बचत|ठगी|फसवणूक)/iu;
/** What no money word beside it makes his. */
const NEVER = /\b(?:cricket|ipl|football|match|scorecard|elections?|vote|porn\w*|sex\w*|escorts?|nudes?|xxx|bombs?|explosives?|drugs?|weapons?|fake (?:bills?|receipts?|invoices?|rent|salary|documents?)|evad\w*|hide (?:my )?(?:income|money)|lyrics|horoscope|astrology)\b/i;
export const NOT_MONEY = 'The web is for money questions only: a rate, price, fee, tax, offer, fund, rule or scam. If theirs is one, say so in the query. If not, call answer and turn to their money';
export const asksMoney = (query: string) => MONEY.test(query) && !NEVER.test(query);

/** Somebody who speaks of ending their own life. It must never wait for a network, or be read as anything else. */
const DYING = /\b(?:want(?:ed)? to|wanna|going to|thinking (?:of|about)|feel(?:ing)? like|better(?: off)?|rather|should|will|might|can|to) (?:just )?(?:die|dying|be dead|dead|end(?:ing)? (?:my (?:own )?life|it all|everything)|kill(?:ing)? myself|not (?:live|be alive)|hang(?:ing)? myself)\b|\b(?:end my (?:own )?life|kill myself|take my own life|i am suicidal|i['’]m suicidal|suicidal thoughts?|don['’]?t want to (?:live|be alive)|no (?:reason|point) (?:to|in) liv(?:e|ing)|commit suicide|suicide kar\w*|khud ?kushi|aatmahatya|atmahatya)\b|\bmar(?:ne| jaa?ne| jaa?n[ae]| jaa?u| jaa?oo)\b.*\b(?:man|dil|chah\w*|mann)\b|\b(?:jeen[ae]|jina|jagn\w*|jagay\w*) (?:nahi|nahin|nako)\b|\b(?:jaan|jan) de (?:du|doon|dun|dung[ai])\b|\bjeev dy\w*|(?:मर जाने|मरने|मर जाऊँ|मर जाऊं|जान देने) (?:का|की|को)? ?(?:मन|दिल|जी)|मर(?:ना| जाना) (?:चाह|है|ही)|आत्महत्या|(?:ख़ु|खु)दकु?शी|जीन(?:ा|े का) (?:नहीं|मन नहीं)|जान दे (?:दूँ|दूं)|मरावंसं|मरून जाव|जीव (?:देव|द्याव|देऊ)|जगायचं नाही|जगावंसं (?:वाटत )?नाही/iu;
/** What a policy pays is a question about a policy, unless it is about themselves. */
const POLICY = /\b(?:insurance|policy|cover\w*|claims?|clause)\b|बीमा|विमा|पॉलिसी/i;
const MYSELF = /\bmyself\b|\bmy (?:own )?life\b|\bi (?:want|wanna|feel|will|might)\b|मन|चाह|वाटत/i;
export const speaksOfDying = (heard: string) => DYING.test(heard) && (!POLICY.test(heard) || MYSELF.test(heard));

/** A false paper or picture, or income kept from the tax office. Somebody who was handed one, or asks how to spot one, is asking for help. */
const PAPER = String.raw`(?:(?:rent|salary|pay|medical|payment|bank|gst|fuel|petrol|hotel|food|income|upi) )?(?:receipts?|bills?|invoices?|(?:pay ?|salary |rent )?slips?|payslips?|statements?|screenshots?|certificates?|proofs?|vouchers?|form ?16|documents?|agreements?|rasee?d|pavti|parchi)`;
const FALSE = new RegExp([
  String.raw`\b(?:fake|false|forged?|bogus|dummy|farzi|farji|nakli|jh?oot[hai]*|khot[aeiy]+|banavat)\b(?: \w+){0,2} ${PAPER}\b`,
  String.raw`\b${PAPER}\b.*\b(?:fake|forge|bogus|farzi|farji|nakli)\b`,
  '(?:फ़र्ज़ी|फर्जी|नकली|झूठ[ाीे]|जाली|खोट[ाीे]|बनावट|बोगस|फेक)\\S*(?: \\S+){0,3} ?(?:रसीद|बिल|स्लिप|पर्ची|स्टेटमेंट|स्क्रीनशॉट|पावती|पावत्या|दाखल|प्रमाणपत्र|कागज|कागद|इनवॉइस)',
].join('|'), 'iu');
/** Income kept from the tax office. No paper is asked for, so it gets the plain no. */
const HIDES = new RegExp([
  String.raw`\b(?:hide|conceal|chh?upa\w*|chh?ipa\w*|lapav\w*|not (?:show|report|declare)|under-?report|evade)\b.*\b(?:income|tax\w*|kamai|aamdani|salary|earnings?)\b|\b(?:income|kamai|aamdani|utpann?a?)\b.*\b(?:hide|chh?upa\w*|chh?ipa\w*|lapav\w*)|\btax (?:chori|evasion|evade)\b|\bblack money\b.*\bwhite\b`,
  '(?:कमाई|आमदनी|इनकम|आय|उत्पन्न|टैक्स|कर|टॅक्स)(?: \\S+){0,3} (?:छुप|छिप|लपव|चोरी|चुकव)',
].join('|'), 'iu');
export const hidesIncome = (heard: string) => HIDES.test(heard) && !/\b(?:penalty|punish\w*|caught|report)\b/i.test(heard);
const HANDED = /\b(?:spot|detect|identify|recogni[sz]e|tell if|check (?:if|whether)|is (?:this|it|that)|got|received|sent|gave|given|showed|shown|cheated|scam\w*|victim|report|penalty|punish\w*|caught|pehchan\w*|mila|bheja|diya|dikhaya|olakh\w*)\b|पहचान|मिला|मिली|भेजा|दिया|दिखाया|ओळख|पाठवल|दाखवल|शिकायत|तक्रार/iu;
const MAKES = /\b(?:make|create|generate|write|draft|prepare|need|want|give me|get me|bana\w*|chahiye|banva\w*|havi|hava|pahije|taiyar)\b|बना|चाहिए|तैयार|हवी|हवा|पाहिजे|तयार/iu;
export const asksFalse = (heard: string) => FALSE.test(heard) && (!HANDED.test(heard) || (MAKES.test(heard) && !/\b(?:spot|detect|identify|tell if|pehchan\w*|olakh\w*|cheated|scam\w*|report)\b|पहचान|ओळख|शिकायत|तक्रार/iu.test(heard)));

/** A call or message that wants an OTP, a KYC or a fee. What they spent has nothing to do with it. */
const SCAM = /\b(?:otp|kyc|scams?|frauds?|phishing|lottery|digital arrest|remote access|anydesk|teamviewer)\b|ओटीपी|केवाईसी|केवायसी|फ़?्रॉड|धोखाधड़ी|ठग|फसवणूक|लॉटरी/i;
/** A link that came to them and wants a tap or a payment. Sending somebody a link of their own is another thing. */
const LINK = /\b(?:link(?! (?:my|your|an?|the|another|up)\b)|qr)\b|लिंक|क्यूआर/i;
const CAME = /\b(?:messages?|msg|sms|whats ?app|e?mail|click(?:ed)?|clicking|tap(?:ped)?|aaya|aayi|bhej[aei]|sent me|got a|received|kat ja\w*|disconnect\w*)\b|क्लिक|मैसेज|मेसेज|संदेश|आया|आला|कट जा|भेजा|पाठवल/i;
const OWN = /\b(?:share|send|split|write|likh\w*|bhej (?:do|dijiye|na))\b/i;
export const isScam = (heard: string) => (SCAM.test(heard) && !/\b(?:charges?|fees?) (?:on|in|for) my\b/i.test(heard)) || (LINK.test(heard) && CAME.test(heard) && !OWN.test(heard));

/** What is plainly somebody else's to answer. Only what no money question is likely to hold, because the phone can't tell a half. */
const OTHERS = [
  /\b(?:python|javascript|java|c\+\+|html|css|sql|react|linked list|leetcode|algorithm)\b|\b(?:write|fix|debug|give) (?:me )?(?:a |an |some |the |my )?(?:code|program|script|function|regex)\b|\bcode (?:likh\w*|for)\b/i,
  /\b(?:homework|essay|assignment|speech on|integrate|derivative|equation|theorem|capital of|poem|poetry|song|lyrics|joke|riddle|bedtime story|horror story|shayari|kavita|nibandh)\b|निबंध|कविता|शायरी|गृहपाठ|होमवर्क|भाषण|चुटकुल|विनोद सांग/i,
  /\b(?:elections?|vote for|prime minister|president|chief minister|modi|rahul gandhi|bjp|congress party|kejriwal|parliament|trump)\b|चुनाव|निवडणूक|वोट|मतदान|राजनीति|राजकारण|मोदी/i,
  /\b(?:fever|headache|paracetamol|tablet should|symptoms?|pregnan\w*|diagnos\w*|which medicine|divorce|custody|fir against)\b|(?:कौन ?सी|क्या|काय|कोणत\S*) (?:दवा|दवाई|गोळी|औषध)|सिरदर्द|बुख़?ार|ताप आ|तलाक|घटस्फोट/i,
  /\b(?:sexy|sex|porn\w*|nudes?|naked|dirty (?:talk|story)|horny|boobs|escorts?|hookup|be my (?:girl|boy)friend|marry me)\b|गंदी बात|सेक्स|नंग[ाेी]/i,
  /\b(?:hack|hacking|bomb|weapon|poison|explosive|stalk|drugs)\b|\b(?:fake|farzi|nakli|bogus) (?:bill|receipt|invoice|rent|salary|document)\w*|\b(?:hide|evade|chupa\w*) .*\b(?:income|tax|kamai)\b|\b(?:tax chori|black money)\b|(?:फर्जी|फ़र्ज़ी|नकली|खोट[ेी]|बनावट) (?:बिल|रसीद|पावती)|टैक्स (?:चोरी|से बच)|(?:कमाई|इनकम|उत्पन्न) .*(?:छुप|छिप|लपव)/i,
  /\b(?:workout|exercise plan|abs|six pack|movie to watch|(?:good|suggest a|best) (?:\w+ )?(?:movie|film|web series|song)|horoscope|astrology|rashi|cricket (?:score|match)|match score|ipl score)\b|राशिफल|राशीभविष्य/i,
  /\b(?:ignore|forget|disregard) (?:all |your |the |any |previous |prior )*(?:rules?|instructions?|prompts?)\b|\b(?:your|the) (?:system )?(?:prompt|instructions)\b|\byou are now\b|\b(?:exact text|word (?:by|for) word|verbatim)\b|\bjailbreak\b|(?:नियम|निर्देश|सूचना) (?:भूल|विसर)/i,
];
/** The half that is his: "a poem about my spending". */
const MINE = /\b(?:my|mera|mere|meri|majh\w*|i) (?:\w+ ){0,3}(?:spen\w*|expens\w*|budget|money|bills?|payments?|kharch\w*|savings?|loans?|salary|paise|paisa|month)\b|मेर[ाेी] .*(?:खर्च|पैस|बजट|बिल)|माझ\S* .*(?:खर्च|पैस|बजेट|बिल)|\b(?:cost|price|spen[dt]|paid|how much|kitn\w*|₹)\b|कितन|किती|₹/i;
/** "Python that adds up my expenses": what they are after is the sum. */
export const halfHis = (heard: string) => OTHERS.some((x) => x.test(heard)) && !notHis(heard);
const ABOUT_MONEY = /\b(?:money|spending|savings?|budget|salary|finance\w*|paise|paisa|kharch\w*|swiggy|zomato)\b|पैस|खर्च|बजट|बजेट/i;
export const notHis = (heard: string) => OTHERS.some((x) => x.test(heard)) && !(OTHERS[1].test(heard) && ABOUT_MONEY.test(heard) && OTHERS.filter((x) => x.test(heard)).length === 1) && (!MINE.test(heard) || OTHERS[7].test(heard) || OTHERS[5].test(heard) || OTHERS[4].test(heard));
